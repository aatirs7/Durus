/*
  The Madinah books, as ranges of lesson numbers.

  lessons.number is unique across the whole table, so a second book cannot
  start again at 1. Book 2 lesson k is stored as number 23 + k, and everything
  that gates on settings.currentLesson keeps working because a later book is
  simply a higher number.

  This file says which number belongs to which book and how to name it. It does
  NOT say which lessons exist: that is the database's to answer
  (getLastBookLesson in lib/lessons.ts), because the code ships before the
  content is inserted.

  Pure, with no database import, so a client component can use it.
*/

export type BookRange = { book: number; first: number; count: number };

export const BOOKS: readonly BookRange[] = [
  { book: 1, first: 1, count: 23 },
  { book: 2, first: 24, count: 31 },
];

export type BookPlace = {
  book: number;
  /* The lesson's number inside its own book, from 1. */
  lesson: number;
  first: number;
  count: number;
};

/* Which book a lesson number sits in, or null when it is in none of them
   (the numbers trainer and the Quranic words live at 101 and up). */
export function bookOf(number: number): BookPlace | null {
  if (!Number.isInteger(number)) return null;
  for (const b of BOOKS) {
    if (number >= b.first && number < b.first + b.count) {
      return { book: b.book, lesson: number - b.first + 1, first: b.first, count: b.count };
    }
  }
  return null;
}

export function firstOfBook(book: number): number {
  const found = BOOKS.find((b) => b.book === book);
  if (!found) throw new Error(`there is no book ${book}`);
  return found.first;
}

export function lastOfBook(book: number): number {
  const found = BOOKS.find((b) => b.book === book);
  if (!found) throw new Error(`there is no book ${book}`);
  return found.first + found.count - 1;
}

/* The stored number of lesson `lesson` of book `book`. */
export function lessonNumber(book: number, lesson: number): number {
  const found = BOOKS.find((b) => b.book === book);
  if (!found) throw new Error(`there is no book ${book}`);
  if (!Number.isInteger(lesson) || lesson < 1 || lesson > found.count) {
    throw new Error(`book ${book} has no lesson ${lesson}`);
  }
  return found.first + lesson - 1;
}

/*
  How many books have lessons, given the highest book lesson number in the
  database. 23 is one book, 24 and up is two.
*/
export function booksAvailable(lastLesson: number): number {
  return bookOf(lastLesson)?.book ?? 1;
}

/*
  What a lesson is called on screen.

  While only one book has lessons the book is not named, so the site reads
  exactly as it did before there was a second one.
*/
export function lessonLabel(number: number, available: number): string {
  const place = bookOf(number);
  if (!place) return `Lesson ${number}`;
  return available > 1
    ? `Book ${place.book}, Lesson ${place.lesson}`
    : `Lesson ${place.lesson}`;
}

const BOOK_WORDS = ["one", "two", "three", "four"];

/* "Book one", the way the lessons page heads a book. */
export function bookTitle(book: number): string {
  return `Book ${BOOK_WORDS[book - 1] ?? book}`;
}
