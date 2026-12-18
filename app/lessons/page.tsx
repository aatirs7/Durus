import Link from "next/link";
import { Arabic } from "@/components/arabic";
import { Eyebrow, PageTitle, Screen } from "@/components/ui";
import { BOOKS, bookOf, bookTitle } from "@/lib/books";
import { listLessons, type LessonRow } from "@/lib/lessons";
import { getSettings } from "@/lib/queue";

export const dynamic = "force-dynamic";

export default async function LessonsPage() {
  const config = await getSettings();
  const rows = await listLessons();

  /*
    One group for each book that has lessons in the database. While that is
    only Book 1 the page is what it always was: "Book one" over the title and
    a single list. Once a second book has rows, each list gets its own book
    heading and the one over the title goes, because it would be naming one
    book above two.
  */
  const groups = BOOKS.map((b) => ({
    book: b.book,
    lessons: rows.filter((l) => bookOf(l.number)?.book === b.book),
  })).filter((g) => g.lessons.length > 0);
  const single = groups.length <= 1;

  return (
    <Screen className="gap-12 py-10">
      {/*
        The header needs real air under it. The first row of the list is
        an Arabic title with harakat above the line, so a normal gap
        reads as the two colliding.
      */}
      <div className="flex flex-col gap-3 pb-2">
        {single ? <Eyebrow>{bookTitle(groups[0]?.book ?? 1)}</Eyebrow> : null}
        <PageTitle>Lessons</PageTitle>
      </div>

      {groups.map((group) => (
        <div key={group.book} className="flex flex-col gap-6">
          {single ? null : <Eyebrow>{bookTitle(group.book)}</Eyebrow>}
          <LessonList lessons={group.lessons} currentLesson={config.currentLesson} />
        </div>
      ))}

      <Link href="/today" className="text-lapis text-[16px] underline-offset-4">
        Back to today
      </Link>
    </Screen>
  );
}

function LessonList({
  lessons,
  currentLesson,
}: {
  lessons: LessonRow[];
  currentLesson: number;
}) {
  return (
    <>
      {/*
        One column on a phone. Two on desktop, filled column first so
        the numbers still read downwards, half the lessons in each:
        twelve rows for Book 1's twenty three. Not three columns, and never
        a table. The row count only means anything to the desktop grid; on
        a phone the list is a flex column and ignores it.
      */}
      <ul
        className="flex flex-col lg:grid lg:grid-flow-col lg:grid-cols-2 lg:gap-x-10"
        style={{
          gridTemplateRows: `repeat(${Math.ceil(lessons.length / 2)}, auto)`,
        }}
      >
        {lessons.map((lesson) => {
          // Lessons beyond the current one are not tappable. Never show
          // material from a lesson that has not been taught yet.
          const locked = lesson.number > currentLesson;
          const body = (
            <div
              className={`border-rule flex flex-col items-center gap-1.5 border-b py-6 ${
                locked ? "opacity-40" : ""
              }`}
            >
              <span className="tabular text-ink-soft text-[13px]">
                {bookOf(lesson.number)?.lesson ?? lesson.number}
              </span>
              <Arabic as="p" className="text-ink text-[28px] leading-[1.8]">
                {lesson.titleAr}
              </Arabic>
              <span className="text-ink-soft text-[15px]">{lesson.titleEn}</span>
              <span className="tabular text-ink-faint text-[13px]">
                {/* A lesson with no cards is a revision lesson. */}
                {lesson.cardCount === 0
                  ? "no new words"
                  : `${lesson.cardCount} cards`}
              </span>
            </div>
          );

          return (
            <li key={lesson.number}>
              {locked ? (
                body
              ) : (
                <Link href={`/lessons/${lesson.number}`}>{body}</Link>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
