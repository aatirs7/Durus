import { describe, expect, it } from "vitest";

import { cleanReport, fingerprint, scrub } from "./app-errors";

describe("app error reports", () => {
  it("rejects anything that is not a report", () => {
    expect(cleanReport(null)).toBeNull();
    expect(cleanReport("x")).toBeNull();
    expect(cleanReport({ name: "TypeError" })).toBeNull();
  });

  it("cuts and cleans what it keeps", () => {
    const r = cleanReport({ name: "TypeError", message: "x".repeat(2000), stack: "at a", fatal: true, build: "20", os: "ios 18", extra: "dropped" });
    expect(r?.message.length).toBe(600);
    expect(r?.fatal).toBe(true);
    expect(r).not.toHaveProperty("extra");
  });

  it("blanks emails and long numbers", () => {
    expect(scrub("failed for someone@example.com card 4242424242424242")).toBe("failed for [email] card [number]");
  });

  it("groups the same error from different lines and counts", () => {
    const a = cleanReport({ name: "E", message: "bad index 3", stack: "at f (main.js:10:5)\nat g" })!;
    const b = cleanReport({ name: "E", message: "bad index 9", stack: "at f (main.js:12:7)\nat h" })!;
    expect(fingerprint(a)).toBe(fingerprint(b));
  });
});
