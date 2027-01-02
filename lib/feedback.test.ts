import { describe, expect, it } from "vitest";

import { cleanFeedback, MOST } from "./feedback";

describe("what people write to Durus", () => {
  it("keeps the words, the kind and the version, and nothing else", () => {
    expect(cleanFeedback({ kind: "idea", text: "  A Hijri calendar ", build: "20", update: "abc", os: "ios 19", email: "a@b.c", userId: "u" })).toEqual({ kind: "idea", text: "A Hijri calendar", build: "20", update: "abc", os: "ios 19" });
  });
  it("turns away what is empty or not one of the two kinds", () => {
    for (const b of [null, "x", {}, { kind: "idea" }, { kind: "idea", text: "  " }, { kind: "spam", text: "hello" }, { kind: "problem", text: 5 }]) expect(cleanFeedback(b)).toBeNull();
  });
  it("cuts what is too long", () => {
    expect(cleanFeedback({ kind: "problem", text: "a".repeat(9000) })?.text).toHaveLength(MOST);
  });
});
