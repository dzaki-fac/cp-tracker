"use client";

import { useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Gauge } from "lucide-react";

import {
  ChartTooltipFrame,
  ChartTooltipLabel,
  ChartTooltipValue,
  type ChartTooltipProps,
} from "@/components/charts/chart-tooltip";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  buildWeeklyActivity,
  dayKeyDiff,
  dayKeyFromUnix,
  dayKeyOffset,
  todayDayKey,
  weekStartDayKey,
} from "@/lib/statistics";
import { formatDayKey, formatNumber } from "@/lib/utils";
import type { SolvedProblem } from "@/types/platform";

const ACCENT = "#0071e3";

type RangeId = "8w" | "26w" | "52w" | "all";

const RANGES: Array<{ id: RangeId; label: string; weeks: number | null }> = [
  { id: "8w", label: "8 weeks", weeks: 8 },
  { id: "26w", label: "6 months", weeks: 26 },
  { id: "52w", label: "1 year", weeks: 52 },
  { id: "all", label: "All time", weeks: null },
];

interface DifficultyPoint {
  weekStart: string;
  label: string;
  avg: number | null;
  ratedCount: number;
  isCurrent: boolean;
}

function DifficultyTooltip({ active, payload }: ChartTooltipProps) {
  if (!active || !payload?.length) return null;
  const point = payload[0]?.payload as DifficultyPoint | undefined;
  if (!point || point.avg == null) return null;
  const end = dayKeyOffset(point.weekStart, -6);
  return (
    <ChartTooltipFrame>
      <ChartTooltipLabel>
        {formatDayKey(point.weekStart)} – {formatDayKey(end)}
      </ChartTooltipLabel>
      <ChartTooltipValue>Avg {formatNumber(point.avg)}</ChartTooltipValue>
      <div className="text-steel">
        from {formatNumber(point.ratedCount)} rated problem
        {point.ratedCount === 1 ? "" : "s"}
      </div>
      {point.isCurrent ? (
        <div className="text-steel">Week in progress</div>
      ) : null}
    </ChartTooltipFrame>
  );
}

/**
 * Average Codeforces rating of rated unique problems first solved each week,
 * with time-range filters (`8 weeks`, `6 months`, `1 year`, `All time`).
 * Weeks without rated solves remain gaps (`connectNulls={false}`), never 0.
 */
