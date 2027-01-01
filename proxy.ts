import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";

import { isCorsPath, preflightResponse, withCors } from "@/lib/cors";

/*
  In Next 16 the middleware convention was renamed to proxy and runs on the Node
  runtime. clerkMiddleware returns an ordinary handler, so it exports from here
  under the new name unchanged.
*/

/*
  Everything that is reachable signed out.

  /privacy and /support MUST be here. They are the two URLs given to App Store
  Connect and Apple fetches both signed out; behind the gate they answer with a
  redirect to a sign-in screen, which reads as an app whose privacy policy and
  support page cannot be read.

  api/v1 MUST be here too, though for the opposite reason: those routes
  authenticate themselves with a Clerk bearer token from the phone. Left inside
  the gate, an unauthenticated call would come back as a redirect to an HTML
  page, which the sync client reads as a malformed response rather than as an
  auth failure.

  The cron carries its own bearer secret, and the push routes are keyed by an
  endpoint only the browser knows.
*/
const isPublic = createRouteMatcher([
  "/",
  "/privacy",
  "/support",
  "/delete-account",
  "/surah/(.*)",
  "/.well-known/apple-app-site-association",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/unlock(.*)",
  "/api/v1(.*)",
  "/api/push(.*)",
  "/api/cron(.*)",
  "/api/webhooks(.*)",
]);

const clerk = clerkMiddleware(async (auth, request) => {
  const { userId } = await auth();

  /*
    The root is the public home page for everyone, signed in or not (the
    remade site, December 2026). It used to send a session to /today, the
    old web app, which the home page no longer points at.
  */

  /*
    An explicit redirect rather than auth.protect().

    protect() answers 404 when it cannot work out where the sign-in page is,
    which is what a signed-out visit to /today did: not "sign in", but "this
    does not exist". Naming the destination here means it cannot depend on
    environment variables being set somewhere else.
  */
  if (!isPublic(request) && !userId) {
    const signIn = request.nextUrl.clone();
    signIn.pathname = "/sign-in";
    signIn.search = "";
    return NextResponse.redirect(signIn);
  }
});

/*
  CORS for the app's API (lib/cors.ts), so the web app at app.durus.space can
  call it. A preflight is answered here, before Clerk, with 204; every other
  /api/v1 response leaves with the CORS headers added.
*/
export default async function proxy(request: NextRequest, event: NextFetchEvent) {
  if (!isCorsPath(request.nextUrl.pathname)) return clerk(request, event);
  const origin = request.headers.get("origin");
  if (request.method === "OPTIONS") return preflightResponse(origin);
  const response = (await clerk(request, event)) ?? NextResponse.next();
  try {
    return withCors(response, origin);
  } catch {
    /* A response with fixed headers (a redirect) leaves as it is. */
    return response;
  }
}

export const config = {
  matcher: [
    /*
      Clerk's recommended matcher: everything except Next's own static output
      and any file with an extension, plus the API routes, which must run
      through this so `auth()` is available inside them.
    */
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
