"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { cards, lessons, settings } from "@/db/schema";
import { bookOf, booksAvailable, lastOfBook, lessonLabel } from "@/lib/books";
import { getLastBookLesson } from "@/lib/lessons";
import { getSettingsFor, requireProfileId } from "@/lib/session";

/*
  Vocabulary lives in the repository, seeded lesson by lesson as class
  covers them. Every seeded card is in the database from the start, but
  the queue only ever draws from lessons up to settings.currentLesson,
  so nothing from a lesson that has not been taught can appear.

  Advancing the gate is therefore the only thing this has to do.
*/

export type NextLesson =
  /* label is the lesson's name on screen, "Lesson 5" or "Book 2, Lesson 5". */
  | { state: "ready"; number: number; label: string; titleEn: string; cardCount: number }
  /* The lesson belongs to a book but is not in the database yet. */
  | { state: "coming-soon"; number: number; label: string }
  /* The last lesson of the last book that has lessons. */
  | { state: "finished"; book: number }
  | null;

/*
  The next lesson, once it is in the database.

  Where the lessons stop is asked of the database, not written down here, so
  lesson 23 leads on to 24 the moment 24 exists and is the end of Book 1 until
  then.
*/
export async function getNextLesson(): Promise<NextLesson> {
  const profileId = await requireProfileId();
  const config = await getSettingsFor(profileId);
  const number = config.currentLesson + 1;

  const last = await getLastBookLesson();
  const available = booksAvailable(last);
  const label = lessonLabel(number, available);

  if (number > last) {
    /*
      Past the last lesson there is. That is the end of a book only when the
      book is all there; a book that is part way in has more coming.
    */
    const place = bookOf(last);
    if (!place || last === lastOfBook(place.book)) {
      return { state: "finished", book: place?.book ?? 1 };
    }
    return { state: "coming-soon", number, label };
  }

  const [row] = await db
    .select({
      number: lessons.number,
      titleEn: lessons.titleEn,
      cardCount: sql<number>`count(${cards.id})::int`,
    })
    .from(lessons)
    .leftJoin(cards, eq(cards.lessonId, lessons.id))
    .where(and(eq(lessons.number, number), eq(lessons.deck, "book")))
    .groupBy(lessons.number, lessons.titleEn);

  /* A gap in the numbering: the lesson after it exists but this one does not. */
  if (!row) return { state: "coming-soon", number, label };

  /*
    A lesson with no cards is NOT held back. Book 2 has revision lessons that
    teach no new words, and they still have to be opened or the learner is
    stuck in front of them for good. The seed writes a later book's lesson
    row just before that lesson's cards, so a row with no cards is a revision
    lesson and not one still waiting for its words (bar the one lesson a seed
    run is in the middle of).
  */
  return {
    state: "ready",
    number: row.number,
    label,
    titleEn: row.titleEn,
    cardCount: row.cardCount,
  };
}

export async function unlockNextLesson() {
  const profileId = await requireProfileId();

  const next = await getNextLesson();
  if (!next || next.state !== "ready") {
    return { ok: false as const, message: "No lesson is ready yet." };
  }

  const now = new Date();

  /*
    currentLessonSince restamps here, because the three day interval cap
    on the current lesson runs for 14 days from this moment. Forgetting
    it would silently stop the cap applying to the new lesson.
  */
  await db
    .update(settings)
    .set({ currentLesson: next.number, currentLessonSince: now })
    .where(eq(settings.profileId, profileId));

  await db
    .update(lessons)
    .set({ unlockedAt: now })
    .where(and(eq(lessons.number, next.number)));

  revalidatePath("/");
  revalidatePath("/lessons");

  return {
    ok: true as const,
    message:
      next.cardCount === 0
        ? `${next.label} is open. It is a revision lesson with no new words.`
        : `${next.label} is open, ${next.cardCount} cards.`,
  };
}
