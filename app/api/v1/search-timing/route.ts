import { keepTiming, timingOn } from "@/lib/search-timing";

/*
  POST /api/v1/search-timing: how long one search took on the phone, from
  the search starting to the results on screen (lib/search-timing.ts). App
  key checked like the Quran routes; always 204 so the phone never waits.
*/
export const runtime = "nodejs";

export async function POST(request: Request) {
  const key = process.env.DURUS_APP_KEY;
  if (key && request.headers.get("x-durus-key") !== key) return Response.json({ error: "forbidden" }, { status: 403 });
  if (!timingOn()) return new Response(null, { status: 204 });
  const b = (await request.json().catch(() => null)) as { q?: unknown; ms?: unknown; source?: unknown } | null;
  const ms = Number(b?.ms);
  if (!b || !Number.isFinite(ms) || ms < 0 || ms > 120_000) return Response.json({ error: "bad_timing" }, { status: 400 });
  await keepTiming({ kind: "app", q: typeof b.q === "string" ? b.q : "", path: typeof b.source === "string" ? b.source.slice(0, 20) : "", ms }).catch((e) =>
    console.error("[timing] not kept", e),
  );
  return new Response(null, { status: 204 });
}
