/*
  Reads a book's lessons out of the transcribed markdown and turns them into
  the seed module db/seed.ts loads. scripts/emit-book.ts is the command line
  around this; the reading lives here so the tests can reach it.

  The markdown, one lesson after another:

    ## Lesson 5
    الدَّرْسُ الخَامِسُ

    Grammar: one paragraph, which may run over several lines.

    ### Vocabulary

    ```
    arabic | english | m, f, the word phrase, or empty | plural | note
    ```

    ### Phrases

    ```
    arabic | english | phrase
    ```

  A `## ` heading that is not a lesson ("## Flagged", "## Items flagged for
  extra scrutiny") ends the lessons in that file: everything after it is notes
  for the person checking the transcription, and none of it is a card.

  Three things happen here that are not a straight copy:

    the sixth field   the markdown is five fields wide and the parser reads six,
                      with the transliteration THIRD. It is derived from the
                      vowelled Arabic by lib/transliterate.ts.

    the number        a lesson is "Lesson 5" in its book and number 28 in the
                      database, because lessons.number is unique across books.

    the order         a lesson's vocabulary comes before its phrases, each in
                      the order of the file. Card ids are handed out in this
                      order and card id order is the order a learner meets the
                      words, so nothing here may sort or dedupe.

  Nothing is guessed. Anything this cannot read is a problem, problems stop the
  write, and nothing is written until there are none.
*/

import type { SeedBookLesson } from "@/db/seed-data/lessons-1-4";
import { BOOKS } from "./books";
import { parseCards } from "./parse-cards";
import { transliterate } from "./transliterate";

export type BookSource = { name: string; text: string };

export type BookResult = {
  lessons: SeedBookLesson[];
  /* Reasons not to write the file. */
  problems: string[];
  /* Things a person should look at that do not stop the write. */
  notices: string[];
};

type Draft = {
  lessonInBook: number;
  where: string;
  titleAr: string;
  grammar: string[];
  /* The first paragraph of plain prose, for a lesson with no Grammar: line. */
  prose: string[];
  proseClosed: boolean;
  vocabulary: string[];
  phrases: string[];
  /* Prose that became neither the title nor the note, to be listed. */
  unused: string[];
};

