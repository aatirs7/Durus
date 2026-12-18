import { describe, expect, it } from "vitest";
import { LESSON_TITLES } from "@/db/seed-data/lessons-1-4";
import { bookExportName, buildBook, lessonTitleEn, renderBookModule } from "./book-markdown";
import { parseCards } from "./parse-cards";

const FENCE = "```";

const SAMPLE = `# Durus content, Book 2

Format: \`arabic | english | gender or the word phrase | plural | note\`

---

## Lesson 1
الدَّرْسُ الأَوَّلُ

Grammar: إِنَّ and its sisters. It makes
the mubtada mansub.

### Vocabulary

${FENCE}
مِائَةٌ | hundred | f | | alif not pronounced
# a comment | with a pipe | m

كَتَبَ يَكْتُبُ | to write | phrase
غَالٍ | expensive
${FENCE}

### Phrases

${FENCE}
أَيْنَ ذَهَبْتَ؟ | where did you go? | phrase
اِجْلِسْ! | sit! | phrase
${FENCE}

---

## Lesson 2
الدَّرْسُ الثَّانِي

Revision lesson. The Key gives no new vocabulary here.
It reviews the madi.

No cards. Leave the lesson in the sequence.

## Items flagged for extra scrutiny

1. Lesson 1, something to check.

${FENCE}
بَيْتٌ | house | m
${FENCE}
`;

describe("lessonTitleEn", () => {
  it("spells the first twenty three exactly as LESSON_TITLES does", () => {
    LESSON_TITLES.forEach((title, i) => {
      expect(lessonTitleEn(i + 1)).toBe(title.en);
    });
  });

  it("carries the same style on to thirty one", () => {
    expect(lessonTitleEn(24)).toBe("Lesson twenty four");
    expect(lessonTitleEn(29)).toBe("Lesson twenty nine");
    expect(lessonTitleEn(30)).toBe("Lesson thirty");
    expect(lessonTitleEn(31)).toBe("Lesson thirty one");
  });
});

