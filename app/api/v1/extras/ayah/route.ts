import { NextResponse } from "next/server";

import { verifyBearer } from "@/lib/api-auth";
import { cleanAyah, giftOf, personOf, previewing, roleFor, usedThisMonth } from "@/lib/extras";

export const runtime = "nodejs";

/*
  Chooses the ayah on the other one's home page (lib/extras). Only the two
  of them may: anyone else gets the 404 of a route that is not there. Until
  she is switched on, the giver's choice goes to the giver's own account, so
  they can see what she will see.
*/
const answer = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "cache-control": "no-store" } });

export async function POST(request: Request) {
  const who = await verifyBearer(request);
  if (!who) return answer({ error: "unauthenticated" }, 401);
  try {
    const user = await who.clerkClient.users.getUser(who.clerkUserId);
    const ids = [who.clerkUserId, ...user.emailAddresses.filter((e) => e.verification?.status === "verified").map((e) => e.emailAddress)];
    const gift = giftOf(process.env.PRIVATE_GIFT);
    const role = roleFor(gift, ids);
    if (!role) return answer({ error: "not_found" }, 404);
    const ref = cleanAyah(await request.json().catch(() => null));
    if (!ref) return answer({ error: "bad_ayah" }, 400);
    /* The giver trying out her side: it looks sent, and is kept nowhere, so it neither reaches her nor uses her month. */
    if (previewing(role, process.env.PRIVATE_GIFT_PREVIEW, new Date())) return answer({ sent: true, ayah: { ...ref, at: new Date().toISOString(), by: "her" } });
    const other = personOf(gift, role === "giver" ? "her" : "giver");
    let to: string | null = other;
    if (other && !other.startsWith("user_")) {
      const { data } = await who.clerkClient.users.getUserList({ emailAddress: [other] });
      to = data.find((u) => u.emailAddresses.some((e) => e.emailAddress.toLowerCase() === other.toLowerCase() && e.verification?.status === "verified"))?.id ?? null;
    }
    /* The other is named but has no account to be found: say so, rather than quietly keep it here. */
    if (other && !to) return answer({ error: "unavailable" }, 503);
    /* One a month for her, by what the giver's account already holds from her. */
    if (role === "her" && to) {
      const at = usedThisMonth(role, (await who.clerkClient.users.getUser(to)).privateMetadata, new Date());
      if (at) return answer({ error: "month", at }, 409);
    }
    const ayah = { ...ref, at: new Date().toISOString(), by: role };
    await who.clerkClient.users.updateUserMetadata(to ?? who.clerkUserId, { privateMetadata: { giftAyah: ayah } });
    return answer({ sent: to !== null, ayah });
  } catch {
    return answer({ error: "unavailable" }, 503);
  }
}
