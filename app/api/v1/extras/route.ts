import { NextResponse } from "next/server";

import { clerkConfigured, verifyBearer } from "@/lib/api-auth";
import { giftOf, grants, looksFor, roleFor } from "@/lib/extras";

export const runtime = "nodejs";

/*
  What an account has that others do not: the private looks and the gift.
  Who has them lives only in this server's environment (see lib/extras),
  never in the app, in git or in a log. Everyone else gets an empty list,
  which is also the answer when anything here fails.
*/
export async function GET(request: Request) {
  const none = NextResponse.json({ looks: [] }, { headers: { "cache-control": "no-store" } });
  if (!clerkConfigured) return none;
  const who = await verifyBearer(request);
  if (!who) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  const all = grants(process.env.PRIVATE_LOOKS);
  if (all.size === 0) return none;
  try {
    const user = await who.clerkClient.users.getUser(who.clerkUserId);
    /* Only addresses the person has proved are theirs, and their own id. */
    const ids = [who.clerkUserId, ...user.emailAddresses.filter((e) => e.verification?.status === "verified").map((e) => e.emailAddress)];
    const looks = looksFor(all, ids);
    const g = giftOf(process.env.PRIVATE_GIFT);
    const role = roleFor(g, ids);
    const { people: _people, ...rest } = g ?? {};
    return NextResponse.json(
      { looks, ...(role ? { gift: { ...rest, role } } : {}) },
      { headers: { "cache-control": "no-store" } },
    );
  } catch {
    return none;
  }
}
