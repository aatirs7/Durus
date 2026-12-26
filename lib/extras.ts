/*
  Who has the private looks and the gift (owner, 17 and 18 Dec), read from
  this server's environment only. A person is named either by an email they
  have verified or by their Clerk user id (owner, 25 Dec: so nobody has to
  type an address in). Both sides are compared in lower case.

    PRIVATE_LOOKS  "who=look,look;who=" (an empty list means every look)
    PRIVATE_GIFT   JSON: { "people": { "<who>": "her" | "giver" }, ...the gift }
*/
export const KNOWN = ["princess", "moonlit", "andalus", "rose", "cherry", "mughal", "dubai", "desert", "jade", "tulips", "jasmine", "lanterns"];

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
