import { and, eq, gte, isNull, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { cardStates, profiles, reviews, settings } from "@/db/schema";
import { booksAvailable, lessonLabel } from "@/lib/books";
import { getLastBookLesson } from "@/lib/lessons";
import { sendToProfile } from "@/lib/push";
import { backfillAskVectors } from "@/lib/quran/ask-store";
import { decideReminder } from "@/lib/reminders";

export const dynamic = "force-dynamic";

/*
  The one cron for the whole project. Hourly, and it gates itself, which
  is how both the due count and the notifications get served without a
  second schedule.

  A duplicate invocation is a no-op, because a slot is only served
  once: the last served date and hour are both recorded.
*/
export async function GET(request: Request) {
  const auth = request.headers.get("authorization");
  if (!process.env.CRON_SECRET || auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const now = new Date();

  /*
    Deleted accounts are removed for good an hour after deletion (App Store
    5.1.1(v), and what the privacy policy promises). The account route only
    tombstones, so a request in flight cannot write to a half-deleted account;
    every table cascades from profile, so this one delete takes all its rows.
  */
  await db
    .delete(profiles)
    .where(sql`${profiles.deletedAt} is not null and ${profiles.deletedAt} < now() - interval '1 hour'`);

  /* Search: meanings for kept questions, so a new wording of an old question is answered at once. Never blocks the rest. */
  try {
    await backfillAskVectors(process.env);
  } catch (e) {
    console.error("[cron] ask vectors", e);
  }

  /*
    Every account is gated independently. One tick walks them all, which
    keeps this the only cron in the project no matter how many people
    use the install.
  */
  const rows = await db
    .select({ profileId: settings.profileId, config: settings })
    .from(settings)
    .innerJoin(profiles, and(eq(profiles.id, settings.profileId), isNull(profiles.deletedAt)));

  const results: unknown[] = [];

  /* Where the lessons stop, read once for the whole tick. */
  const lastLesson = await getLastBookLesson();

  for (const { profileId, config } of rows) {
    // 1. The due count. Cheap, runs every tick.
    const [{ dueCount }] = await db
      .select({ dueCount: sql<number>`count(*)::int` })
      .from(cardStates)
      .where(
        and(
          eq(cardStates.profileId, profileId),
          sql`${cardStates.dueAt} <= now()`,
          eq(cardStates.suspended, false),
        ),
      );

    // 2. Gate the notification. The rule lives in lib/reminders.ts and
    //    is unit tested there, because a wrong gate fails silently.
    const local = localParts(now, config.timezone);

    const fourHoursAgo = new Date(now.getTime() - 4 * 3_600_000);
    const [{ recent }] = await db
      .select({ recent: sql<number>`count(*)::int` })
      .from(reviews)
      .where(
        and(
          eq(reviews.profileId, profileId),
          gte(reviews.reviewedAt, fourHoursAgo),
          /* An undone answer is not a session in progress. */
          isNull(reviews.retractedAt),
        ),
      );

    const { send, classNudge, reasons } = decideReminder(config, local, {
      dueCount,
      reviewsInLastFourHours: recent,
    });

    if (!send) {
      results.push({ profileId, dueCount, slot: local.hour, sent: false, reasons });
      continue;
    }

    const notification = classNudge
      ? {
          title: "Durus",
          body: `Add today's words from ${lessonLabel(
            Math.min(config.currentLesson + 1, lastLesson),
            booksAvailable(lastLesson),
          )}`,
          url: "/today",
        }
      : {
          title: "Durus",
          body: `${dueCount} ${dueCount === 1 ? "card" : "cards"} due`,
          url: "/review",
        };

    const delivery = await sendToProfile(profileId, notification);

    /*
      Stamped in the account's own timezone, not UTC. Getting this wrong
      is how you end up with a duplicate on the day the clocks change.
      The hour is recorded alongside the date so the morning send does
      not block the evening one.
    */
    await db
      .update(settings)
      .set({ lastNotifiedOn: local.date, lastNotifiedHour: local.hour })
      .where(eq(settings.profileId, profileId));

    results.push({
      profileId,
      dueCount,
      slot: local.hour,
      sent: true,
      notification,
      delivery,
    });
  }

  return NextResponse.json({ accounts: rows.length, results });
}

/*
  Hour, ISO date, and weekday in the given timezone. Intl rather than a
  library, since this is the only place the app needs it.
*/
function localParts(now: Date, timeZone: string) {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hour12: false,
    weekday: "short",
  });

  const parts = Object.fromEntries(
    fmt.formatToParts(now).map((p) => [p.type, p.value]),
  );

  const weekdays: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };

  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    // Some locales format midnight as 24.
    hour: Number(parts.hour) % 24,
    weekday: weekdays[parts.weekday] ?? -1,
  };
}
