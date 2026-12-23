/**
 * Dashboard data service (server-side).
 *
 * Combines the Codeforces transport (`lib/codeforces/api.ts`) with parsing and
 * statistics aggregation, and adds a time-based cache on top of the snapshot
 * cache so repeated renders never hammer the upstream API.
 */

import { connection } from "next/server";

import {
  CACHE_TTL_SECONDS,
  DEFAULT_CODEFORCES_HANDLE,
} from "@/lib/config";
import { fetchPlatformSnapshot } from "@/lib/codeforces/api";
import type {
  CodeforcesRatingChange,
  CodeforcesSubmission,
  CodeforcesUserInfo,
} from "@/lib/codeforces/types";
import {
  buildAttemptedProblemKeys,
  buildIdentity,
  buildRatingHistory,
  buildSolvedProblems,
  ACCEPTED_VERDICT,
} from "@/lib/codeforces/parser";
import {
  averageDifficulty,
  buildCumulativeSeries,
  buildDailyActivity,
  buildRatingDistribution,
  buildWeeklyActivity,
  computeStreaks,
  countSolvedInRange,
  dayKeyDiff,
  dayKeyFromUnix,
  dayKeyOffset,
  todayDayKey,
  weekStartDayKey,
} from "@/lib/statistics";
import type { DashboardData } from "@/types/platform";

/** How long a freshly-fetched dashboard payload is served without refetching. */
const TTL_MS = Math.max(60, CACHE_TTL_SECONDS) * 1000;

/** Weekly buckets rendered by the Weekly Performance chart. */
const WEEKLY_WINDOW = 8;

interface CachedPayload {
  data: DashboardData;
  fetchedAt: number;
  stale: boolean;
  expiresAt: number;
}

/** Maximum number of distinct handles retained in the in-memory TTL cache. */
const MAX_CACHED_HANDLES = 50;

const cachedByHandle = new Map<string, CachedPayload>();

function normalizeHandleKey(handle: string): string {
  return handle.trim().toLowerCase();
}

