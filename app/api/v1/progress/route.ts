import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";

import { db } from "@/db";
import { verifyBearer } from "@/lib/api-auth";
import { cleanProgress, mergeProgress, type Progress } from "@/lib/quran/progress-merge";

/*
  Progress backup (DurusIOS src/sync/progressBackup.ts): what someone has
  marked memorized and understood, their passed tests and bookmarks.

  Who: a signed-in account (Clerk bearer, owner "u:<user id>") and/or the
  phone's backup key (owner "k:<sha256 of the key>"). The key is a 256 bit
  secret the phone keeps in its keychain, so it survives deleting the app on
  that phone; only its hash is stored. A request with both merges the two, so
  signing in brings a guest's marks into the account.

  POST: the phone's copy in, merged with what is kept (src/quran/progressMerge.ts:
  nothing is ever cleared by a merge, so an empty phone cannot wipe a backup),
  saved, and the merged copy sent back. DELETE: the backup is removed.
*/
export const runtime = "nodejs";

let ready: Promise<unknown> | null = null;
const table = () =>
  (ready ??= db
    .execute(
      sql`CREATE TABLE IF NOT EXISTS "progress_backups" ("owner" text PRIMARY KEY, "data" jsonb NOT NULL, "updated_at" timestamp with time zone DEFAULT now() NOT NULL)`,
    )
    .catch((e) => {
      ready = null;
      throw e;
    }));

/* At most 30 a minute per owner: a stolen key cannot be used to hammer the table. */
const recent = new Map<string, { at: number; n: number }>();
function limited(owner: string, now = Date.now()): boolean {
  const r = recent.get(owner);
  if (!r || now - r.at > 60_000) {
    recent.set(owner, { at: now, n: 1 });
    if (recent.size > 5000) recent.clear();
    return false;
  }
  r.n++;
  return r.n > 30;
}

async function owners(request: Request, key: unknown): Promise<string[]> {
  const out: string[] = [];
  const who = await verifyBearer(request).catch(() => null);
  if (who) out.push(`u:${who.clerkUserId}`);
  if (typeof key === "string" && /^[0-9a-f]{64}$/.test(key)) out.push(`k:${createHash("sha256").update(key).digest("hex")}`);
  return out;
}

function appKeyOk(request: Request): boolean {
  const k = process.env.DURUS_APP_KEY;
  return !k || request.headers.get("x-durus-key") === k;
}

export async function POST(request: Request) {
  if (!appKeyOk(request)) return Response.json({ error: "forbidden" }, { status: 403 });
  const text = await request.text().catch(() => "");
  if (text.length > 4_000_000) return Response.json({ error: "too_big" }, { status: 413 });
  let body: { key?: unknown; progress?: unknown } = {};
  try {
    body = JSON.parse(text);
  } catch {
    return Response.json({ error: "bad_json" }, { status: 400 });
  }
  const who = await owners(request, body.key);
  if (who.length === 0) return Response.json({ error: "no_owner" }, { status: 400 });
  if (who.some((o) => limited(o))) return Response.json({ error: "slow_down" }, { status: 429 });
  await table();
  const kept = (await db.execute(sql`SELECT "data" FROM "progress_backups" WHERE "owner" IN (${sql.join(who.map((o) => sql`${o}`), sql`, `)})`)).rows as { data: unknown }[];
  let merged: Progress = cleanProgress(body.progress);
  for (const row of kept) merged = mergeProgress(merged, cleanProgress(row.data));
  const data = JSON.stringify(merged);
  for (const o of who) {
    await db.execute(
      sql`INSERT INTO "progress_backups" ("owner", "data", "updated_at") VALUES (${o}, ${data}::jsonb, now()) ON CONFLICT ("owner") DO UPDATE SET "data" = EXCLUDED."data", "updated_at" = now()`,
    );
  }
  return Response.json({ progress: merged }, { headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(request: Request) {
  if (!appKeyOk(request)) return Response.json({ error: "forbidden" }, { status: 403 });
  /* In a header, never the address: addresses end up in logs. */
  const key = request.headers.get("x-backup-key");
  const who = await owners(request, key);
  if (who.length === 0) return Response.json({ error: "no_owner" }, { status: 400 });
  if (who.some((o) => limited(o))) return Response.json({ error: "slow_down" }, { status: 429 });
  await table();
  await db.execute(sql`DELETE FROM "progress_backups" WHERE "owner" IN (${sql.join(who.map((o) => sql`${o}`), sql`, `)})`);
  return Response.json({ deleted: true }, { headers: { "Cache-Control": "no-store" } });
}
