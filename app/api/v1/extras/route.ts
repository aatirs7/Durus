import { NextResponse } from "next/server";

import { clerkConfigured, verifyBearer } from "@/lib/api-auth";

export const runtime = "nodejs";

/*
  What an account has that others do not: the private looks (owner, 17 Dec).

  The list of who has them lives only in this server's environment
  (PRIVATE_LOOKS: "email=look,look;email=look"), never in the app, in git or
  in a log. Everyone else gets an empty list, which is also the answer when
  anything here fails.
*/
const KNOWN = ["princess", "moonlit", "andalus", "rose", "cherry", "winter"];

function grants(): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const part of (process.env.PRIVATE_LOOKS ?? "").split(";")) {
    const [email, looks] = part.split("=");
    if (!email?.trim()) continue;
    const list = (looks ?? "").split(",").map((l) => l.trim()).filter((l) => KNOWN.includes(l));
    out.set(email.trim().toLowerCase(), list.length ? list : KNOWN);
  }
  return out;
}

export async function GET(request: Request) {
  const none = NextResponse.json({ looks: [] }, { headers: { "cache-control": "no-store" } });
  if (!clerkConfigured) return none;
  const who = await verifyBearer(request);
  if (!who) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  const all = grants();
  if (all.size === 0) return none;
  try {
    const user = await who.clerkClient.users.getUser(who.clerkUserId);
    const looks = new Set<string>();
    for (const e of user.emailAddresses) {
      /* Only an address the person has proved is theirs. */
      if (e.verification?.status !== "verified") continue;
      for (const l of all.get(e.emailAddress.toLowerCase()) ?? []) looks.add(l);
    }
    return NextResponse.json({ looks: KNOWN.filter((l) => looks.has(l)) }, { headers: { "cache-control": "no-store" } });
  } catch {
    return none;
  }
}