export function DifficultyProgressChart({
  problems,
}: {
  problems: SolvedProblem[];
}) {
  const [range, setRange] = useState<RangeId>("8w");
  const today = useMemo(() => todayDayKey(), []);
  const currentWeekStart = useMemo(() => weekStartDayKey(today), [today]);

  // Total weeks spanned since the user's earliest rated solve.
  const totalWeeks = useMemo(() => {
    let earliest: number | null = null;
    for (const problem of problems) {
      if (problem.rating == null) continue;
      if (earliest == null || problem.firstSolvedAt < earliest) {
        earliest = problem.firstSolvedAt;
      }
    }
    if (earliest == null) return 8;
    const firstWeek = weekStartDayKey(dayKeyFromUnix(earliest));
    const diffDays = Math.max(0, dayKeyDiff(firstWeek, currentWeekStart));
    return Math.max(1, Math.floor(diffDays / 7) + 1);
  }, [problems, currentWeekStart]);

  // Hide ranges whose window already covers the entire rated solve history.
  const availableRanges = useMemo(
    () => RANGES.filter((r) => r.weeks == null || r.weeks < totalWeeks),
    [totalWeeks],
  );

  const effectiveRange: RangeId = availableRanges.some((r) => r.id === range)
    ? range
    : "all";

  const selectedRange = RANGES.find((r) => r.id === effectiveRange);
  const weekCount = selectedRange?.weeks ?? totalWeeks;

  const data = useMemo<DifficultyPoint[]>(() => {
    const weeks = buildWeeklyActivity(problems, weekCount);
    const includeYear = weekCount > 26;
    return weeks.map((week) => ({
      weekStart: week.weekStart,
      label: new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: includeYear ? undefined : "numeric",
        year: includeYear ? "2-digit" : undefined,
        timeZone: "UTC",
      }).format(new Date(`${week.weekStart}T00:00:00Z`)),
      avg: week.avgDifficulty,
      ratedCount: week.ratedCount,
      isCurrent: week.isCurrent,
    }));
  }, [problems, weekCount]);

  const ratedPoints = data.filter(
    (point): point is DifficultyPoint & { avg: number } => point.avg != null,
  );
  const values = ratedPoints.map((point) => point.avg);
  const hasData = ratedPoints.length > 0;
  const lo = hasData
    ? Math.floor((Math.min(...values) - 100) / 200) * 200
    : 800;
  const hi = hasData
    ? Math.ceil((Math.max(...values) + 100) / 200) * 200
    : 2200;
  const yTicks: number[] = [];
  const step = hi - lo > 1000 ? 400 : 200;
  for (let v = lo; v <= hi; v += step) yTicks.push(v);

  const isDense = data.length > 20;

  return (
    <Card className="flex h-full flex-col gap-5 p-7">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Gauge className="size-4 text-steel" aria-hidden />
            Average difficulty per week
          </CardTitle>
          <CardDescription className="numeric">
            Mean rating of rated problems solved weekly (
            {selectedRange?.weeks != null
              ? selectedRange.label.toLowerCase()
              : `${formatNumber(weekCount)} weeks`}
            )
          </CardDescription>
        </CardHeader>

        {availableRanges.length > 1 ? (
          <div
            role="tablist"
            aria-label="Difficulty time range"
            className="flex w-fit items-center gap-0.5 rounded-pill bg-studio-mist p-1"
          >
            {availableRanges.map((r) => (
              <button
                key={r.id}
                type="button"
                role="tab"
                aria-selected={effectiveRange === r.id}
                onClick={() => setRange(r.id)}
                className={`rounded-pill px-3 py-1.5 text-[12px] leading-4 tracking-[-0.12px] transition-colors duration-200 ${
                  effectiveRange === r.id
                    ? "bg-gallery-white font-medium text-ink shadow-subtle"
                    : "text-slate hover:text-ink"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="flex flex-1 items-center">
        <div className="h-56 w-full">
          {!hasData ? (
            <div className="flex h-full items-center justify-center text-[14px] text-steel">
              No rated problems solved in this window.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={data}
                margin={{ top: 8, right: 8, bottom: 0, left: -8 }}
              >
                <CartesianGrid vertical={false} stroke="#e6e6e8" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "#707070" }}
                  tickLine={false}
                  axisLine={{ stroke: "#d6d6d6" }}
                  interval={isDense ? "preserveStartEnd" : 0}
                  minTickGap={isDense ? 28 : 0}
                  angle={isDense ? 0 : -35}
                  textAnchor={isDense ? "middle" : "end"}
                  height={isDense ? 24 : 30}
                />
                <YAxis
                  domain={[lo, hi]}
                  ticks={yTicks}
                  tick={{ fontSize: 12, fill: "#707070" }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  content={<DifficultyTooltip />}
                  cursor={{ stroke: "#d6d6d6" }}
                />
                {/* connectNulls={false}: weeks without rated solves stay gaps */}
                <Line
                  type="monotone"
                  dataKey="avg"
                  stroke={ACCENT}
                  strokeWidth={2}
                  dot={
                    isDense
                      ? false
                      : {
                          r: 3.5,
                          fill: ACCENT,
                          strokeWidth: 0,
                        }
                  }
                  activeDot={{
                    r: 4.5,
                    fill: ACCENT,
                    strokeWidth: 2,
                    stroke: "#ffffff",
                  }}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <p className="text-[12px] leading-4 text-steel">
        Gaps are weeks without rated solves — unrated problems never pull the
        average down to zero.
      </p>
    </Card>
  );
}
