import { describe, expect, it } from "vitest";

import { KNOWN, cleanAyah, giftOf, grants, looksFor, personOf, roleFor, sentAyah } from "./extras";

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
});
