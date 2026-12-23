"use client";

import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { LineChart as LineChartIcon } from "lucide-react";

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
import { dayKeyOffset, todayDayKey } from "@/lib/statistics";
import { formatAxisTick, formatNumber, xAxisTicks } from "@/lib/utils";
import type { RatingHistoryPoint } from "@/types/platform";

const ACCENT = "#0071e3";
const DELTA_UP = "#00a900";
const DELTA_DOWN = "#d0342c";

type RangeId = "30d" | "90d" | "1y" | "all";

const RANGES: Array<{ id: RangeId; label: string; days: number | null }> = [
  { id: "30d", label: "30 days", days: 30 },
  { id: "90d", label: "90 days", days: 90 },
  { id: "1y", label: "1 year", days: 365 },
  { id: "all", label: "All time", days: null },
];

interface TrendPoint {
  at: number;
  oldRating: number;
  rating: number;
  delta: number;
  contestName: string;
}

function RatingTooltip({ active, payload }: ChartTooltipProps) {
  if (!active || !payload?.length) return null;
  const point = payload[0]?.payload as TrendPoint | undefined;
  if (!point) return null;
  const up = point.delta >= 0;
  return (
    <ChartTooltipFrame>
      <ChartTooltipLabel>
        {new Intl.DateTimeFormat("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          timeZone: "UTC",
        }).format(new Date(point.at))}
      </ChartTooltipLabel>
      <ChartTooltipValue>
        {formatNumber(point.rating)}
        <span
          style={{ color: up ? DELTA_UP : DELTA_DOWN, marginLeft: 6 }}
          className="numeric"
        >
          {up ? "+" : "−"}
          {formatNumber(Math.abs(point.delta))}
        </span>
      </ChartTooltipValue>
      <div className="max-w-[220px] truncate text-steel">
        {point.contestName}
      </div>
    </ChartTooltipFrame>
  );
}

/**
 * Rating progression chart with time-range filters (`30d`, `90d`, `1y`,
 * `All time`), mirroring `CumulativeProgressChart`. Ranges whose window
 * already covers the user's entire contest history are hidden automatically.
 */
export function RatingTrendCard({ history }: { history: RatingHistoryPoint[] }) {
  const [range, setRange] = useState<RangeId>("all");
  const today = useMemo(() => todayDayKey(), []);

  const allPoints = useMemo<TrendPoint[]>(
    () =>
      history.map((point) => ({
        at: point.at * 1000,
        oldRating: point.oldRating,
        rating: point.rating,
        delta: point.delta,
        contestName: point.contestName,
      })),
    [history],
  );

  // Hide ranges whose cutoff is at/before the first contest (redundant with All time).
  const availableRanges = useMemo(() => {
    const firstAt = allPoints[0]?.at;
    if (firstAt == null) return RANGES;
    return RANGES.filter((r) => {
      if (r.days == null) return true;
      const cutoffMs = Date.parse(`${dayKeyOffset(today, r.days - 1)}T00:00:00Z`);
      return cutoffMs > firstAt;
    });
  }, [allPoints, today]);

  const effectiveRange: RangeId = availableRanges.some((r) => r.id === range)
    ? range
    : "all";

  const spanDays = RANGES.find((r) => r.id === effectiveRange)?.days ?? null;

  const data = useMemo<TrendPoint[]>(() => {
    if (allPoints.length === 0 || effectiveRange === "all" || spanDays == null) {
      return allPoints;
    }
    const cutoffMs = Date.parse(`${dayKeyOffset(today, spanDays - 1)}T00:00:00Z`);
    return allPoints.filter((point) => point.at >= cutoffMs);
  }, [allPoints, effectiveRange, spanDays, today]);

  const rangeDelta = useMemo(() => {
    if (data.length === 0) return null;
    return data[data.length - 1].rating - data[0].oldRating;
  }, [data]);

  const { yDomain, yTicks, xTicks } = useMemo(() => {
    if (data.length < 2) {
      return {
        yDomain: [0, 100] as [number, number],
        yTicks: [] as number[],
        xTicks: [] as number[],
      };
    }
    const ratings = data.map((point) => point.rating);
    const min = Math.min(...ratings);
    const max = Math.max(...ratings);
    // Round the domain outwards to clean 100s (200-step when the span is wide).
    const lo = Math.floor((min - 60) / 100) * 100;
    const hi = Math.ceil((max + 60) / 100) * 100;
    const step = hi - lo > 800 ? 200 : 100;
    const yTicks: number[] = [];
    for (let value = lo; value <= hi; value += step) yTicks.push(value);
    const xTicks = xAxisTicks(data[0].at, data[data.length - 1].at);
    return { yDomain: [lo, hi] as [number, number], yTicks, xTicks };
  }, [data]);

  const firstTick = xTicks[0] ?? 0;

  return (
    <Card className="flex h-full flex-col gap-5 p-7">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <LineChartIcon className="size-4 text-steel" aria-hidden />
            Rating progression
          </CardTitle>
          <CardDescription className="numeric">
            {data.length === 0 ? (
              spanDays != null
                ? `No rated contests in the last ${spanDays} days`
                : "Rated contests over time"
            ) : (
              <>
                {rangeDelta != null && rangeDelta !== 0 ? (
                  <span
                    className="font-medium"
                    style={{ color: rangeDelta > 0 ? DELTA_UP : DELTA_DOWN }}
                  >
                    {rangeDelta > 0 ? "+" : "−"}
                    {formatNumber(Math.abs(rangeDelta))}
                  </span>
                ) : (
                  <span>±0</span>
                )}{" "}
                across {formatNumber(data.length)} contest
                {data.length === 1 ? "" : "s"}
              </>
            )}
          </CardDescription>
        </CardHeader>

        {availableRanges.length > 1 ? (
          <div
            role="tablist"
            aria-label="Rating time range"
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

      {/* Vertically center the fixed-height chart when paired beside a taller card. */}
      <div className="flex flex-1 items-center">
        <div className="h-72 w-full">
          {data.length < 2 ? (
            <div className="flex h-full items-center justify-center px-4 text-center text-[14px] text-steel">
              {allPoints.length === 0
                ? "No rated contests yet."
                : data.length === 0
                  ? `No rated contests in the last ${spanDays} days.`
                  : `Only 1 rated contest in this range (${formatNumber(data[0].rating)}).`}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={data}
                margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
              >
                <defs>
                  <linearGradient id="ratingFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={ACCENT} stopOpacity={0.14} />
                    <stop offset="100%" stopColor={ACCENT} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#e6e6e8" />
                <XAxis
                  dataKey="at"
                  type="number"
                  scale="time"
                  domain={["dataMin", "dataMax"]}
                  ticks={xTicks}
                  tickFormatter={(value: number) =>
                    formatAxisTick(value, firstTick)
                  }
                  tick={{ fontSize: 12, fill: "#707070" }}
                  tickLine={false}
                  axisLine={{ stroke: "#d6d6d6" }}
                />
                <YAxis
                  domain={yDomain}
                  ticks={yTicks}
                  tick={{ fontSize: 12, fill: "#707070" }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  content={<RatingTooltip />}
                  cursor={{ stroke: "#d6d6d6" }}
                />
                <Area
                  type="linear"
                  dataKey="rating"
                  stroke={ACCENT}
                  strokeWidth={2}
                  fill="url(#ratingFill)"
                  dot={{ r: 3.5, fill: ACCENT, strokeWidth: 0 }}
                  activeDot={{
                    r: 4.5,
                    fill: ACCENT,
                    strokeWidth: 2,
                    stroke: "#ffffff",
                  }}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </Card>
  );
}
