import { sql } from "drizzle-orm";

import { db } from "@/db";
import type { AskCall } from "@/lib/quran/ask";

/*
  How long searches take, for the first month (owner, 15 Dec: track every
  search so it can be made faster). Three kinds of row in search_timings:

    server  one per search the server answered: how (memory, kept, book,
            near, ai), the total, and every model call with its time
    app     one per search on the phone: from the search starting to the
            results on screen, and whether the phone had them already
    probe   the Gemini models tested now and then (lib/quran/ask.ts)

  The question as typed is kept, as the search store already keeps it;
  nothing about the person. Recording stops on TIMING_UNTIL. Read with:
  SELECT kind, path, percentile_cont(0.5) WITHIN GROUP (ORDER BY ms), count(*)
  FROM search_timings GROUP BY 1, 2;
*/
export const TIMING_UNTIL = Date.parse("2027-01-15T00:00:00Z");
export const timingOn = (now = Date.now()) => now < TIMING_UNTIL;

let ready: Promise<unknown> | null = null;
const table = () =>
  (ready ??= db
    .execute(
      sql`CREATE TABLE IF NOT EXISTS "search_timings" ("id" bigserial PRIMARY KEY, "at" timestamp with time zone DEFAULT now() NOT NULL, "kind" text NOT NULL, "q" text NOT NULL DEFAULT '', "path" text NOT NULL DEFAULT '', "ms" integer NOT NULL, "calls" jsonb NOT NULL DEFAULT '[]'::jsonb)`,
    )
    .catch((e) => {
      ready = null;
      throw e;
    }));

export async function keepTiming(row: { kind: "server" | "app" | "probe"; q?: string; path?: string; ms: number; calls?: AskCall[] }): Promise<void> {
  if (!timingOn()) return;
  await table();
  await db.execute(
    sql`INSERT INTO "search_timings" ("kind", "q", "path", "ms", "calls") VALUES (${row.kind}, ${(row.q ?? "").slice(0, 200)}, ${(row.path ?? "").slice(0, 20)}, ${Math.max(0, Math.round(row.ms))}, ${JSON.stringify(row.calls ?? [])}::jsonb)`,
  );
}

/* Every model call in the last hour, from all server instances, for picking the fastest model. */
export async function recentCalls(): Promise<AskCall[]> {
  await table();
  const rows = (await db.execute(sql`SELECT "calls" FROM "search_timings" WHERE "at" > now() - interval '1 hour' AND "calls" <> '[]'::jsonb ORDER BY "at" DESC LIMIT 300`)).rows as { calls: AskCall[] }[];
  return rows.flatMap((r) => (Array.isArray(r.calls) ? r.calls : []));
}
