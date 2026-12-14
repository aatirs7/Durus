/*
  CORS for the app's API (/api/v1), so the Durus web app at app.durus.space
  can call it from the browser. The iPhone app is not a browser and never
  sends an Origin, so nothing here changes for it.

  Only named origins are let in, each echoed back exactly (never "*"), with
  Vary: Origin so a cache never hands one origin's answer to another. The
  local web build is allowed only outside production.
*/

const PRODUCTION_ORIGINS = ["https://app.durus.space"];
const DEV_ORIGINS = ["http://localhost:8093"];

export const CORS_METHODS = "GET, POST, DELETE, OPTIONS";
export const CORS_HEADERS = "x-durus-key, authorization, content-type";

export function allowedOrigins(env: string | undefined = process.env.NODE_ENV): string[] {
  return env === "production" ? PRODUCTION_ORIGINS : [...PRODUCTION_ORIGINS, ...DEV_ORIGINS];
}

/* The paths CORS applies to. */
export function isCorsPath(pathname: string): boolean {
  return pathname === "/api/v1" || pathname.startsWith("/api/v1/");
}

/*
  The headers to add for a request from this origin. Vary: Origin always,
  since the answer depends on it; the rest only for an allowed origin.
*/
export function corsHeaders(origin: string | null, env?: string): Record<string, string> {
  const headers: Record<string, string> = { Vary: "Origin" };
  if (origin && allowedOrigins(env).includes(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = CORS_METHODS;
    headers["Access-Control-Allow-Headers"] = CORS_HEADERS;
    headers["Access-Control-Max-Age"] = "600";
  }
  return headers;
}

/* A preflight: OPTIONS asking about a cross-origin request. Answered 204 with no body. */
export function preflightResponse(origin: string | null, env?: string): Response {
  return new Response(null, { status: 204, headers: corsHeaders(origin, env) });
}

/* Adds the CORS headers to a response on its way out. */
export function withCors<T extends Response>(response: T, origin: string | null, env?: string): T {
  for (const [key, value] of Object.entries(corsHeaders(origin, env))) {
    if (key === "Vary") {
      const vary = response.headers.get("Vary");
      if (!vary) response.headers.set("Vary", value);
      else if (!vary.split(",").some((v) => v.trim().toLowerCase() === "origin")) response.headers.set("Vary", `${vary}, Origin`);
    } else {
      response.headers.set(key, value);
    }
  }
  return response;
}
