import { after } from "next/server";

import { probeModels, seedCalls, withTrace, type AskStore, type AskTrace } from "@/lib/quran/ask";
import { askStore } from "@/lib/quran/ask-store";
import { handle } from "@/lib/quran/handler";
import { keepTiming, recentCalls, timingOn } from "@/lib/search-timing";

/*
  Search answers are kept in the database for good, with near matches
  (lib/quran/ask-store.ts). Keeping one happens after the reply is sent, so
  the reader never waits on the database write (owner, 15 Dec: search slow).
*/
const store: AskStore = {
  ...askStore,
  put: (q, answer, opts) => {
    after(() => askStore.put(q, answer, opts).catch((e) => console.error("[ask] not kept", e)));
    return Promise.resolve();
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
/* A search may wait on two models in turn; the server gives up by itself at about 19 s. */
export const maxDuration = 30;

/*
  Picking the fastest model (lib/quran/ask.ts bySpeed): each server instance
  loads the last hour of model calls from the search timing log every ten
  minutes, and tests the Gemini models every fifteen. Both after the reply.
*/
let seededAt = 0;
let probedAt = 0;
function keepModelsFresh() {
  const now = Date.now();
  if (now - seededAt > 10 * 60_000) {
    seededAt = now;
    after(() => recentCalls().then(seedCalls).catch(() => {}));
  }
  if (now - probedAt > 15 * 60_000) {
    probedAt = now;
    after(async () => {
      const calls = await probeModels(process.env).catch(() => []);
      if (calls.length > 0) await keepTiming({ kind: "probe", ms: calls.reduce((n, c) => n + c.ms, 0), calls }).catch(() => {});
    });
  }
}

export async function GET(request: Request) {
  if (!process.env.QF_CLIENT_ID || !process.env.QF_CLIENT_SECRET) {
    return Response.json({ error: "quran_not_configured" }, { status: 503 });
  }
  const url = new URL(request.url);
  if (!url.pathname.endsWith("/quran/ask")) return handle(request, process.env, store);
  /* A search: timed, with how it was answered and each model call (first month, lib/search-timing.ts). */
  keepModelsFresh();
  const trace: AskTrace = { path: "", calls: [] };
  const t0 = Date.now();
  const res = await withTrace(trace, () => handle(request, process.env, store));
  const ms = Date.now() - t0;
  if (timingOn() && res.ok) {
    const q = url.searchParams.get("q") ?? "";
    const path = url.searchParams.get("not") ? `more:${trace.path || "ai"}` : trace.path || "ai";
    after(() => keepTiming({ kind: "server", q, path, ms, calls: trace.calls }).catch((e) => console.error("[timing] not kept", e)));
  }
  return res;
}
