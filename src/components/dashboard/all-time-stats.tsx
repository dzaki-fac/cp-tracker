import { Card } from "@/components/ui/card";
import { formatNumber } from "@/lib/utils";
import type { DashboardData } from "@/types/platform";

/**
 * All-Time Statistics — a unified Apple-style spec strip of 6 non-duplicate
 * lifetime metrics (rating and current streak live in ProfileCard and
 * RecentOverview), arranged in a balanced 2×3 / 3×2 / 6×1 hairline grid.
 */
export function AllTimeStats({ data }: { data: DashboardData }) {
  const items: Array<{ label: string; value: string; caption?: string }> = [
    {
      label: "Unique solved",
      value: formatNumber(data.uniqueSolved),
      caption: `${formatNumber(data.ratingHistory.length)} rated contests`,
    },
    {
      label: "Attempted",
      value: formatNumber(data.uniqueAttempted),
      caption: "Distinct problems",
    },
    {
      label: "Submissions",
      value: formatNumber(data.submissionsTotal),
      caption: `${formatNumber(data.acceptedSubmissions)} accepted`,
    },
    {
      label: "Acceptance rate",
      value:
        data.acceptanceRate == null
          ? "—"
          : `${formatNumber(data.acceptanceRate)}%`,
      caption: "All-time",
    },
    {
      label: "Active days",
      value: formatNumber(data.activeDays),
      caption:
        data.avgPerActiveDay != null
          ? `${data.avgPerActiveDay.toFixed(1)} / active day`
          : undefined,
    },
    {
      label: "Best streak",
      value: `${formatNumber(data.longestStreakDays)} day${
        data.longestStreakDays === 1 ? "" : "s"
      }`,
      caption:
        data.currentStreakDays > 0
          ? `Now: ${formatNumber(data.currentStreakDays)}d`
          : "All-time record",
    },
  ];

  return (
    <Card className="overflow-hidden p-0">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
        {items.map((item, index) => (
          <div
            key={item.label}
            className={`flex flex-col gap-1 px-5 py-4 ${
              index > 0 ? "border-control-gray" : ""
            } border-b border-r border-control-gray last:border-r-0 lg:border-b-0`}
          >
            <span className="text-[12px] leading-4 text-slate">
              {item.label}
            </span>
            <span className="font-display numeric text-[20px] leading-[1.2] font-semibold text-ink">
              {item.value}
            </span>
            {item.caption ? (
              <span className="numeric text-[11px] leading-4 text-steel">
                {item.caption}
              </span>
            ) : null}
          </div>
        ))}
      </div>
    </Card>
  );
}