/** Aggregate raw API parts into the normalized dashboard payload. */
function aggregate(parts: {
  user: CodeforcesUserInfo;
  ratingHistory: CodeforcesRatingChange[];
  submissions: CodeforcesSubmission[];
}): DashboardData {
  const { user, ratingHistory, submissions } = parts;
  const handle = user.handle;

  const solved = buildSolvedProblems(submissions);
  const attempted = buildAttemptedProblemKeys(submissions);
  const acceptedSubmissions = submissions.filter(
    (s) => s.verdict === ACCEPTED_VERDICT,
  ).length;

  const nowMs = Date.now();
  const today = todayDayKey(nowMs);

  // --- Recent activity windows (display timezone, inclusive bounds) ---------
  const weekStart = weekStartDayKey(today);
  const elapsedDaysThisWeek = Math.min(7, dayKeyDiff(weekStart, today) + 1);

  // Last week's equivalent elapsed span: last Monday .. last Mon + elapsed-1.
  const lastWeekStart = dayKeyOffset(weekStart, 7);
  const lastWeekElapsedEnd = dayKeyOffset(
    lastWeekStart,
    -(elapsedDaysThisWeek - 1),
  );

  const last30Start = dayKeyOffset(today, 29);
  const prev30Start = dayKeyOffset(today, 59);
  const prev30End = dayKeyOffset(today, 30);

  const inLast30 = solved.filter(
    (p) => dayKeyFromUnix(p.firstSolvedAt) >= last30Start,
  );
  const inPrev30 = solved.filter((p) => {
    const key = dayKeyFromUnix(p.firstSolvedAt);
    return key >= prev30Start && key <= prev30End;
  });

  const activity365 = buildDailyActivity(solved, 365, nowMs);

  // --- All-time activity metrics -------------------------------------------
  let activeDays = 0;
  let currentStreakDays = 0;
  let longestStreakDays = 0;
  if (solved.length > 0) {
    const firstKey = dayKeyFromUnix(
      Math.min(...solved.map((problem) => problem.firstSolvedAt)),
    );
    const span = Math.max(1, dayKeyDiff(firstKey, today) + 1);
    const allDays = buildDailyActivity(solved, span, nowMs).days;
    activeDays = allDays.reduce(
      (count, day) => (day.count > 0 ? count + 1 : count),
      0,
    );
    const streaks = computeStreaks(allDays);
    currentStreakDays = streaks.current;
    longestStreakDays = streaks.longest;
  }
  const avgPerActiveDay =
    activeDays > 0
      ? Math.round((solved.length / activeDays) * 10) / 10
      : null;

  const distribution = buildRatingDistribution(solved);

  // Active days within the elapsed span of the current week.
  const weekDays = activity365.days.slice(-elapsedDaysThisWeek);
  const activeDaysThisWeek = weekDays.reduce(
    (count, day) => (day.count > 0 ? count + 1 : count),
    0,
  );

  return {
    platform: "codeforces",
    handle,
    profile: buildIdentity(user, `https://codeforces.com/profile/${handle}`),
    fetchedAt: nowMs,
    stale: false,

    submissionsTotal: submissions.length,
    acceptedSubmissions,
    acceptanceRate:
      submissions.length > 0
        ? Math.round((acceptedSubmissions / submissions.length) * 1000) / 10
        : null,
    uniqueSolved: solved.length,
    uniqueAttempted: attempted.size,

    solvedThisWeek: countSolvedInRange(solved, weekStart, today),
    lastWeekSameElapsed: countSolvedInRange(
      solved,
      lastWeekStart,
      lastWeekElapsedEnd,
    ),
    solvedLast30Days: inLast30.length,
    solvedPrev30Days: inPrev30.length,
    activeDaysThisWeek,
    elapsedDaysThisWeek,
    avgDifficultyLast30Days: averageDifficulty(inLast30),
    avgDifficultyPrev30Days: averageDifficulty(inPrev30),

    weeklyActivity: buildWeeklyActivity(solved, WEEKLY_WINDOW, nowMs),

    ratingDistribution: distribution.buckets,
    unratedSolved: distribution.unrated,

    activity: activity365.days,
    activityTotal: activity365.total,

    cumulative: buildCumulativeSeries(solved, nowMs),

    ratingHistory: buildRatingHistory(ratingHistory, submissions),
    solvedProblems: solved,

    activeDays,
    avgPerActiveDay,
    currentStreakDays,
    longestStreakDays,
  };
}

export interface DashboardResult {
  data: DashboardData;
  /** Age of the payload in milliseconds (relative to server time). */
  ageMs: number;
}

/**
 * Get the dashboard payload, serving from cache while it is fresh.
 *
 * The underlying snapshot cache keeps the site usable during upstream outages:
 * failed refetches degrade gracefully to the last good payload with
 * `stale: true`, which the UI surfaces as a freshness notice.
 */
export async function getDashboardData(
  handle: string = DEFAULT_CODEFORCES_HANDLE,
): Promise<DashboardResult> {
  // Timestamps make this per-request data: always resolve at request time,
  // never during the build-time prerender.
  await connection();
  const now = Date.now();

  const normalizedHandle = handle.trim();
  const cacheKey = normalizeHandleKey(normalizedHandle);
  const entry = cachedByHandle.get(cacheKey);

  if (entry && now < entry.expiresAt) {
    return { data: entry.data, ageMs: now - entry.fetchedAt };
  }

  const result = await fetchPlatformSnapshot(normalizedHandle, aggregate);
  const payload: CachedPayload = {
    data: result.data,
    fetchedAt: result.fetchedAt,
    stale: result.stale,
    expiresAt: now + TTL_MS,
  };

  if (cachedByHandle.size >= MAX_CACHED_HANDLES && !cachedByHandle.has(cacheKey)) {
    const oldestKey = cachedByHandle.keys().next().value;
    if (oldestKey !== undefined) {
      cachedByHandle.delete(oldestKey);
    }
  }
  cachedByHandle.set(cacheKey, payload);

  return { data: payload.data, ageMs: now - payload.fetchedAt };
}

/** Force the next `getDashboardData` call to hit the upstream API. */
export function invalidateDashboardCache(handle?: string): void {
  if (handle) {
    cachedByHandle.delete(normalizeHandleKey(handle));
    return;
  }
  cachedByHandle.clear();
}
