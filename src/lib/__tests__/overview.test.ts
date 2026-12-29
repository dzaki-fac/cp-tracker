import { expect, it } from "vitest";
import { comparison, movePeriod, performance, periodFor, summarize, validDate } from "../overview";

const today = "2026-03-12";

it("compares incomplete months through the same day", () => {
  const p = periodFor("month", today, today);
  expect(comparison(p, today).end).toBe("2026-02-12");
  expect(movePeriod(p, -1, today).end).toBe("2026-02-28");
});

it("compares completed months in full, including leap days", () => {
  const p = periodFor("month", "2024-02-29", today);
  expect(p.end).toBe("2024-02-29");
  expect(comparison(p, today).end).toBe("2024-01-31");
  expect(validDate("2025-02-29", today)).toBe(false);
});

it("navigates across years and starts weeks on Monday", () => {
  const p = periodFor("week", "2026-01-01", today);
  expect(p.start).toBe("2025-12-29");
  expect(p.end).toBe("2026-01-04");
  expect(movePeriod(p, 1, today).start).toBe("2026-01-05");
  expect(comparison(periodFor("year", today, today), today).end).toBe("2025-03-12");
});

it("preserves inclusive custom length and clips week buckets to the selection", () => {
  const p = periodFor("custom", "2025-12-01", today, "2025-12-15");
  expect(comparison(p, today)).toMatchObject({ start: "2025-11-16", end: "2025-11-30" });
  const { days } = summarize([], p);
  expect(days).toHaveLength(15);
  expect(performance(days).points.at(-1)?.end).toBe(p.end);
});

it("counts historical first solves in Jakarta and excludes unrated solves from difficulty", () => {
  const solved = ["2020-01-31T17:00Z", "2020-02-02T01:00Z", "2020-02-29T17:00Z"].map((date, i) => ({
    key: date, index: "A", name: date, rating: i === 1 ? null : 1400,
    firstSolvedAt: Date.parse(date) / 1000, tags: [], contestId: 1, url: null,
  }));
  expect(summarize(solved, periodFor("month", "2020-02-01", today))).toMatchObject({
    total: 2, active: 2, streak: 2, difficulty: 1400,
  });
});
