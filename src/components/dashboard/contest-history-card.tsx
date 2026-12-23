"use client";

import { useMemo, useState } from "react";
import { ListChecks, Search, Trophy } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getRankColor } from "@/lib/cf-rank";
import { DISPLAY_TIMEZONE } from "@/lib/config";
import { formatNumber } from "@/lib/utils";
import type { RatingHistoryPoint } from "@/types/platform";

const INITIAL_ROWS = 10;
const ROWS_STEP = 10;

const DELTA_UP = "#00a900";
const DELTA_DOWN = "#d0342c";

const DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: DISPLAY_TIMEZONE,
});

function formatDate(unixSeconds: number): string {
  return DATE_FORMAT.format(new Date(unixSeconds * 1000));
}

function contestUrl(contestId: number | null): string | null {
  if (contestId == null) return null;
  return contestId >= 100000
    ? `https://codeforces.com/gym/${contestId}`
    : `https://codeforces.com/contest/${contestId}`;
}

interface ContestHistoryCardProps {
  /** Rated contests sorted oldest-first (same series as RatingTrendCard). */
  history: RatingHistoryPoint[];
}

/**
 * Contest History — searchable table of rated contests (newest first) showing
 * contest link, rank, live problems solved, rating change, and resulting
 * rating, paired with compact lifetime contest highlights.
 */
export function ContestHistoryCard({ history }: ContestHistoryCardProps) {
  const [query, setQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(INITIAL_ROWS);

  // Preserve chronological contest index (#1 .. #N) before reversing to newest first.
  const numberedNewestFirst = useMemo(
    () =>
      history
        .map((point, index) => ({ ...point, contestNumber: index + 1 }))
        .reverse(),
    [history],
  );

  const summary = useMemo(() => {
    if (history.length === 0) return null;
    const ranks = history
      .map((item) => item.rank)
      .filter((rank): rank is number => rank != null);
    const bestRank = ranks.length > 0 ? Math.min(...ranks) : null;
    const bestGain = Math.max(...history.map((item) => item.delta));
    const worstDrop = Math.min(...history.map((item) => item.delta));
    return { bestRank, bestGain, worstDrop };
  }, [history]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return numberedNewestFirst;
    return numberedNewestFirst.filter((item) =>
      item.contestName.toLowerCase().includes(q),
    );
  }, [numberedNewestFirst, query]);

  const rows = filtered.slice(0, visibleCount);
  const hasMore = filtered.length > rows.length;

  return (
    <Card className="flex flex-col gap-5 p-7">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="size-4 text-steel" aria-hidden />
            Contest history
          </CardTitle>
          <CardDescription className="numeric">
            {formatNumber(history.length)} rated contest
            {history.length === 1 ? "" : "s"} · newest first
          </CardDescription>
        </CardHeader>

        {summary ? (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[12px] leading-4 text-slate">
            {summary.bestRank != null ? (
              <span className="numeric">
                <span className="text-steel">Best rank </span>
                <span className="font-semibold text-ink">
                  #{formatNumber(summary.bestRank)}
                </span>
              </span>
            ) : null}
            {summary.bestGain > 0 ? (
              <span className="numeric">
                <span className="text-steel">Best gain </span>
                <span className="font-semibold" style={{ color: DELTA_UP }}>
                  +{formatNumber(summary.bestGain)}
                </span>
              </span>
            ) : null}
            {summary.worstDrop < 0 ? (
              <span className="numeric">
                <span className="text-steel">Worst drop </span>
                <span className="font-semibold" style={{ color: DELTA_DOWN }}>
                  −{formatNumber(Math.abs(summary.worstDrop))}
                </span>
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      {history.length === 0 ? (
        <div className="flex h-32 items-center justify-center text-[14px] text-steel">
          No rated contests yet.
        </div>
      ) : (
        <>
          <div className="relative sm:w-72">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-3.5 -translate-y-1/2 text-steel"
              aria-hidden
            />
            <Input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setVisibleCount(INITIAL_ROWS);
              }}
              placeholder="Search by contest name"
              className="pl-9"
              aria-label="Search contests by name"
            />
          </div>

          {rows.length === 0 ? (
            <div className="flex h-28 items-center justify-center text-[14px] text-steel">
              No contests match your search.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-14">#</TableHead>
                  <TableHead className="min-w-60">Contest</TableHead>
                  <TableHead className="text-right">Rank</TableHead>
                  <TableHead className="text-right">Solved</TableHead>
                  <TableHead className="text-right">Change</TableHead>
                  <TableHead className="text-right">New rating</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((contest) => {
                  const href = contestUrl(contest.contestId);
                  const up = contest.delta > 0;
                  const down = contest.delta < 0;
                  return (
                    <TableRow
                      key={`${contest.contestId ?? contest.at}-${contest.contestNumber}`}
                    >
                      <TableCell className="numeric text-steel">
                        {formatNumber(contest.contestNumber)}
                      </TableCell>
                      <TableCell className="max-w-80">
                        {href ? (
                          <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open ${contest.contestName} on Codeforces`}
                            className="block max-w-full truncate text-apple-blue hover:underline underline-offset-2"
                          >
                            {contest.contestName}
                          </a>
                        ) : (
                          <span className="block truncate">
                            {contest.contestName}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="numeric text-right text-ink">
                        {contest.rank != null
                          ? `#${formatNumber(contest.rank)}`
                          : "—"}
                      </TableCell>
                      <TableCell className="numeric text-right text-slate">
                        {formatNumber(contest.solvedInContest)}
                      </TableCell>
                      <TableCell className="numeric text-right font-medium">
                        <span
                          style={
                            up
                              ? { color: DELTA_UP }
                              : down
                                ? { color: DELTA_DOWN }
                                : undefined
                          }
                          className={!up && !down ? "text-steel" : undefined}
                        >
                          {up
                            ? `+${formatNumber(contest.delta)}`
                            : down
                              ? `−${formatNumber(Math.abs(contest.delta))}`
                              : "0"}
                        </span>
                      </TableCell>
                      <TableCell className="numeric text-right font-medium">
                        <span style={{ color: getRankColor(contest.rating) }}>
                          {formatNumber(contest.rating)}
                        </span>
                      </TableCell>
                      <TableCell className="numeric w-32 text-slate">
                        {formatDate(contest.at)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}

          {filtered.length > 0 ? (
            <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
              <p className="numeric text-[12px] leading-4 text-slate">
                Showing {formatNumber(rows.length)} of{" "}
                {formatNumber(filtered.length)}
                {filtered.length !== history.length
                  ? ` (of ${formatNumber(history.length)} total)`
                  : ""}
              </p>
              {hasMore ? (
                <Button
                  variant="outline"
                  onClick={() => setVisibleCount((count) => count + ROWS_STEP)}
                >
                  <ListChecks className="size-3.5" aria-hidden />
                  Show{" "}
                  {formatNumber(Math.min(ROWS_STEP, filtered.length - rows.length))}{" "}
                  more
                </Button>
              ) : null}
            </div>
          ) : null}
        </>
      )}
    </Card>
  );
}
