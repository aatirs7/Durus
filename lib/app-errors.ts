/*
  Error reports from the Durus app (POST /api/v1/errors), so a crash on
  someone's phone is seen before it turns into a review.

  Nothing here says who the person is: no account, profile, device id, IP or
  anything they typed. Only what broke (name, message, stack), where in the
  code, and which build and update was running. Text that looks like an email
  or a long number is blanked before it is kept, in case a message carries one.
*/

export type AppError = {
  name: string;
  message: string;
  stack: string;
  fatal: boolean;
  where: string;
  build: string;
  update: string;
  os: string;
};

const cut = (v: unknown, n: number) => (typeof v === "string" ? v : "").slice(0, n);

export function scrub(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[email]")
    .replace(/\d{6,}/g, "[number]");
}

/* A report as sent, cleaned and cut down; null when it is not one. */
export function cleanReport(body: unknown): AppError | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const name = cut(b.name, 120).trim() || "Error";
  const message = scrub(cut(b.message, 600));
  const stack = scrub(cut(b.stack, 4000));
  if (!message && !stack) return null;
  return {
    name,
    message,
    stack,
    fatal: b.fatal === true,
    where: cut(b.where, 40),
    build: cut(b.build, 40),
    update: cut(b.update, 60),
    os: cut(b.os, 40),
  };
}

/* Same error, same group: the name, the message without numbers, and the first stack line. */
export function fingerprint(e: AppError): string {
  const top = e.stack.split("\n").find((l) => l.trim()) ?? "";
  return `${e.name}|${e.message.replace(/\d+/g, "#")}|${top.replace(/:\d+:\d+/g, "")}`.slice(0, 300);
}
