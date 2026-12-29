"use client";

import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CalendarRange } from "lucide-react";

import {
  ChartTooltipFrame,
  ChartTooltipLabel,
  ChartTooltipValue,
  type ChartTooltipProps,
} from "@/components/charts/chart-tooltip";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { performance } from "@/lib/overview";
import { formatDayKey, formatNumber } from "@/lib/utils";
import type { DailyActivity } from "@/types/platform";

const ACCENT = "#0071e3"; // current week
const MUTED = "#c9d6ea"; // completed weeks

interface WeekPoint {
  weekStart: string;
  end: string;
  label: string;
  count: number;
  inProgress: boolean;
}

function WeekTooltip({ active, payload }: ChartTooltipProps) {
  if (!active || !payload?.length) return null;
  const point = payload[0]?.payload as WeekPoint | undefined;
  if (!point) return null;
  const end = point.end;
  return (
    <ChartTooltipFrame>
      <ChartTooltipLabel>
        {formatDayKey(point.weekStart)} – {formatDayKey(end)}
      </ChartTooltipLabel>
      <ChartTooltipValue>
        {formatNumber(point.count)} solved
      </ChartTooltipValue>
      {point.inProgress ? (
        <div className="text-steel">Period in progress</div>
      ) : null}
    </ChartTooltipFrame>
  );
}

/** Compact count label above each bar with a non-zero count. */
function CountLabel(props: { x?: number; y?: number; value?: unknown }) {
  const { x, y, value } = props;
  const count = typeof value === "number" ? value : Number(value);
  if (x == null || y == null || !Number.isFinite(count) || count <= 0) return null;
  return (
    <text
      x={x}
      y={y - 5}
      textAnchor="middle"
      fontSize={11}
      fill="#707070"
      className="numeric"
    >
      {formatNumber(count)}
    </text>
  );
}

/** "Nov 9" style short label for a Monday week start. */
function shortWeekLabel(dayKey: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${dayKey}T00:00:00Z`));
}

export function WeeklyPerformanceChart({ days, today }: { days: DailyActivity[]; today: string }) {
  const { unit, points } = useMemo(() => performance(days), [days]);
  const title = { day: "Daily", week: "Weekly", month: "Monthly", year: "Yearly" }[unit];
  const data: WeekPoint[] = points.map(({ start, end, count }) => ({
    weekStart: start, end, count, inProgress: end === today,
    label: unit === "year" ? start.slice(0, 4) : unit === "month"
      ? new Date(start).toLocaleString("en-US", { month: "short", year: "2-digit", timeZone: "UTC" })
      : shortWeekLabel(start),
  }));

  const maxCount = data.reduce((max, point) => Math.max(max, point.count), 0);
  const yTop = Math.max(1, Math.ceil(maxCount / 2) * 2);

  return (
    <Card className="flex h-full flex-col gap-5 p-7">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CalendarRange className="size-4 text-steel" aria-hidden />
          {title} performance
        </CardTitle>
        <CardDescription>Unique problems first solved per {unit}</CardDescription>
      </CardHeader>

      {/* The chart grows to fill the card's leftover height (the card
          stretches to match the calendar in the same grid row). The chart
          itself lives in an absolutely-positioned layer: its pixel size is
          definite, so ResponsiveContainer's height:100% measures non-zero —
          plain flex-1/min-h wrappers collapse it to 0. */}
      <div className="relative min-h-40 w-full flex-1">
        {data.every((point) => point.count === 0) ? (
          <div className="flex h-full items-center justify-center rounded-[10px] text-[14px] text-steel">
            No solves in this period.
          </div>
        ) : (
          <div className="absolute inset-0 py-1">
            <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 16, right: 4, bottom: 0, left: -26 }}
            >
              <CartesianGrid vertical={false} stroke="#e6e6e8" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 10, fill: "#707070" }}
                tickLine={false}
                axisLine={{ stroke: "#d6d6d6" }}
                interval="preserveStartEnd"
                angle={-35}
                textAnchor="end"
                height={32}
              />
              <YAxis
                domain={[0, yTop]}
                allowDecimals={false}
                tick={{ fontSize: 12, fill: "#707070" }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                content={<WeekTooltip />}
                cursor={{ fill: "rgba(0, 113, 227, 0.06)" }}
              />
              <Bar
                dataKey="count"
                radius={[6, 6, 0, 0]}
                maxBarSize={36}
                isAnimationActive={false}
              >
                {data.map((point) => (
                  <Cell
                    key={point.weekStart}
                    fill={point.weekStart === data.at(-1)?.weekStart ? ACCENT : MUTED}
                  />
                ))}
                {data.length <= 14 && <LabelList dataKey="count" content={<CountLabel />} />}
              </Bar>
            </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

    </Card>
  );
}
