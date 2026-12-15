import { sql } from "drizzle-orm";

import { db } from "@/db";
import { cleanReport, fingerprint } from "@/lib/app-errors";

/*
  POST /api/v1/errors: one error report from the Durus app (lib/app-errors.ts
  says what is kept and what never is). Checked with the app key, like the
  Quran routes. Always answers 204 to a real report, so the app never waits
  or retries; a report that cannot be kept is simply dropped.

  The table is made on first use, like ask_answers. Read them grouped with:
  SELECT fingerprint, count(*), max(at), max(build), max(message)
  FROM app_errors GROUP BY 1 ORDER BY 2 DESC;
*/
export const runtime = "nodejs";

let ready: Promise<unknown> | null = null;
const table = () =>
  (ready ??= db
    .execute(
      sql`CREATE TABLE IF NOT EXISTS "app_errors" ("id" bigserial PRIMARY KEY, "at" timestamp with time zone DEFAULT now() NOT NULL, "fingerprint" text NOT NULL, "name" text NOT NULL, "message" text NOT NULL, "stack" text NOT NULL, "fatal" boolean NOT NULL, "where" text NOT NULL, "build" text NOT NULL, "update_id" text NOT NULL, "os" text NOT NULL)`,
    )
    .catch((e) => {
      ready = null;
      throw e;
    }));

export async function POST(request: Request) {
  const key = process.env.DURUS_APP_KEY;
  if (key && request.headers.get("x-durus-key") !== key) return Response.json({ error: "forbidden" }, { status: 403 });
  const text = await request.text().catch(() => "");
  if (text.length > 12000) return new Response(null, { status: 413 });
  let body: unknown = null;
  try {
    body = JSON.parse(text);
  } catch {
    return Response.json({ error: "bad_report" }, { status: 400 });
  }
  const e = cleanReport(body);
  if (!e) return Response.json({ error: "bad_report" }, { status: 400 });
  try {
    await table();
    await db.execute(
      sql`INSERT INTO "app_errors" ("fingerprint", "name", "message", "stack", "fatal", "where", "build", "update_id", "os") VALUES (${fingerprint(e)}, ${e.name}, ${e.message}, ${e.stack}, ${e.fatal}, ${e.where}, ${e.build}, ${e.update}, ${e.os})`,
    );
  } catch (err) {
    console.error("[errors] not kept", err);
  }
  return new Response(null, { status: 204 });
}
