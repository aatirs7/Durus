import { sql } from "drizzle-orm";

import { db } from "@/db";
import { clerkConfigured, verifyBearer } from "@/lib/api-auth";
import { giftOf, personOf } from "@/lib/extras";
import { cleanFeedback } from "@/lib/feedback";

/*
  POST /api/v1/feedback: an idea or a problem written inside the app
  (lib/feedback.ts says what is kept). Checked with the app key. Unlike an
  error report it says when it could not be kept, so the person can try again.

  GET: the newest of them, for the owner's account only, which reads them in
  the app. The table is made on first use, like app_errors.
*/
export const runtime = "nodejs";

let ready: Promise<unknown> | null = null;
const table = () =>
  (ready ??= db
    .execute(
      sql`CREATE TABLE IF NOT EXISTS "app_feedback" ("id" bigserial PRIMARY KEY, "at" timestamp with time zone DEFAULT now() NOT NULL, "kind" text NOT NULL, "text" text NOT NULL, "build" text NOT NULL, "update_id" text NOT NULL, "os" text NOT NULL)`,
    )
    .catch((e) => {
      ready = null;
      throw e;
    }));

/* A few a minute per address at most; the address itself is not stored. */
const recent = new Map<string, { at: number; n: number }>();
function limited(ip: string, now = Date.now()): boolean {
  const r = recent.get(ip);
  if (!r || now - r.at > 60_000) {
    if (recent.size > 5000) recent.clear();
    recent.set(ip, { at: now, n: 1 });
    return false;
  }
  return ++r.n > 5;
}

export async function POST(request: Request) {
  const key = process.env.DURUS_APP_KEY;
  if (key && request.headers.get("x-durus-key") !== key) return Response.json({ error: "forbidden" }, { status: 403 });
  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "?";
  if (limited(ip)) return Response.json({ error: "slow_down" }, { status: 429 });
  const raw = await request.text().catch(() => "");
  if (raw.length > 20000) return new Response(null, { status: 413 });
  let body: unknown = null;
  try {
    body = JSON.parse(raw);
  } catch {
    /* Turned away below. */
  }
  const f = cleanFeedback(body);
  if (!f) return Response.json({ error: "bad_feedback" }, { status: 400 });
  try {
    await table();
    await db.execute(sql`INSERT INTO "app_feedback" ("kind", "text", "build", "update_id", "os") VALUES (${f.kind}, ${f.text}, ${f.build}, ${f.update}, ${f.os})`);
  } catch (err) {
    console.error("[feedback] not kept", err instanceof Error ? err.name : "error");
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
  return Response.json({ ok: true });
}

export async function GET(request: Request) {
  const no = () => Response.json({ error: "forbidden" }, { status: 403 });
  const who = clerkConfigured ? await verifyBearer(request) : null;
  /* The owner is one account id, and only ever that. */
  const owner = personOf(giftOf(process.env.PRIVATE_GIFT), "giver");
  if (!who || !owner) return no();
  if (who.clerkUserId !== owner) {
    if (owner.startsWith("user_")) return no();
    const user = await who.clerkClient.users.getUser(who.clerkUserId).catch(() => null);
    if (!user?.emailAddresses.some((e) => e.verification?.status === "verified" && e.emailAddress.toLowerCase() === owner.toLowerCase())) return no();
  }
  await table();
  const rows = (await db.execute(sql`SELECT "id"::text AS "id", "at", "kind", "text", "build", "os" FROM "app_feedback" ORDER BY "id" DESC LIMIT 200`)).rows;
  return Response.json({ rows }, { headers: { "cache-control": "no-store" } });
}
