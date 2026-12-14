import { describe, expect, it } from "vitest";

import { allowedOrigins, corsHeaders, isCorsPath, preflightResponse, withCors } from "./cors";

describe("cors", () => {
  it("lets in the web app in production, and localhost only outside it", () => {
    expect(allowedOrigins("production")).toEqual(["https://app.durus.space"]);
    expect(allowedOrigins("development")).toContain("http://localhost:8093");
    expect(corsHeaders("http://localhost:8093", "production")["Access-Control-Allow-Origin"]).toBeUndefined();
    expect(corsHeaders("http://localhost:8093", "development")["Access-Control-Allow-Origin"]).toBe("http://localhost:8093");
  });

  it("echoes an allowed origin with the methods and headers the app sends", () => {
    const h = corsHeaders("https://app.durus.space", "production");
    expect(h["Access-Control-Allow-Origin"]).toBe("https://app.durus.space");
    expect(h["Access-Control-Allow-Methods"]).toBe("GET, POST, DELETE, OPTIONS");
    expect(h["Access-Control-Allow-Headers"]).toBe("x-durus-key, authorization, content-type");
    expect(h.Vary).toBe("Origin");
  });

  it("gives any other origin, or none, only Vary", () => {
    expect(corsHeaders("https://evil.example", "production")).toEqual({ Vary: "Origin" });
    expect(corsHeaders(null, "production")).toEqual({ Vary: "Origin" });
  });

  it("answers a preflight with 204 and no body", async () => {
    const r = preflightResponse("https://app.durus.space", "production");
    expect(r.status).toBe(204);
    expect(r.headers.get("Access-Control-Allow-Origin")).toBe("https://app.durus.space");
    expect(await r.text()).toBe("");
  });

  it("adds to a response and keeps its existing Vary", () => {
    const r = new Response("{}", { headers: { Vary: "Accept-Encoding" } });
    withCors(r, "https://app.durus.space", "production");
    expect(r.headers.get("Vary")).toBe("Accept-Encoding, Origin");
    expect(r.headers.get("Access-Control-Allow-Origin")).toBe("https://app.durus.space");
    withCors(r, "https://app.durus.space", "production");
    expect(r.headers.get("Vary")).toBe("Accept-Encoding, Origin");
  });

  it("covers the app's API and nothing else", () => {
    expect(isCorsPath("/api/v1/sync")).toBe(true);
    expect(isCorsPath("/api/v1/quran/words")).toBe(true);
    expect(isCorsPath("/api/v1")).toBe(true);
    expect(isCorsPath("/api/v10")).toBe(false);
    expect(isCorsPath("/api/cron/tick")).toBe(false);
    expect(isCorsPath("/today")).toBe(false);
  });
});
