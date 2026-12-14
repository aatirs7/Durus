import { eq, sql } from "drizzle-orm";

import { askAnswers, db } from "@/db";
import type { AskAnswer, AskStore } from "@/lib/quran/ask";
import { handle } from "@/lib/quran/handler";

/* Search answers are kept in the database for good (db/schema.ts askAnswers).
   The table is made on first use (same as migration 0008), once per instance. */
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

const store: AskStore = {
  async get(q) {
    await table();
    const [row] = await db.select({ answer: askAnswers.answer }).from(askAnswers).where(eq(askAnswers.q, q)).limit(1);
    return (row?.answer as AskAnswer | undefined) ?? null;
  },
  async put(q, answer) {
    await table();
    /* A checked or flagged answer replaces the one kept before it. */
    await db.insert(askAnswers).values({ q, answer }).onConflictDoUpdate({ target: askAnswers.q, set: { answer } });
  },
};

/*
  Quran Foundation content for the Durus app: GET /api/v1/quran/resources and
  GET /api/v1/quran/chapter/:n?translation=&reciter=.

  Under /api/v1 so the proxy lets it through signed out; it checks its own app
  key (DURUS_APP_KEY, sent as x-durus-key). The Quran Foundation secret lives
  only in this server's environment (QF_CLIENT_ID, QF_CLIENT_SECRET, QF_ENV).
*/
export const runtime = "nodejs";

export async function GET(request: Request) {
  if (!process.env.QF_CLIENT_ID || !process.env.QF_CLIENT_SECRET) {
    return Response.json({ error: "quran_not_configured" }, { status: 503 });
  }
  return handle(request, process.env, store);
}