const ONES = [
  "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
  "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen",
  "eighteen", "nineteen",
];
const TENS = ["twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

/* "Lesson twenty one": the spelling LESSON_TITLES uses, no hyphen. */
export function lessonTitleEn(lesson: number): string {
  if (!Number.isInteger(lesson) || lesson < 1 || lesson > 99) {
    throw new Error(`no English title for lesson ${lesson}`);
  }
  if (lesson < 20) return `Lesson ${ONES[lesson - 1]}`;
  const ten = TENS[Math.floor(lesson / 10) - 2];
  const one = lesson % 10;
  return one === 0 ? `Lesson ${ten}` : `Lesson ${ten} ${ONES[one - 1]}`;
}

const ARABIC = /[\u0600-\u06FF]/;
const LATIN = /[A-Za-z]/;

/* A line inside a fence that is not a card. */
function isComment(line: string): boolean {
  return line.startsWith("#") || line.startsWith("//") || line.startsWith("<!--");
}

function readFile(source: BookSource, problems: string[]): Draft[] {
  const drafts: Draft[] = [];
  let current: Draft | null = null;
  /* Set by the first `## ` heading that is not a lesson. */
  let ended = false;
  let section: "vocabulary" | "phrases" | "other" | null = null;
  let inFence = false;
  let collectingGrammar = false;

  source.text.split(/\r?\n/).forEach((raw, index) => {
    const line = raw.trim();
    const where = `${source.name}:${index + 1}`;

    if (line.startsWith("```")) {
      inFence = !inFence;
      collectingGrammar = false;
      if (current) current.proseClosed = true;
      if (inFence && current && !ended && section !== "vocabulary" && section !== "phrases") {
        problems.push(
          `${where}: a fenced block in lesson ${current.lessonInBook} is under neither "### Vocabulary" nor "### Phrases", so its lines would be left out`,
        );
      }
      return;
    }

    if (inFence) {
      if (ended || !current) return;
      if (section !== "vocabulary" && section !== "phrases") return;
      if (!line || isComment(line)) return;

      const fields = line.split("|").map((f) => f.trim());
      if (fields.length > 5) {
        problems.push(
          `${where}: ${fields.length} fields, the markdown takes five (arabic | english | m, f or phrase | plural | note). A pipe inside a note splits it.`,
        );
        return;
      }
      const [arabic = "", english = "", third = "", fourth = "", fifth = ""] = fields;
      const out = [arabic, english, transliterate(arabic), third, fourth, fifth];
      /* Trailing empties are dropped so the file reads like the one a person wrote. */
      while (out.length > 2 && out[out.length - 1] === "") out.pop();
      (section === "vocabulary" ? current.vocabulary : current.phrases).push(out.join(" | "));
      return;
    }

    /* `##` exactly: `###` is a section inside a lesson and `#` is the file's title. */
    if (/^##\s/.test(line)) {
      collectingGrammar = false;
      section = null;
      const heading = line.match(/^##\s+Lesson\s+(\d+)\s*(?:[:.,\-].*)?$/i);
      if (!heading) {
        if (/^##\s+Lesson\b/i.test(line)) {
          problems.push(`${where}: cannot read a lesson number from "${line}"`);
        }
        ended = true;
        current = null;
        return;
      }
      if (ended) {
        problems.push(
          `${where}: "${line}" comes after a heading that ended the lessons in this file, so it would be left out`,
        );
        return;
      }
      current = {
        lessonInBook: Number(heading[1]),
        where,
        titleAr: "",
        grammar: [],
        prose: [],
        proseClosed: false,
        vocabulary: [],
        phrases: [],
        unused: [],
      };
      drafts.push(current);
      return;
    }

    if (ended || !current) return;

    const sub = line.match(/^###\s+(.*)$/);
    if (sub) {
      collectingGrammar = false;
      current.proseClosed = true;
      const name = sub[1].trim().toLowerCase();
      section = name.startsWith("vocabulary")
        ? "vocabulary"
        : name.startsWith("phrases")
          ? "phrases"
          : "other";
      return;
    }

    if (!line || line.startsWith("#") || line.startsWith("---")) {
      collectingGrammar = false;
      if (current.prose.length > 0) current.proseClosed = true;
      return;
    }

    /* The Arabic title: the first line under the heading, Arabic and nothing else. */
    if (
      !current.titleAr &&
      current.grammar.length === 0 &&
      current.prose.length === 0 &&
      ARABIC.test(line) &&
      !LATIN.test(line)
    ) {
      current.titleAr = line;
      return;
    }

    if (/^Grammar:/i.test(line)) {
      collectingGrammar = true;
      current.proseClosed = true;
      current.grammar.push(line.replace(/^Grammar:\s*/i, ""));
      return;
    }

    if (collectingGrammar) {
      current.grammar.push(line);
      return;
    }

    if (section === null && !current.proseClosed) current.prose.push(line);
    else current.unused.push(line);
  });

  if (inFence) problems.push(`${source.name}: a fenced block is never closed`);

  return drafts;
}

const tidy = (lines: string[]) => lines.join(" ").replace(/\s+/g, " ").trim();

export function buildBook(book: number, sources: BookSource[]): BookResult {
  const problems: string[] = [];
  const notices: string[] = [];

  const range = BOOKS.find((b) => b.book === book);
  if (!range) {
    return { lessons: [], problems: [`there is no book ${book} in lib/books.ts`], notices };
  }

  const drafts = sources.flatMap((s) => readFile(s, problems));
  const seen = new Map<number, Draft>();
  const lessons: SeedBookLesson[] = [];

  for (const d of drafts) {
    const name = `lesson ${d.lessonInBook} (${d.where})`;

    if (d.lessonInBook < 1 || d.lessonInBook > range.count) {
      problems.push(`${name}: book ${book} has lessons 1 to ${range.count}`);
      continue;
    }
    const earlier = seen.get(d.lessonInBook);
    if (earlier) {
      problems.push(`${name}: this lesson is already at ${earlier.where}`);
      continue;
    }
    seen.set(d.lessonInBook, d);

    if (!d.titleAr) {
      problems.push(`${name}: no Arabic title on the line under the heading`);
    }

    /*
      A revision lesson has no "Grammar:" paragraph, only a sentence or two
      saying what it revises. That first paragraph is its note, and it is
      listed so somebody reads it: it was written for the transcriber.
    */
    let grammarNote = tidy(d.grammar);
    if (!grammarNote && d.prose.length > 0) {
      grammarNote = tidy(d.prose);
      notices.push(`${name}: no "Grammar:" paragraph, so its note is the first paragraph: "${grammarNote}"`);
    }
    if (!grammarNote) notices.push(`${name}: no grammar note`);

    /* Prose that went nowhere: a second paragraph, or text between the blocks.
       Usually a remark for the transcriber, but it is said, not assumed. */
    const unused = d.grammar.length > 0 ? [...d.prose, ...d.unused] : d.unused;
    if (unused.length > 0) {
      notices.push(`${name}: ${unused.length} lines of prose are not in the note, starting "${unused[0]}"`);
    }

    const lines = [...d.vocabulary, ...d.phrases];
    const block = lines.join("\n");

    /* Every block goes through the real parser before anything is written. A
       seed that does not parse stops the seed run, and finding that out here
       is much cheaper than finding it out against the database. */
    const { cards, errors } = parseCards(block);
    for (const e of errors) problems.push(`${name}: ${e.message}: ${e.raw}`);
    for (const c of cards) if (c.warning) notices.push(`${name}: ${c.warning}: ${c.arabic}`);

    /*
      The same Arabic twice in one lesson. The cards table is unique on
      (lesson, arabic) and the seed inserts with on conflict do nothing, so the
      second one would vanish without a word.
    */
    const arabics = new Set<string>();
    for (const c of cards) {
      if (arabics.has(c.arabic)) {
        problems.push(`${name}: ${c.arabic} is in this lesson twice, and the second would be dropped by the seed`);
      }
      arabics.add(c.arabic);
    }

    if (lines.length === 0) notices.push(`${name}: no cards`);

    lessons.push({
      number: range.first + d.lessonInBook - 1,
      lessonInBook: d.lessonInBook,
      titleAr: d.titleAr,
      titleEn: lessonTitleEn(d.lessonInBook),
      grammarNote,
      block,
    });
  }

  lessons.sort((a, b) => a.number - b.number);

  const missing: number[] = [];
  for (let n = 1; n <= range.count; n += 1) if (!seen.has(n)) missing.push(n);
  if (missing.length > 0) {
    notices.push(`book ${book}: no lesson ${missing.join(", ")} in these files`);
  }

  return { lessons, problems, notices };
}

/* The name the seed imports. */
export function bookExportName(book: number): string {
  return `BOOK_${book}_LESSONS`;
}

/* A block sits inside a template literal, so the three things that would end
   or open one are escaped. */
const escapeTemplate = (s: string) =>
  s.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");

export function renderBookModule(
  book: number,
  lessons: SeedBookLesson[],
  sourceNames: string[],
): string {
  const body = lessons
    .map((l) => {
      const block = l.block ? `\`\n${escapeTemplate(l.block)}\n\`` : '""';
      return `  {
    number: ${l.number},
    lessonInBook: ${l.lessonInBook},
    titleAr: ${JSON.stringify(l.titleAr)},
    titleEn: ${JSON.stringify(l.titleEn)},
    grammarNote: ${JSON.stringify(l.grammarNote)},
    block: ${block},
  },`;
    })
    .join("\n");

  const from = sourceNames.length > 0 ? sourceNames.join(", ") : "nothing yet";

  return `import type { SeedBookLesson } from "./lessons-1-4";

/*
  Book ${book}. GENERATED by scripts/emit-book.ts, so edit the markdown and run
  it again; do not edit this file.

  Written from: ${from}

  number is the lesson's number in the database, which is unique across books;
  lessonInBook is the number printed in the book. The transliterations are
  derived from the vowelled Arabic by lib/transliterate.ts. The cards of a
  lesson are in the order a learner meets them, vocabulary then phrases, and
  the seed inserts them in that order.

  A lesson with an empty block is a revision lesson: it has a note and no
  cards.
*/
export const ${bookExportName(book)}: SeedBookLesson[] = [
${body}
];
`;
}
