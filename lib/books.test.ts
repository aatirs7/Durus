import { describe, expect, it } from "vitest";
import {
  BOOKS,
  bookOf,
  bookTitle,
  booksAvailable,
  firstOfBook,
  lastOfBook,
  lessonLabel,
  lessonNumber,
} from "./books";

describe("books", () => {
  it("lays the books end to end with no gap and no overlap", () => {
    let next = 1;
    for (const b of BOOKS) {
      expect(b.first).toBe(next);
      next = b.first + b.count;
    }
    /* The numbers trainer starts at 101, so the books must stay under it. */
    expect(next - 1).toBeLessThan(101);
  });

  it("finds the book and the lesson inside it", () => {
    expect(bookOf(1)).toEqual({ book: 1, lesson: 1, first: 1, count: 23 });
    expect(bookOf(23)).toEqual({ book: 1, lesson: 23, first: 1, count: 23 });
    expect(bookOf(24)).toEqual({ book: 2, lesson: 1, first: 24, count: 31 });
    expect(bookOf(54)).toEqual({ book: 2, lesson: 31, first: 24, count: 31 });
  });

  it("answers null for a number in no book", () => {
    expect(bookOf(0)).toBeNull();
    expect(bookOf(55)).toBeNull();
    expect(bookOf(101)).toBeNull();
    expect(bookOf(2.5)).toBeNull();
  });

  it("turns a book and a lesson back into the stored number", () => {
    expect(lessonNumber(1, 5)).toBe(5);
    expect(lessonNumber(2, 1)).toBe(24);
    expect(lessonNumber(2, 31)).toBe(54);
    for (let n = 1; n <= 54; n += 1) {
      const place = bookOf(n)!;
      expect(lessonNumber(place.book, place.lesson)).toBe(n);
    }
    expect(() => lessonNumber(2, 32)).toThrow();
    expect(() => lessonNumber(1, 0)).toThrow();
    expect(() => lessonNumber(3, 1)).toThrow();
  });

  it("knows where each book starts and ends", () => {
    expect(firstOfBook(1)).toBe(1);
    expect(firstOfBook(2)).toBe(24);
    expect(lastOfBook(1)).toBe(23);
    expect(lastOfBook(2)).toBe(54);
    expect(() => firstOfBook(9)).toThrow();
  });

  it("counts the books that have lessons from the highest number", () => {
    expect(booksAvailable(23)).toBe(1);
    expect(booksAvailable(24)).toBe(2);
    expect(booksAvailable(54)).toBe(2);
    expect(booksAvailable(4)).toBe(1);
    expect(booksAvailable(0)).toBe(1);
  });

  it("does not name the book while there is only one", () => {
    expect(lessonLabel(5, 1)).toBe("Lesson 5");
    expect(lessonLabel(23, 1)).toBe("Lesson 23");
  });

  it("names the book once there are two", () => {
    expect(lessonLabel(5, 2)).toBe("Book 1, Lesson 5");
    expect(lessonLabel(28, 2)).toBe("Book 2, Lesson 5");
    expect(lessonLabel(24, 2)).toBe("Book 2, Lesson 1");
  });

  it("falls back to the plain number outside the books", () => {
    expect(lessonLabel(101, 2)).toBe("Lesson 101");
  });

  it("heads a book in words", () => {
    expect(bookTitle(1)).toBe("Book one");
    expect(bookTitle(2)).toBe("Book two");
  });
});
