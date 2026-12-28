import { describe, expect, it } from "vitest";

import { ayahFor, previewing, KNOWN, cleanAyah, giftOf, grants, looksFor, personOf, roleFor, sentAyah, usedThisMonth } from "./extras";

describe("private looks and the gift", () => {
  it("match a verified email or a Clerk user id, in any case", () => {
    const all = grants("Someone@Example.com=;user_3AbCdEf=rose,princess,nonsense");
    expect(looksFor(all, ["someone@example.com"])).toEqual(KNOWN);
    expect(looksFor(all, ["user_3AbCdEf"])).toEqual(["princess", "rose"]);
    expect(looksFor(all, ["USER_3ABCDEF"])).toEqual(["princess", "rose"]);
    expect(looksFor(all, ["other@example.com", "user_x"])).toEqual([]);
  });

  it("give the role by email or id, and nothing for anyone else", () => {
    const g = giftOf(JSON.stringify({ people: { "Giver@Example.com": "giver", user_3AbCdEf: "her" }, name: "X" }));
    expect(roleFor(g, ["giver@example.com"])).toBe("giver");
    expect(roleFor(g, ["user_3abcdef"])).toBe("her");
    expect(roleFor(g, ["user_nobody"])).toBeNull();
    expect(roleFor(giftOf("not json"), ["giver@example.com"])).toBeNull();
  });

  it("no longer hands out the winter look", () => {
    expect(KNOWN).not.toContain("winter");
  });

  it("takes a real reference only, and finds the other person", () => {
    expect(cleanAyah({ surah: 13, ayah: 28, note: "x" })).toEqual({ surah: 13, ayah: 28 });
    for (const bad of [null, {}, { surah: 0, ayah: 1 }, { surah: 115, ayah: 1 }, { surah: 1.5, ayah: 1 }, { surah: "13", ayah: 28 }]) expect(cleanAyah(bad)).toBeNull();
    const kept = { surah: 13, ayah: 28, at: "2026-12-25T00:00:00.000Z", by: "giver" };
    expect(sentAyah({ giftAyah: kept })).toEqual(kept);
    expect(sentAyah({ giftAyah: { ...kept, by: "someone" } })).toBeNull();
    expect(sentAyah({})).toBeNull();
    const g = { people: { "giver@example.com": "giver", user_3AbC: "her" } };
    expect(personOf(g, "her")).toBe("user_3AbC");
    expect(personOf(g, "giver")).toBe("giver@example.com");
    expect(personOf({ people: { "giver@example.com": "giver" } }, "her")).toBeNull();
  });

  it("gives her one choice a month, and the giver as many as they like", () => {
    const now = new Date("2026-12-27T12:00:00Z");
    const kept = (at: string, by: string) => ({ giftAyah: { surah: 13, ayah: 28, at, by } });
    expect(usedThisMonth("her", kept("2026-12-01T00:00:00.000Z", "her"), now)).toBe("2026-12-01T00:00:00.000Z");
    expect(usedThisMonth("her", kept("2026-11-30T23:59:59.000Z", "her"), now)).toBeNull();
    expect(usedThisMonth("her", kept("2025-12-27T00:00:00.000Z", "her"), now)).toBeNull();
    /* The giver's own preview, kept on the same account, is not hers. */
    expect(usedThisMonth("her", kept("2026-12-26T00:00:00.000Z", "giver"), now)).toBeNull();
    expect(usedThisMonth("giver", kept("2026-12-26T00:00:00.000Z", "her"), now)).toBeNull();
    expect(usedThisMonth("her", {}, now)).toBeNull();
  });
});

describe("the ayah waiting for her", () => {
  const g = { firstAyah: { surah: 19, ayah: 96, at: "2026-12-28T00:00:00.000Z" } };
  const sent = { giftAyah: { surah: 2, ayah: 255, at: "2026-12-29T00:00:00.000Z", by: "giver" } };
  it("is hers alone, until another is chosen", () => {
    expect(ayahFor(g, "her", {})).toEqual({ surah: 19, ayah: 96, at: "2026-12-28T00:00:00.000Z", by: "giver" });
    expect(ayahFor(g, "her", sent)).toEqual(sent.giftAyah);
    expect(ayahFor(g, "giver", {})).toBeNull();
    expect(ayahFor(g, null, {})).toBeNull();
  });
  it("is nothing when it is missing or malformed", () => {
    expect(ayahFor({}, "her", {})).toBeNull();
    expect(ayahFor({ firstAyah: { surah: 200, ayah: 1, at: "x" } }, "her", {})).toBeNull();
    expect(ayahFor({ firstAyah: { surah: 19, ayah: 96 } }, "her", {})).toBeNull();
  });
});

describe("the giver seeing her side", () => {
  const now = new Date("2026-12-28T06:00:00.000Z");
  const later = "2026-12-29T06:00:00.000Z";
  it("is the giver's alone, and ends by itself", () => {
    expect(previewing("giver", later, now)).toBe(true);
    expect(previewing("giver", later, new Date(later))).toBe(false);
    expect(previewing("her", later, now)).toBe(false);
    expect(previewing(null, later, now)).toBe(false);
  });
  it("is off when no time, or nonsense, is set", () => {
    for (const v of [undefined, "", "soon"]) expect(previewing("giver", v, now)).toBe(false);
  });
});
