import { describe, expect, it } from "vitest";

import { KNOWN, giftOf, grants, looksFor, roleFor } from "./extras";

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
});
