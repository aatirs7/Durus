import { sql } from "drizzle-orm";

import { db } from "@/db";

import { embedMany, type AskAnswer, type AskStore } from "./ask";
import { BOOK } from "./ask-book";

/*
  Where search answers are kept for good, shared by everyone (owner, 14 Dec:
  someone in Africa asks, someone in America a week later gets it at once).

  ask_answers holds one row per question as typed. Two columns were added for
  near matches (DurusIOS server/ask.ts, nearAnswer): `embedding`, the
  question's meaning, and `source`: "ask" for an answer the AI wrote for that
  question, "alias" for one reused from a question meaning the same, "book"
  for the ready-made answers in ask-book.ts. Only "ask" and "book" rows are
  matched, so meaning never drifts from one reused answer to the next. "book"
  rows are only there to be matched; the answer itself always comes from the
  book in code, so a re-checked book wins.

  Everything here is made on first use, like the table itself. If the vector
  extension cannot be made, near matches are simply off.
*/

let ready: Promise<unknown> | null = null;
const table = () =>
  (ready ??= db
    .execute(
      sql`CREATE TABLE IF NOT EXISTS "ask_answers" ("q" text PRIMARY KEY NOT NULL, "answer" jsonb NOT NULL, "created_at" timestamp with time zone DEFAULT now() NOT NULL)`,
    )
    .catch((e) => {
      ready = null;
      throw e;
    }));

let vectorsReady: Promise<boolean> | null = null;
const vectors = () =>
  (vectorsReady ??= (async () => {
    await table();
    await db.execute(sql`CREATE EXTENSION IF NOT EXISTS vector`);
    await db.execute(sql`ALTER TABLE "ask_answers" ADD COLUMN IF NOT EXISTS "embedding" vector(768)`);
    await db.execute(sql`ALTER TABLE "ask_answers" ADD COLUMN IF NOT EXISTS "source" text NOT NULL DEFAULT 'ask'`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "ask_answers_embedding_idx" ON "ask_answers" USING hnsw ("embedding" vector_cosine_ops)`);
    return true;
  })().catch((e) => {
    console.error("[ask] vectors unavailable", e);
    vectorsReady = null;
    return false;
  }));

const literal = (v: number[]) => `[${v.map((x) => (Number.isFinite(x) ? x : 0)).join(",")}]`;

type Row = { q: string; answer: AskAnswer; sim: number; source: string };

export const askStore: AskStore = {
  async get(q) {
    await table();
    const ok = await vectors();
    const rows = ok
      ? ((await db.execute(sql`SELECT "answer" FROM "ask_answers" WHERE "q" = ${q} AND "source" <> 'book' LIMIT 1`)).rows as { answer: AskAnswer }[])
      : ((await db.execute(sql`SELECT "answer" FROM "ask_answers" WHERE "q" = ${q} LIMIT 1`)).rows as { answer: AskAnswer }[]);
    return rows[0]?.answer ?? null;
  },
  async put(q, answer, opts) {
    await table();
    const ok = await vectors();
    if (!ok) {
      await db.execute(
        sql`INSERT INTO "ask_answers" ("q", "answer") VALUES (${q}, ${JSON.stringify(answer)}::jsonb) ON CONFLICT ("q") DO UPDATE SET "answer" = EXCLUDED."answer"`,
      );
      return;
    }
    const source = opts?.alias ? "alias" : "ask";
    const vec = opts?.vec ? literal(opts.vec) : null;
    /* A checked or flagged answer replaces the one kept before; a known meaning is kept unless a new one comes. */
    await db.execute(sql`
      INSERT INTO "ask_answers" ("q", "answer", "source", "embedding")
      VALUES (${q}, ${JSON.stringify(answer)}::jsonb, ${source}, ${vec}::vector)
      ON CONFLICT ("q") DO UPDATE SET
        "answer" = EXCLUDED."answer",
        "source" = CASE WHEN "ask_answers"."source" = 'book' THEN EXCLUDED."source" ELSE "ask_answers"."source" END,
        "embedding" = COALESCE(EXCLUDED."embedding", "ask_answers"."embedding")`);
  },
  async near(vec) {
    if (!(await vectors())) return null;
    const rows = (
      await db.execute(sql`
        SELECT "q", "answer", "source", 1 - ("embedding" <=> ${literal(vec)}::vector) AS "sim"
        FROM "ask_answers"
        WHERE "embedding" IS NOT NULL AND "source" IN ('ask', 'book')
        ORDER BY "embedding" <=> ${literal(vec)}::vector
        LIMIT 1`)
    ).rows as Row[];
    const r = rows[0];
    if (!r) return null;
    const answer = r.source === "book" ? (BOOK[r.q] ?? r.answer) : r.answer;
    return { q: r.q, answer, sim: Number(r.sim) };
  },
};

/*
  Hourly from the cron: puts the book's questions in the table (to be matched),
  then gives meanings to up to `limit` kept questions that have none, in one
  call, well under the free embedding limit (about 100 a minute).
*/
export async function backfillAskVectors(env: Record<string, string | undefined>, limit = 40): Promise<{ book: number; embedded: number }> {
  if (!(await vectors())) return { book: 0, embedded: 0 };
  const keys = Object.keys(BOOK);
  const have = new Set(
    ((await db.execute(sql`SELECT "q" FROM "ask_answers" WHERE "q" IN ${keys}`)).rows as { q: string }[]).map((r) => r.q),
  );
  /* A hundred a run, so the first runs stay short. */
  const missing = keys.filter((k) => !have.has(k) && BOOK[k].results.length > 0).slice(0, 100);
  for (const k of missing) {
    await db.execute(
      sql`INSERT INTO "ask_answers" ("q", "answer", "source") VALUES (${k}, ${JSON.stringify(BOOK[k])}::jsonb, 'book') ON CONFLICT ("q") DO NOTHING`,
    );
  }
  const todo = (
    await db.execute(sql`
      SELECT "q" FROM "ask_answers"
      WHERE "embedding" IS NULL AND "source" IN ('ask', 'book') AND jsonb_array_length("answer"->'results') > 0
      ORDER BY "created_at" DESC
      LIMIT ${limit}`)
  ).rows as { q: string }[];
  if (todo.length === 0) return { book: missing.length, embedded: 0 };
  const vecs = await embedMany(
    todo.map((r) => r.q),
    env,
    15000,
  );
  if (!vecs) return { book: missing.length, embedded: 0 };
  for (let i = 0; i < todo.length; i++) {
    await db.execute(sql`UPDATE "ask_answers" SET "embedding" = ${literal(vecs[i])}::vector WHERE "q" = ${todo[i].q}`);
  }
  return { book: missing.length, embedded: todo.length };
}
