/*
  Idempotent. Safe to run more than once.

  Run with: npm run db:seed
*/

import { eq, sql } from "drizzle-orm";
import { db } from "./index";
import { cards, lessons } from "./schema";
import {
  LESSON_TITLES,
  SEED_LESSONS,
  type SeedBookLesson,
} from "./seed-data/lessons-1-4";
import { SEED_LESSONS_5_23 } from "./seed-data/lessons-5-23";
import { BOOK_2_LESSONS } from "./seed-data/book2";
import { BOOKS, bookOf } from "../lib/books";
import { parseCards } from "../lib/parse-cards";

/* Book 1, whose titles are LESSON_TITLES and whose cards are the two files
   above. Its length is lib/books.ts's to say. */
const TOTAL_LESSONS = BOOKS[0].count;

/*
  The books after the first, each from the module scripts/emit-book.ts writes
  for it. A book that has not been emitted yet is an empty list and seeds
  nothing. A further book is one more import and one more entry here.
*/
const FURTHER_BOOKS: SeedBookLesson[][] = [BOOK_2_LESSONS];
/*
  Which lesson the gate starts at. Cards for every lesson in the seed
  data are inserted regardless, because the queue only ever draws from
  lessons up to settings.currentLesson. Lessons past the gate sit in the
  database, seeded and waiting, until Add Lesson N is tapped on Today.
*/
const CURRENT_LESSON = 2;

async function main() {
  const now = new Date();

  /*
    Every lesson's cards, in one list.

    Lesson 4 appears TWICE: once in lessons-1-4 with its note, and again in
    lessons-5-23 carrying the Key's "Lesson 4a" cards with an empty note. Both
    insert into the same lesson, which is what is wanted - the cards are keyed
    on (lessonId, arabic) and the second pass simply adds the ones the first
    did not have.
  */
  const bookOne = [...SEED_LESSONS, ...SEED_LESSONS_5_23];
  const further = FURTHER_BOOKS.flat();

  /*
    Checked before anything is written. A later book's lesson has to carry a
    number that belongs to a later book, and the lesson number it claims
    inside that book has to agree with it: a module emitted for the wrong book
    would otherwise overwrite Book 1's titles and notes, since lessons upsert
    on number.
  */
  for (const l of further) {
    const place = bookOf(l.number);
    if (!place || place.book === 1 || place.lesson !== l.lessonInBook) {
      throw new Error(
        `seed data: lesson number ${l.number} (lesson ${l.lessonInBook} in its book) is not a lesson of a later book`,
      );
    }
    const { errors } = parseCards(l.block);
    if (errors.length > 0) {
      for (const e of errors) console.error(`lesson ${l.number}: ${e.message}`);
      throw new Error(`lesson ${l.number} has ${errors.length} bad lines`);
    }
  }
  if (new Set(further.map((l) => l.number)).size !== further.length) {
    throw new Error("seed data: a later book has the same lesson number twice");
  }

  /*
    Book 1 first and the later books after it, each in lesson order. The card
    loop below walks this list as it stands, and card ids are handed out in
    the order cards are inserted, so this order is the order a learner meets
    the words.
  */
  const allLessons = [...bookOne, ...further];

  /*
    Empty notes are SKIPPED rather than stored.

    Built as a plain Map from every entry, the second lesson 4 would overwrite
    the first one's note with "" - a lesson losing its grammar because more
    vocabulary was added to it.
  */
  const grammarNotes = new Map<number, string>();
  for (const l of bookOne) {
    if (l.grammarNote.trim()) grammarNotes.set(l.number, l.grammarNote);
  }

  for (let number = 1; number <= TOTAL_LESSONS; number += 1) {
    const title = LESSON_TITLES[number - 1];
    await db
      .insert(lessons)
      .values({
        number,
        titleAr: title.ar,
        titleEn: title.en,
        grammarNote: grammarNotes.get(number) ?? null,
        unlockedAt: number <= CURRENT_LESSON ? now : null,
      })
      .onConflictDoUpdate({
        target: lessons.number,
        set: {
          titleAr: title.ar,
          titleEn: title.en,
          grammarNote: grammarNotes.get(number) ?? null,
        },
      });
  }
  console.log(`lessons: ${TOTAL_LESSONS} rows present for book 1`);

  const lessonRows = await db.select().from(lessons);
  const lessonIdByNumber = new Map(lessonRows.map((l) => [l.number, l.id]));

  /*
    A later book's lesson row is written just before that lesson's cards, not
    with all the other rows up front.

    The site treats a book lesson with no cards as a revision lesson and lets
    a learner open it, so thirty one rows sitting there while their cards
    were still going in, or after a run that stopped half way, would all read
    as revision lessons. Written one at a time, a run that stops leaves whole
    lessons behind it and at most the one it was on short of cards.

    Same upsert on number as Book 1, with the titles and the note the lesson
    carries. unlockedAt is left alone on a row that exists, and a new row
    starts locked: the gate reaches these lessons one at a time from lesson
    23. A real revision lesson is a row like any other with an empty block.
  */
  const furtherNumbers = new Set(further.map((l) => l.number));
  async function upsertFurther(l: SeedBookLesson): Promise<number> {
    const note = l.grammarNote.trim() ? l.grammarNote : null;
    const [row] = await db
      .insert(lessons)
      .values({
        number: l.number,
        titleAr: l.titleAr,
        titleEn: l.titleEn,
        grammarNote: note,
      })
      .onConflictDoUpdate({
        target: lessons.number,
        set: { titleAr: l.titleAr, titleEn: l.titleEn, grammarNote: note },
      })
      .returning({ id: lessons.id });
    return row.id;
  }

  let inserted = 0;
  let skipped = 0;

  for (const seed of allLessons) {
    if (furtherNumbers.has(seed.number)) {
      lessonIdByNumber.set(seed.number, await upsertFurther(seed as SeedBookLesson));
    }
    const lessonId = lessonIdByNumber.get(seed.number);
    if (!lessonId) throw new Error(`lesson ${seed.number} is missing`);

    const { cards: parsed, errors } = parseCards(seed.block);
    if (errors.length > 0) {
      // The seed uses the same parser as /add, so a parse error here is a
      // real problem with the data and should stop the run.
      for (const e of errors) console.error(`lesson ${seed.number}: ${e.message}`);
      throw new Error(`lesson ${seed.number} has ${errors.length} bad lines`);
    }

    for (const card of parsed) {
      if (card.warning) console.warn(`lesson ${seed.number}: ${card.warning}`);

      const rows = await db
        .insert(cards)
        .values({
          lessonId,
          type: card.type,
          arabic: card.arabic,
          english: card.english,
          transliteration: card.transliteration,
          gender: card.gender,
          plural: card.plural,
          note: card.note,
        })
        .onConflictDoNothing()
        .returning({ id: cards.id });

      if (rows.length === 0) {
        skipped += 1;
        continue;
      }

      /*
        No cardStates row is created here on purpose. A card with no
        state is what the queue treats as new, so seeded words flow in
        at newPerDay rather than all landing as due on day one.
      */
      inserted += 1;
    }
  }

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(cards);

  if (further.length > 0) {
    console.log(`lessons: ${further.length} rows present for the later books`);
  }
  console.log(`cards: ${inserted} inserted, ${skipped} already present`);
  console.log(`cards total: ${count}`);

  const [current] = await db
    .select()
    .from(lessons)
    .where(eq(lessons.number, CURRENT_LESSON));
  console.log(`current lesson: ${current.number} ${current.titleEn}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
