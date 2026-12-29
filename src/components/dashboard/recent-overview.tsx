import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ActivityCalendar } from "@/components/charts/activity-calendar";
import { ActivityHeatmap } from "@/components/charts/activity-heatmap";
import { WeeklyPerformanceChart } from "@/components/charts/weekly-performance-chart";
import { comparison, modes, movePeriod, periodFor, summarize, validDate, type Period } from "@/lib/overview";
import { dayKeyDiff, dayKeyOffset } from "@/lib/statistics";
import { formatDayKey } from "@/lib/utils";

import type { LucideIcon } from "lucide-react";
import {
  CalendarDays,
  CheckCircle2,
  Flame,
  Gauge,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";
import { formatNumber } from "@/lib/utils";
import type { DashboardData } from "@/types/platform";

const UP = "#00a900";
const DOWN = "#d0342c";
const FLAT = "#86868b";

/**
 * Quiet comparison row used under each overview card's main value.
 * A null previous value renders a neutral "first period" note instead of a
 * misleading percentage.
 */
function DeltaRow({
  delta,
  suffix,
  emptyLabel,
}: {
  /** Current - previous in the card's unit. */
  delta: number | null;
  suffix: string;
  emptyLabel: string;
}) {
  if (delta == null) {
    return (
      <span className="text-[12px] leading-4 text-steel">{emptyLabel}</span>
    );
  }
  const up = delta > 0;
  const flat = delta === 0;
  const color = flat ? FLAT : up ? UP : DOWN;
  const Icon = flat ? Gauge : up ? TrendingUp : TrendingDown;
  return (
    <span
      className="inline-flex items-center gap-1 text-[12px] leading-4 font-medium"
      style={{ color }}
    >
      <Icon className="size-3.5" aria-hidden />
      {flat ? "Same as last period" : `${up ? "+" : "−"}${formatNumber(Math.abs(delta))}${suffix}`}
    </span>
  );
}

function OverviewCard({
  label,
  value,
  caption,
  icon: Icon,
  children,
}: {
  label: string;
  value: string;
  caption?: string;
  icon: LucideIcon;
  children?: ReactNode;
}) {
  return (
    <Card className="flex flex-col gap-3 p-6 transition-colors duration-200 hover:shadow-subtle-steel">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[14px] leading-[1.29] text-slate">{label}</span>
        <Icon className="size-4 shrink-0 text-steel" aria-hidden />
      </div>
      <div className="flex flex-col gap-0.5">
        <span className="font-display numeric text-[28px] leading-[1.05] font-semibold text-ink">
          {value}
        </span>
        {caption ? (
          <span className="text-[12px] leading-4 text-steel">{caption}</span>
        ) : null}
        {children}
      </div>
    </Card>
  );
}

function dates(p: Period) {
  return formatDayKey(p.start) + " - " + formatDayKey(p.end);
}

function title(p: Period) {
  if (p.mode === "year") return p.start.slice(0, 4);
  if (p.mode === "month") return new Date(p.start).toLocaleString("en-US", {
    month: "long", year: "numeric", timeZone: "UTC",
  });
  return dates(p);
}

const arrow = "rounded-full p-2 hover:bg-studio-mist disabled:opacity-30";
const field = "min-w-0 rounded-lg border border-control-gray px-2 py-1.5";

export function RecentOverview({ data }: { data: DashboardData }) {
  const today = data.activity.at(-1)!.date;
  const params = useSearchParams();
  const mode = modes.find(m => m === params.get("period")) ?? "year";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  const start = validDate(from, today) ? from : today;
  const p = useMemo(() => periodFor(mode, start, today,
    validDate(to, today) && to >= start ? to : start), [mode, start, today, to]);
  const prev = useMemo(() => comparison(p, today), [p, today]);
  const current = useMemo(() => summarize(data.solvedProblems, p), [data.solvedProblems, p]);
  const baseline = useMemo(() => summarize(data.solvedProblems, prev), [data.solvedProblems, prev]);

  function select(range: Period) {
    const url = new URL(window.location.href);
    url.searchParams.set("period", range.mode);
    url.searchParams.set("from", range.start);
    if (range.mode === "custom") url.searchParams.set("to", range.end);
    else url.searchParams.delete("to");
    window.history.replaceState(null, "", url);
  }

  const metrics = [
    { label: "Problems solved", icon: CheckCircle2, value: current.total, before: baseline.total },
    { label: "Active days", icon: CalendarDays, value: current.active, before: baseline.active },
    { label: "Best streak", icon: Flame, value: current.streak, before: baseline.streak },
    { label: "Avg difficulty", icon: Gauge, value: current.difficulty, before: baseline.difficulty },
  ];
  const back = movePeriod(p, -1, today);
  const key = p.start + ":" + p.end;

  return (
    <>
      <div className="flex flex-col gap-3 text-[13px]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex rounded-full bg-studio-mist p-1">
            {modes.map(m => (
              <button key={m} aria-pressed={mode === m}
                className="rounded-full px-3 py-1.5 capitalize text-slate aria-pressed:bg-white aria-pressed:text-ink aria-pressed:shadow-sm"
                onClick={() => select(m === "custom" ? { ...p, mode: m } : periodFor(m, p.end, today))}>
                {m}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <button className={arrow} aria-label="Previous period" disabled={back.start < "1970-01-01"}
              onClick={() => select(back)}><ChevronLeft size={16} /></button>
            <span className="text-center font-medium" aria-live="polite">{mode === "custom" ? "Custom range" : title(p)}</span>
            <button className={arrow} aria-label="Next period" disabled={p.end === today}
              onClick={() => select(movePeriod(p, 1, today))}><ChevronRight size={16} /></button>
            <button className="px-2 text-apple-blue" onClick={() => select(mode === "custom"
              ? periodFor(mode, dayKeyOffset(today, dayKeyDiff(p.start, p.end)), today, today)
              : periodFor(mode, today, today))}>Today</button>
          </div>
        </div>
        {mode === "custom" && (
          <div className="flex flex-wrap items-center gap-2">
            <input type="date" aria-label="Start date" className={field} min="1970-01-01" max={today}
              value={p.start} onChange={({ target: { value } }) => {
                if (validDate(value, today)) select({ ...p, start: value, end: value > p.end ? value : p.end });
              }} />
            <span>to</span>
            <input type="date" aria-label="End date" className={field} min={p.start} max={today}
              value={p.end} onChange={({ target: { value } }) => {
                if (validDate(value, today) && value >= p.start) select({ ...p, end: value });
              }} />
          </div>
        )}
        <p className="text-xs text-slate">{dates(p)} vs {dates(prev)} (WIB)</p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map(({ label, icon, value, before }) => (
          <OverviewCard key={label} label={label} icon={icon}
            value={value == null ? "—" : formatNumber(value)}
            caption={icon === Gauge ? "Rated problems only" : undefined}>
            <DeltaRow delta={value == null || before == null ? null : value - before}
              suffix={icon === Flame || icon === CalendarDays ? " days" : ""}
              emptyLabel="No rating comparison" />
          </OverviewCard>
        ))}
      </div>
      <ActivityHeatmap key={key} days={current.days} onMonth={date => select(periodFor("month", date, today))} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <ActivityCalendar
          key={mode + ":" + key}
          activity={current.days}
          todayKey={today}
          initialMonth={mode === "year" ? p.start.slice(0, 4) + today.slice(4, 7) : undefined}
          solvedProblems={current.solved}
        />
        <WeeklyPerformanceChart days={current.days} today={today} />
      </div>
    </>
  );
}
