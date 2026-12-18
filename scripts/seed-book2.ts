/*
  One-shot insert of Book 2 (lessons 24 to 54) into the database.

  The cards get EXPLICIT ids from 2000 upwards, in the order of the seed
  module, because the phone app bundles the same ids and the order of ids is
  the order a learner meets the words. Everything goes in as one transaction.

  Without --apply it only reads and reports.
    tsx --env-file=<env> scripts/seed-book2.ts
    tsx --env-file=<env> scripts/seed-book2.ts --apply
*/
import { neon } from "@neondatabase/serverless";
import { BOOK_2_LESSONS } from "../db/seed-data/book2";
import { parseCards } from "../lib/parse-cards";
import { bookOf } from "../lib/books";

const FIRST_ID = 2000;
const apply = process.argv.includes("--apply");
const sql = neon(process.env.DATABASE_URL!);

async function snapshot() {
  const [c] = await sql`
    select count(*)::int as n, max(c.id)::int as max_id,
      md5(string_agg(c.id || '|' || c.lesson_id || '|' || c.type || '|' || c.arabic || '|' || c.english || '|' ||
        coalesce(c.transliteration,'') || '|' || coalesce(c.gender::text,'') || '|' || coalesce(c.plural,'') || '|' || coalesce(c.note,''), '~' order by c.id)) as sum
    from cards c where c.id < ${FIRST_ID}`;
  const ranges = await sql`
    select l.deck, count(*)::int as n, min(c.id)::int as lo, max(c.id)::int as hi
    from cards c join lessons l on l.id = c.lesson_id group by l.deck order by 1`;
  const [ls] = await sql`select count(*)::int as n, max(id)::int as max_id, max(number) filter (where deck = 'book')::int as max_book from lessons`;
  const [cs] = await sql`select last_value::int as v from cards_id_seq`;
  const [lseq] = await sql`select last_value::int as v from lessons_id_seq`;
  const [clash] = await sql`select count(*)::int as n from cards where id >= ${FIRST_ID} and id < 100000`;
  const [b2] = await sql`select count(*)::int as n from lessons where number between 24 and 54`;
  return { bookAndNumbers: c, ranges, lessons: ls, cardsSeq: cs.v, lessonsSeq: lseq.v, idsFrom2000: clash.n, book2Lessons: b2.n };
}

async function main() {
  const rows: { lesson: number; card: ReturnType<typeof parseCards>["cards"][number] }[] = [];
  for (const l of BOOK_2_LESSONS) {
    const place = bookOf(l.number);
    if (!place || place.book !== 2 || place.lesson !== l.lessonInBook) throw new Error(`bad lesson ${l.number}`);
    const { cards, errors } = parseCards(l.block);
    if (errors.length) throw new Error(`lesson ${l.number}: ${errors.length} bad lines`);
    const seen = new Set<string>();
    for (const card of cards) {
      if (seen.has(card.arabic)) throw new Error(`lesson ${l.number}: twice ${card.arabic}`);
      seen.add(card.arabic);
      rows.push({ lesson: l.number, card });
    }
  }
  console.log(`module: ${BOOK_2_LESSONS.length} lessons, ${rows.length} cards, ids ${FIRST_ID} to ${FIRST_ID + rows.length - 1}`);

  const before = await snapshot();
  console.log("before", JSON.stringify(before));
  if (!apply) return;

  if (before.idsFrom2000 !== 0 || before.book2Lessons !== 0) throw new Error("not a clean start, stopping");
  if (before.cardsSeq >= FIRST_ID) throw new Error("card sequence is already past 2000");

  const stmts = [];
  for (const l of BOOK_2_LESSONS) {
    stmts.push(sql`insert into lessons (number, title_ar, title_en, grammar_note) values (${l.number}, ${l.titleAr}, ${l.titleEn}, ${l.grammarNote.trim() || null})`);
  }
  rows.forEach((r, i) => {
    const c = r.card;
    stmts.push(sql`insert into cards (id, lesson_id, type, arabic, english, transliteration, gender, plural, note)
      values (${FIRST_ID + i}, (select id from lessons where number = ${r.lesson}), ${c.type}, ${c.arabic}, ${c.english},
      ${c.transliteration ?? null}, ${c.gender ?? null}, ${c.plural ?? null}, ${c.note ?? null})`);
  });
  stmts.push(sql`select setval('cards_id_seq', ${FIRST_ID + rows.length - 1})`);
  await sql.transaction(stmts);

  const after = await snapshot();
  console.log("after", JSON.stringify(after));
  const [got] = await sql`select count(*)::int as n, min(id)::int as lo, max(id)::int as hi from cards where id >= ${FIRST_ID} and id < 100000`;
  console.log("book 2 cards", JSON.stringify(got));
  console.log(after.bookAndNumbers.sum === before.bookAndNumbers.sum ? "Book 1 rows unchanged" : "FAIL: Book 1 rows changed");
  const [old] = await sql`select count(*)::int as n from cards where id < ${FIRST_ID}`;
  console.log("cards below 2000:", old.n);
}
main().catch((e) => { console.error(e.message); process.exit(1); });
