/*
  Who has the private looks and the gift (owner, 17 and 18 Dec), read from
  this server's environment only. A person is named either by an email they
  have verified or by their Clerk user id (owner, 25 Dec: so nobody has to
  type an address in). Both sides are compared in lower case.

    PRIVATE_LOOKS  "who=look,look;who=" (an empty list means every look)
    PRIVATE_GIFT   JSON: { "people": { "<who>": "her" | "giver" }, ...the gift }
*/
export const KNOWN = ["princess", "moonlit", "andalus", "rose", "cherry", "mughal", "dubai", "desert", "jade", "tulips", "jasmine", "lanterns", "chicago"];

export function grants(raw: string | undefined): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const part of (raw ?? "").split(";")) {
    const [who, looks] = part.split("=");
    if (!who?.trim()) continue;
    const list = (looks ?? "").split(",").map((l) => l.trim()).filter((l) => KNOWN.includes(l));
    out.set(who.trim().toLowerCase(), list.length ? list : KNOWN);
  }
  return out;
}

export type Gift = { people?: Record<string, string>; [k: string]: unknown };

export function giftOf(raw: string | undefined): Gift | null {
  try {
    const g = JSON.parse(raw ?? "") as Gift;
    return g && typeof g === "object" ? g : null;
  } catch {
    return null;
  }
}

/* `ids`: the person's verified emails and their Clerk user id. */
export function looksFor(all: Map<string, string[]>, ids: string[]): string[] {
  const looks = new Set<string>();
  for (const id of ids) for (const l of all.get(id.toLowerCase()) ?? []) looks.add(l);
  return KNOWN.filter((l) => looks.has(l));
}

export function roleFor(g: Gift | null, ids: string[]): "her" | "giver" | null {
  if (!g?.people) return null;
  const people = new Map(Object.entries(g.people).map(([k, v]) => [k.trim().toLowerCase(), v]));
  let role: "her" | "giver" | null = null;
  for (const id of ids) {
    const r = people.get(id.toLowerCase());
    if (r === "her" || r === "giver") role = r;
  }
  return role;
}

/*
  An ayah one of the two chooses for the other's home page, whenever they
  like (owner, 25 Dec: either way round). It is a reference only, never
  words, and the latest one replaces the last. It is kept in the other's
  private Clerk metadata, which no phone can read except through this route.
*/
export type Role = "her" | "giver";
export type SentAyah = { surah: number; ayah: number; at: string; by: Role };

const whole = (v: unknown, max: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= max;

export function cleanAyah(raw: unknown): { surah: number; ayah: number } | null {
  const r = (raw ?? {}) as Record<string, unknown>;
  return whole(r.surah, 114) && whole(r.ayah, 286) ? { surah: r.surah, ayah: r.ayah } : null;
}

export function sentAyah(metadata: unknown): SentAyah | null {
  const kept = ((metadata ?? {}) as Record<string, unknown>).giftAyah as Record<string, unknown> | undefined;
  const ref = cleanAyah(kept);
  return ref && typeof kept?.at === "string" && (kept.by === "her" || kept.by === "giver") ? { ...ref, at: kept.at, by: kept.by } : null;
}

/*
  The ayah already waiting for her the first time (owner, 27 Dec), named in
  the gift as `firstAyah`: { surah, ayah, at }. Only for her, and only until
  the giver chooses another.
*/
export function ayahFor(g: Gift | null, role: Role | null, metadata: unknown): SentAyah | null {
  const sent = sentAyah(metadata);
  if (sent || role !== "her") return sent;
  const first = g?.firstAyah as Record<string, unknown> | undefined;
  const ref = cleanAyah(first);
  return ref && typeof first?.at === "string" ? { ...ref, at: first.at, by: "giver" } : null;
}

/*
  The giver seeing exactly what she will see (owner, 28 Dec): until the time
  in PRIVATE_GIFT_PREVIEW, the giver's account is answered as hers. It ends by
  itself, and it changes nothing for her or for anyone else.
*/
export function previewing(role: Role | null, until: string | undefined, now: Date): boolean {
  const end = Date.parse(until?.trim() ?? "");
  return role === "giver" && Number.isFinite(end) && now.getTime() < end;
}

/* Who has a role, as written: a Clerk user id (case sensitive) or an email. Null for "her" until she is switched on. */
export function personOf(g: Gift | null, role: Role): string | null {
  for (const [who, r] of Object.entries(g?.people ?? {})) if (r === role && who.trim()) return who.trim();
  return null;
}

/*
  She has one choice a calendar month (owner, 27 Dec); the giver has as many
  as they like. When this month's is already used: when it was made.
*/
export function usedThisMonth(role: Role, metadata: unknown, now: Date): string | null {
  const kept = role === "her" ? sentAyah(metadata) : null;
  if (kept?.by !== "her") return null;
  return kept.at.slice(0, 7) === now.toISOString().slice(0, 7) ? kept.at : null;
}
