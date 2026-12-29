import { averageDifficulty, computeStreaks, countSolvedPerDay, dayKeyDiff, dayKeyFromUnix, dayKeyOffset, dayKeyRange, weekStartDayKey } from "./statistics";
import type { DailyActivity, SolvedProblem } from "@/types/platform";

export const modes = ["week", "month", "year", "custom"] as const;
export type Mode = typeof modes[number];
export type Period = { mode: Mode; start: string; end: string };

export function validDate(date: string, today: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= "1970-01-01" && date <= today &&
    Number.isFinite(Date.parse(date)) && new Date(date).toISOString().startsWith(date);
}

function shiftMonth(date: string, months: number) {
  const d = new Date(date);
  d.setUTCMonth(d.getUTCMonth() + months, 1);
  return d.toISOString().slice(0, 10);
}

export function periodFor(mode: Mode, date: string, today: string, until = date): Period {
  if (mode === "custom") return { mode, start: date, end: until };
  const start = mode === "week" ? weekStartDayKey(date)
    : mode === "month" ? date.slice(0, 7) + "-01" : date.slice(0, 4) + "-01-01";
  const next = mode === "week" ? dayKeyOffset(start, -7) : shiftMonth(start, mode === "month" ? 1 : 12);
  return { mode, start, end: next > today ? today : dayKeyOffset(next, 1) };
}

export function movePeriod(p: Period, direction: 1 | -1, today: string): Period {
  const { mode, start, end } = p;
  if (mode === "custom") {
    const size = dayKeyDiff(start, end) + 1;
    const nextEnd = dayKeyOffset(end, -direction * size);
    const last = nextEnd > today ? today : nextEnd;
    return periodFor(mode, dayKeyOffset(last, size - 1), today, last);
  }
  return periodFor(mode, direction === 1 ? dayKeyOffset(end, -1) : dayKeyOffset(start, 1), today);
}

export function comparison(p: Period, today: string) {
  const prev = movePeriod(p, -1, today);
  if (p.mode === "custom" || p.end !== today) return prev;
  const tomorrow = dayKeyOffset(today, -1);
  if (periodFor(p.mode, tomorrow, tomorrow).start !== p.start) return prev;
  if (p.mode === "year") {
    const end = prev.start.slice(0, 4) + today.slice(4);
    prev.end = validDate(end, today) ? end : end.slice(0, 8) + "28";
  } else {
    const end = dayKeyOffset(prev.start, -dayKeyDiff(p.start, today));
    if (end < prev.end) prev.end = end;
  }
  return prev;
}

export function summarize(problems: SolvedProblem[], { start, end }: Period) {
  const solved = problems.filter(problem => {
    const date = dayKeyFromUnix(problem.firstSolvedAt);
    return date >= start && date <= end;
  });
  const counts = countSolvedPerDay(solved);
  const days = dayKeyRange(start, end).map(date => ({ date, count: counts.get(date) ?? 0 }));
  return { days, solved, total: solved.length, active: counts.size,
    streak: computeStreaks(days).longest, difficulty: averageDifficulty(solved) };
}

export function performance(days: DailyActivity[]) {
  const unit = days.length <= 14 ? "day" : days.length <= 100 ? "week" : days.length <= 730 ? "month" : "year";
  const points = new Map<string, { start: string; end: string; count: number }>();
  for (const { date, count } of days) {
    const key = unit === "week" ? weekStartDayKey(date) : date.slice(0, unit === "year" ? 4 : unit === "month" ? 7 : 10);
    const point = points.get(key) ?? { start: date, end: date, count: 0 };
    point.end = date;
    point.count += count;
    points.set(key, point);
  }
  return { unit, points: [...points.values()] };
}