describe("buildBook", () => {
  const result = buildBook(2, [{ name: "sample.md", text: SAMPLE }]);

  it("reads the sample without a problem", () => {
    expect(result.problems).toEqual([]);
    expect(result.lessons).toHaveLength(2);
  });

  it("gives each lesson its number in the database and in the book", () => {
    expect(result.lessons.map((l) => [l.number, l.lessonInBook])).toEqual([
      [24, 1],
      [25, 2],
    ]);
  });

  it("takes the titles", () => {
    expect(result.lessons[0].titleAr).toBe("الدَّرْسُ الأَوَّلُ");
    expect(result.lessons[0].titleEn).toBe("Lesson one");
    expect(result.lessons[1].titleEn).toBe("Lesson two");
  });

  it("joins the grammar paragraph into one line", () => {
    expect(result.lessons[0].grammarNote).toBe(
      "إِنَّ and its sisters. It makes the mubtada mansub.",
    );
  });

  it("puts the transliteration third and keeps the order, vocabulary then phrases", () => {
    expect(result.lessons[0].block.split("\n")).toEqual([
      "مِائَةٌ | hundred | miatun | f |  | alif not pronounced",
      "كَتَبَ يَكْتُبُ | to write | kataba yaktubu | phrase",
      "غَالٍ | expensive | ghalin",
      "أَيْنَ ذَهَبْتَ؟ | where did you go? | ayna dhahabta | phrase",
      "اِجْلِسْ! | sit! | ijlis | phrase",
    ]);
  });

  it("writes blocks the card parser reads back whole", () => {
    const { cards, errors } = parseCards(result.lessons[0].block);
    expect(errors).toEqual([]);
    expect(cards.map((c) => c.type)).toEqual(["vocab", "phrase", "vocab", "phrase", "phrase"]);
    expect(cards[0]).toMatchObject({ gender: "f", plural: null, note: "alif not pronounced" });
  });

  it("emits a lesson with no cards, with its first paragraph as the note", () => {
    const revision = result.lessons[1];
    expect(revision.block).toBe("");
    expect(revision.grammarNote).toBe(
      "Revision lesson. The Key gives no new vocabulary here. It reviews the madi.",
    );
    expect(result.notices.some((n) => n.includes("lesson 2") && n.includes("no cards"))).toBe(true);
  });

  it("stops at a heading that is not a lesson", () => {
    const all = result.lessons.map((l) => l.block).join("\n");
    expect(all).not.toContain("بَيْتٌ");
  });

  it("says which lessons of the book the files do not have", () => {
    expect(result.notices.some((n) => n.startsWith("book 2: no lesson 3, 4"))).toBe(true);
  });

  it("reads several files as one book, in lesson order", () => {
    const two = buildBook(2, [
      { name: "b.md", text: "## Lesson 5\nالدَّرْسُ الخَامِسُ\n\nGrammar: five.\n" },
      { name: "a.md", text: "## Lesson 4\nالدَّرْسُ الرَّابِعُ\n\nGrammar: four.\n" },
    ]);
    expect(two.problems).toEqual([]);
    expect(two.lessons.map((l) => l.number)).toEqual([27, 28]);
  });

  const lesson = (body: string) => `## Lesson 1\nالدَّرْسُ الأَوَّلُ\n\nGrammar: x.\n\n${body}`;
  const vocab = (lines: string) => lesson(`### Vocabulary\n\n${FENCE}\n${lines}\n${FENCE}\n`);
  const problemsOf = (text: string) => buildBook(2, [{ name: "t.md", text }]).problems;

  it("refuses the same Arabic twice in a lesson", () => {
    const p = problemsOf(vocab("بَيْتٌ | house | m\nبَيْتٌ | home | m"));
    expect(p).toHaveLength(1);
    expect(p[0]).toContain("twice");
  });

  it("refuses a line the card parser refuses", () => {
    expect(problemsOf(vocab("بَيْتٌ | house | masculine"))).toHaveLength(1);
    expect(problemsOf(vocab("بَيْتٌ"))).toHaveLength(1);
    expect(problemsOf(vocab("house | بَيْتٌ"))).toHaveLength(1);
  });

  it("refuses a sixth field, which is a pipe inside a note", () => {
    expect(problemsOf(vocab("بَيْتٌ | house | m | بُيُوتٌ | a note | with a pipe"))).toHaveLength(1);
  });

  it("refuses a lesson with no Arabic title", () => {
    expect(problemsOf("## Lesson 1\n\nGrammar: x.\n")[0]).toContain("no Arabic title");
  });

  it("refuses a lesson the book does not have, and one given twice", () => {
    expect(problemsOf("## Lesson 32\nالدَّرْسُ\n")[0]).toContain("1 to 31");
    expect(problemsOf(`${lesson("")}\n${lesson("")}`)[0]).toContain("already");
  });

  it("refuses a lesson heading it cannot number rather than ending the lessons on it", () => {
    expect(problemsOf("## Lesson 4a\nالدَّرْسُ\n")[0]).toContain("cannot read a lesson number");
  });

  it("refuses a lesson that comes after the lessons ended", () => {
    const p = problemsOf(`${lesson("")}\n## Flagged\n\n## Lesson 2\nالدَّرْسُ\n`);
    expect(p[0]).toContain("left out");
  });

  it("refuses a fenced block under no section, or under one it does not know", () => {
    const fence = `${FENCE}\nبَيْتٌ | house | m\n${FENCE}\n`;
    expect(problemsOf(lesson(fence))[0]).toContain("neither");
    expect(problemsOf(lesson(`### Examples\n\n${fence}`))[0]).toContain("neither");
  });

  it("says when prose is left out of the note", () => {
    const { notices } = buildBook(2, [{ name: "sample.md", text: SAMPLE }]);
    expect(notices.some((n) => n.includes("lesson 2") && n.includes("No cards. Leave"))).toBe(true);
    expect(notices.some((n) => n.includes("lesson 1") && n.includes("not in the note"))).toBe(false);
  });

  it("refuses a book that is not in lib/books", () => {
    expect(buildBook(9, []).problems[0]).toContain("no book 9");
  });
});

describe("renderBookModule", () => {
  const { lessons } = buildBook(2, [{ name: "sample.md", text: SAMPLE }]);
  const file = renderBookModule(2, lessons, ["sample.md"]);

  it("exports the name the seed imports", () => {
    expect(bookExportName(2)).toBe("BOOK_2_LESSONS");
    expect(file).toContain("export const BOOK_2_LESSONS: SeedBookLesson[] = [");
  });

  it("writes an empty block as an empty string", () => {
    expect(file).toContain('block: "",');
  });

  it("escapes what would break out of the template literal", () => {
    const tricky = renderBookModule(
      2,
      [{ ...lessons[0], block: "بَيْتٌ | house | baytun | m |  | a `tick`, a ${thing} and a \\ slash" }],
      [],
    );
    expect(tricky).toContain("a \\`tick\\`, a \\${thing} and a \\\\ slash");
  });

  it("has no em dash in it", () => {
    expect(file).not.toContain("\u2014");
  });
});
