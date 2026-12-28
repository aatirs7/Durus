import { NextResponse } from "next/server";

import { clerkConfigured, verifyBearer } from "@/lib/api-auth";
import { ayahFor, giftOf, grants, looksFor, personOf, previewing, roleFor } from "@/lib/extras";

export const runtime = "nodejs";

/*
  What an account has that others do not: the private looks and the gift.
  Who has them lives only in this server's environment (see lib/extras),
  never in the app, in git or in a log. Everyone else gets an empty list.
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
    const own = roleFor(g, ids);
    const preview = previewing(own, process.env.PRIVATE_GIFT_PREVIEW, new Date());
    const role = preview ? "her" : own;
    const { people: _people, firstAyah: _first, ...rest } = g ?? {};
    /* In a preview, the ayah that waits on her account, not the giver's. */
    const her = preview ? personOf(g, "her") : null;
    const metadata = !preview ? user.privateMetadata : her?.startsWith("user_") ? (await who.clerkClient.users.getUser(her)).privateMetadata : {};
    const ayah = ayahFor(g, role, metadata);
    /* The giver sees her name behind the greeting only as a preview, until she has it herself. */
    if (role === "giver" && personOf(g, "her")) delete rest.nameArabic;
    return NextResponse.json(
      { looks, ...(role ? { gift: { ...rest, role, ...(ayah ? { ayah } : {}) } } : {}) },
      { headers: { "cache-control": "no-store" } },
    );
  } catch {
    /* An error, not an empty answer: the phone then keeps the looks it has. */
    return NextResponse.json({ error: "unavailable" }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}
