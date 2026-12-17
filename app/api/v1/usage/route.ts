import { timingSafeEqual } from "node:crypto";
import { sql } from "drizzle-orm";

import { db } from "@/db";

/*
  Usage counts (DurusIOS src/lib/usage.ts): once a day each phone sends how
  many times each screen and feature was opened the day before, and nothing
  else. No account, no device id, no IP kept: the rows are (day, name, count),
  so a phone's day cannot be told from another's. "phones" counts the
  reports, which is about how many phones opened the app that day.

  GET is for the owner only, with the read key (USAGE_READ_KEY in Vercel; a
  copy in DurusIOS server/.env.local, never in git).
*/
export const runtime = "nodejs";

let ready: Promise<unknown> | null = null;
const table = () =>
  (ready ??= db
    .execute(
      sql`CREATE TABLE IF NOT EXISTS "usage_counts" ("day" date NOT NULL, "name" text NOT NULL, "n" integer NOT NULL DEFAULT 0, PRIMARY KEY ("day", "name"))`,
    )
    .catch((e) => {
      ready = null;
      throw e;
    }));

const NAME = /^[a-z0-9:/._-]{1,60}$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/* A few reports a minute per address at most; the address itself is not stored. */
const recent = new Map<string, { at: number; n: number }>();
function limited(ip: string, now = Date.now()): boolean {
  const r = recent.get(ip);
  if (!r || now - r.at > 60_000) {
    recent.set(ip, { at: now, n: 1 });
    if (recent.size > 5000) recent.clear();
    return false;
  }
  return ++r.n > 6;
}

export async function POST(request: Request) {
  const k = process.env.DURUS_APP_KEY;
  if (k && request.headers.get("x-durus-key") !== k) return Response.json({ error: "forbidden" }, { status: 403 });
  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "?";
  if (limited(ip)) return Response.json({ error: "slow_down" }, { status: 429 });
  const body = (await request.json().catch(() => null)) as { day?: unknown; counts?: unknown } | null;
  const day = typeof body?.day === "string" && DAY.test(body.day) ? body.day : null;
  if (!day) return Response.json({ error: "bad_day" }, { status: 400 });
  const t = Date.parse(`${day}T12:00:00Z`);
  if (!Number.isFinite(t) || Math.abs(Date.now() - t) > 9 * 86_400_000) return Response.json({ error: "bad_day" }, { status: 400 });
  const counts = Object.entries((body?.counts ?? {}) as Record<string, unknown>)
    .filter(([name, n]) => NAME.test(name) && Number.isInteger(n) && (n as number) > 0)
    .slice(0, 120)
    .map(([name, n]) => [name, Math.min(n as number, 5000)] as const);
  counts.push(["phones", 1]);
  await table();
  const values = sql.join(
    counts.map(([name, n]) => sql`(${day}::date, ${name}, ${n})`),
    sql`, `,
  );
  await db.execute(sql`INSERT INTO "usage_counts" ("day", "name", "n") VALUES ${values} ON CONFLICT ("day", "name") DO UPDATE SET "n" = "usage_counts"."n" + EXCLUDED."n"`);
  return Response.json({ ok: true });
}

function readKeyOk(request: Request): boolean {
  const want = process.env.USAGE_READ_KEY ?? "";
  const got = request.headers.get("x-usage-key") ?? "";
  if (want.length < 32 || got.length !== want.length) return false;
  return timingSafeEqual(Buffer.from(got), Buffer.from(want));
}

export async function GET(request: Request) {
  if (!readKeyOk(request)) return Response.json({ error: "forbidden" }, { status: 403 });
  const days = Math.min(Math.max(Number(new URL(request.url).searchParams.get("days")) || 14, 1), 90);
  await table();
  const rows = (
    await db.execute(
      sql`SELECT to_char("day", 'YYYY-MM-DD') AS "day", "name", "n" FROM "usage_counts" WHERE "day" >= current_date - ${days}::int ORDER BY "day" DESC, "n" DESC`,
    )
  ).rows as { day: string; name: string; n: number }[];
  return Response.json({ rows }, { headers: { "Cache-Control": "no-store" } });
}
