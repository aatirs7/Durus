/*
  Corrects cards that are already live, BY ID, without changing the id.

  The seed cannot do this. It inserts with on conflict do nothing, so a card
  that exists is never touched again, and a card whose Arabic was corrected in
  the seed data would come in as a NEW card with a new id beside the wrong one.
  Reviews, hearts and the phone's bundled content all point at the id, so a
  correction has to change the row and leave the id alone.

  The corrections are a JSON file, a list of:

    { "id": 412, "arabic": "...", "english": "...", "gender": "m", "plural": "...", "note": "..." }

  Only id is required; a field that is left out is left alone. gender, plural
  and note can be given as null or "" to clear them. When arabic changes, the
  transliteration is worked out again from the new Arabic. "transliteration"
  may also be given on its own, to correct a reading and nothing else.

  Run with:
    npx tsx --env-file=.env.local scripts/fix-cards.ts <corrections.json>            shows what would change
    npx tsx --env-file=.env.local scripts/fix-cards.ts <corrections.json> --apply    changes it

  --dry is the default and may be written out. Nothing is written without
  --apply, and nothing is written at all if any correction is wrong.

  The phone keeps its own copy of the cards in its bundle. This changes the
  server's row only.
*/

import { readFileSync } from "node:fs";
import { transliterate } from "../lib/transliterate";

const FIELDS = ["arabic", "english", "transliteration", "gender", "plural", "note"] as const;
type Field = (typeof FIELDS)[number];
type Change = Partial<Record<Field, string | null>>;

const LATIN = /[A-Za-z]/;

/* Reads one correction into the columns to set, or says what is wrong with it. */
function read(raw: unknown, index: number): { id: number; change: Change } | string {
  const at = `correction ${index + 1}`;
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return `${at}: not an object`;
  const fix = raw as Record<string, unknown>;

  if (typeof fix.id !== "number" || !Number.isInteger(fix.id) || fix.id < 1) {
    return `${at}: id must be a whole number`;
  }
  for (const key of Object.keys(fix)) {
    if (key !== "id" && !(FIELDS as readonly string[]).includes(key)) {
      return `${at} (card ${fix.id}): "${key}" is not a field this corrects`;
    }
  }

  const change: Change = {};

  for (const key of ["arabic", "english"] as const) {
    if (fix[key] === undefined) continue;
    const v = fix[key];
    if (typeof v !== "string" || !v.trim()) return `${at} (card ${fix.id}): ${key} cannot be empty`;
    change[key] = v.trim();
  }
  if (change.arabic && LATIN.test(change.arabic)) {
    return `${at} (card ${fix.id}): the arabic contains Latin letters`;
  }

  for (const key of ["transliteration", "plural", "note"] as const) {
    if (fix[key] === undefined) continue;
    const v = fix[key];
    if (v !== null && typeof v !== "string") return `${at} (card ${fix.id}): ${key} must be text or null`;
    change[key] = v === null || !v.trim() ? null : v.trim();
  }
  if (change.plural && LATIN.test(change.plural)) {
    return `${at} (card ${fix.id}): the plural contains Latin letters`;
  }

  if (fix.gender !== undefined) {
    const g = fix.gender === "" ? null : fix.gender;
    if (g !== null && g !== "m" && g !== "f") return `${at} (card ${fix.id}): gender must be m, f or null`;
    change.gender = g;
  }

  /* The reading follows the Arabic unless one was given outright. */
  if (typeof change.arabic === "string" && fix.transliteration === undefined) {
    change.transliteration = transliterate(change.arabic);
  }

  if (Object.keys(change).length === 0) return `${at} (card ${fix.id}): nothing to change`;
  return { id: fix.id, change };
}

async function main() {
  const args = process.argv.slice(2);
  const apply = args.includes("--apply");
  const unknown = args.filter((a) => a.startsWith("--") && a !== "--apply" && a !== "--dry");
  const files = args.filter((a) => !a.startsWith("--"));

  if (unknown.length > 0 || files.length !== 1 || (apply && args.includes("--dry"))) {
    console.error(
      "usage: npx tsx --env-file=.env.local scripts/fix-cards.ts <corrections.json> [--dry | --apply]",
    );
    process.exit(1);
  }

  const parsed: unknown = JSON.parse(readFileSync(files[0], "utf8"));
  if (!Array.isArray(parsed)) throw new Error("the corrections file must be a JSON list");

  const fixes: { id: number; change: Change }[] = [];
  const wrong: string[] = [];
  parsed.forEach((raw, i) => {
    const r = read(raw, i);
    if (typeof r === "string") wrong.push(r);
    else fixes.push(r);
  });
  const ids = fixes.map((f) => f.id);
  for (const id of new Set(ids)) {
    if (ids.filter((x) => x === id).length > 1) wrong.push(`card ${id} is corrected more than once`);
  }

  /*
    The database is only loaded once the file has been read and checked, so a
    bad file fails without a connection. db/index.ts throws on import when
    DATABASE_URL is not set, which is why this is not a top level import.
  */
  const { db } = await import("../db");
  const { cards } = await import("../db/schema");
  const { and, eq, inArray, ne } = await import("drizzle-orm");

  const rows = ids.length > 0 ? await db.select().from(cards).where(inArray(cards.id, ids)) : [];
  const byId = new Map(rows.map((r) => [r.id, r]));

  const planned: { id: number; set: Change }[] = [];

  for (const fix of fixes) {
    const row = byId.get(fix.id);
    if (!row) {
      wrong.push(`card ${fix.id} does not exist`);
      continue;
    }

    /* Only what actually differs is written, and shown. */
    const set: Change = {};
    for (const key of FIELDS) {
      const next = fix.change[key];
      if (next !== undefined && next !== row[key]) set[key] = next;
    }

    /* (lesson, arabic) is unique: the corrected Arabic must not already be
       another card in the same lesson. */
    if (set.arabic) {
      const [clash] = await db
        .select({ id: cards.id })
        .from(cards)
        .where(and(eq(cards.lessonId, row.lessonId), eq(cards.arabic, set.arabic), ne(cards.id, row.id)));
      if (clash) {
        wrong.push(`card ${fix.id}: card ${clash.id} in the same lesson already has the Arabic ${set.arabic}`);
        continue;
      }
    }

    console.log(`card ${fix.id}`);
    if (Object.keys(set).length === 0) {
      console.log("  already as corrected, nothing to change");
      continue;
    }
    for (const key of FIELDS) {
      if (!(key in set)) continue;
      console.log(`  ${key}`);
      console.log(`    before: ${row[key] ?? "(none)"}`);
      console.log(`    after:  ${set[key] ?? "(none)"}`);
    }
    planned.push({ id: fix.id, set });
  }

  if (wrong.length > 0) {
    for (const w of wrong) console.error(w);
    throw new Error(`${wrong.length} corrections are wrong, nothing changed`);
  }

  if (!apply) {
    console.log(`\ndry run: ${planned.length} cards would change. Run again with --apply to change them.`);
    return;
  }

  for (const p of planned) {
    await db
      .update(cards)
      .set(p.set as Partial<typeof cards.$inferInsert>)
      .where(eq(cards.id, p.id));
  }
  console.log(`\n${planned.length} cards changed. Ids are as they were.`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
