/*
  What people write to Durus from inside the app: an idea, or a problem
  (POST /api/v1/feedback). Kept as they wrote it, with which build and update
  they were on and nothing that says who they are: no account, device or IP.
*/
export type Feedback = { kind: "idea" | "problem"; text: string; build: string; update: string; os: string };

export const MOST = 2000;
const cut = (v: unknown, n: number) => (typeof v === "string" ? v : "").trim().slice(0, n);

/* As sent, cleaned and cut down; null when there is nothing to keep. */
export function cleanFeedback(body: unknown): Feedback | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const kind = b.kind === "idea" || b.kind === "problem" ? b.kind : null;
  /* A NUL cannot be stored as text. */
  const text = cut(typeof b.text === "string" ? b.text.replaceAll("\u0000", "") : "", MOST);
  if (!kind || text.length < 2) return null;
  return { kind, text, build: cut(b.build, 40), update: cut(b.update, 60), os: cut(b.os, 40) };
}
