/*
  Writes a book's seed module under db/seed-data from the transcribed markdown.

  The general form of scripts/emit-lessons-5-23.ts, which still writes Book 1's
  lessons 5 to 23 and is left as it was. The reading itself is in
  lib/book-markdown.ts, where the format is described and tested; this file is
  the command line.

  Run with:
    npx tsx scripts/emit-book.ts <book number> <out file under db/seed-data> <markdown file>...

  For example:
    npx tsx scripts/emit-book.ts 2 book2.ts notes/book2-L01-08.md notes/book2-L09-16.md

  It reads files and writes one file. It does not touch the database; db/seed.ts
  does that, from the file this writes.
*/

import { readFileSync, writeFileSync } from "node:fs";
import { basename, isAbsolute, join, relative, resolve } from "node:path";
import { bookExportName, buildBook, renderBookModule } from "../lib/book-markdown";
import { parseCards } from "../lib/parse-cards";

const [bookArg, outArg, ...sources] = process.argv.slice(2);

if (!bookArg || !outArg || sources.length === 0) {
  console.error(
    "usage: npx tsx scripts/emit-book.ts <book number> <out file under db/seed-data> <markdown file>...",
  );
  process.exit(1);
}

const book = Number(bookArg);
if (!Number.isInteger(book) || book < 2) {
  console.error(
    `"${bookArg}" is not a book this writes. Book 1 is db/seed-data/lessons-1-4.ts and lessons-5-23.ts; this is for book 2 and up.`,
  );
  process.exit(1);
}

/* The out file may be given as book2.ts or as db/seed-data/book2.ts. Either
   way it has to land inside db/seed-data, which is where the seed looks. */
const seedData = resolve(__dirname, "..", "db", "seed-data");
const out = isAbsolute(outArg)
  ? outArg
  : outArg.includes("/") || outArg.includes("\\")
    ? resolve(process.cwd(), outArg)
    : join(seedData, outArg);
const inside = relative(seedData, out);
if (inside.startsWith("..") || isAbsolute(inside) || !out.endsWith(".ts")) {
  console.error(`the out file must be a .ts file under db/seed-data, not ${outArg}`);
  process.exit(1);
}

const { lessons, problems, notices } = buildBook(
  book,
  sources.map((path) => ({ name: basename(path), text: readFileSync(path, "utf8") })),
);

for (const n of notices) console.log(`note: ${n}`);

if (lessons.length === 0 && problems.length === 0) {
  problems.push("no lessons found: is there a line that reads ## Lesson 1 ?");
}

if (problems.length > 0) {
  for (const p of problems) console.error(p);
  console.error(`\n${problems.length} problems, nothing written`);
  process.exit(1);
}

writeFileSync(out, renderBookModule(book, lessons, sources.map((s) => basename(s))), "utf8");

const cards = lessons.reduce((n, l) => n + parseCards(l.block).cards.length, 0);
const empty = lessons.filter((l) => !l.block).map((l) => l.lessonInBook);
console.log(`wrote ${out}`);
console.log(
  `${bookExportName(book)}: book ${book} lessons ${lessons[0].lessonInBook} to ${lessons[lessons.length - 1].lessonInBook}, numbers ${lessons[0].number} to ${lessons[lessons.length - 1].number}, ${cards} cards`,
);
if (empty.length > 0) console.log(`no cards in lesson ${empty.join(", ")}`);
