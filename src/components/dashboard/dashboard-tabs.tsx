"use client";

import { useMemo, useRef, useState } from "react";
import { ArrowRight, X } from "lucide-react";

import { ActivityCalendar } from "@/components/charts/activity-calendar";
import { ActivityHeatmap } from "@/components/charts/activity-heatmap";
import { CumulativeProgressChart } from "@/components/charts/cumulative-progress-chart";
import { DifficultyProgressChart } from "@/components/charts/difficulty-progress-chart";
import { RatingDistributionChart } from "@/components/charts/rating-distribution-chart";
import { RatingTrendCard } from "@/components/charts/rating-trend-card";
import { WeeklyPerformanceChart } from "@/components/charts/weekly-performance-chart";
import { AllTimeStats } from "@/components/dashboard/all-time-stats";
import { ContestHistoryCard } from "@/components/dashboard/contest-history-card";
import { RecentOverview } from "@/components/dashboard/recent-overview";
import { RecentSolvedProblems } from "@/components/problems/recent-solved-problems";
import { TopicBreakdownCard } from "@/components/problems/tag-breakdown-card";
import { formatNumber } from "@/lib/utils";
import type { DashboardData } from "@/types/platform";

type TabId = "overview" | "contests" | "insights" | "problems";

interface DashboardTabsProps {
  data: DashboardData;
}

/**
 * Tabbed dashboard body — splits statistics into four focused views so users
 * don't have to scroll through one long page:
 *
 *   1. Overview  — Recent training KPIs, activity heatmap/calendar/weekly, all-time strip
 *   2. Contests  — Rating progression, cumulative solved, rated contest history
 *   3. Insights  — Difficulty progress, rating distribution, topic breakdown
 *   4. Problems  — Searchable/filterable solved problems table
 */
export function DashboardTabs({ data }: DashboardTabsProps) {
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const contentTopRef = useRef<HTMLDivElement>(null);

  const toggleTag = (tag: string) =>
    setSelectedTags((previous) =>
      previous.includes(tag)
        ? previous.filter((t) => t !== tag)
        : [...previous, tag],
    );

  const matchingProblemCount = useMemo(() => {
    if (selectedTags.length === 0) return data.solvedProblems.length;
    return data.solvedProblems.filter((problem) =>
      selectedTags.some((tag) => problem.tags.includes(tag)),
    ).length;
  }, [data.solvedProblems, selectedTags]);

  const selectTab = (tab: TabId) => {
    setActiveTab(tab);
    if (contentTopRef.current) {
      const rect = contentTopRef.current.getBoundingClientRect();
      // Only scroll back up if the user scrolled past the top of the tab bar.
      if (rect.top < 52) {
        contentTopRef.current.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }
    }
  };

  const tabs: Array<{ id: TabId; label: string; count?: number }> = [
    { id: "overview", label: "Overview" },
    {
      id: "contests",
      label: "Contests",
      count: data.ratingHistory.length,
    },
    { id: "insights", label: "Insights" },
    {
      id: "problems",
      label: "Problems",
      count:
        selectedTags.length > 0 ? matchingProblemCount : data.uniqueSolved,
    },
  ];

  return (
    <div ref={contentTopRef} className="scroll-mt-13">
      {/* Sticky tab bar sitting directly under the site header */}
      <div className="sticky top-13 z-30 border-y border-control-gray bg-gallery-white/85 backdrop-blur-[20px]">
        <div
          role="tablist"
          aria-label="Dashboard views"
          className="mx-auto flex max-w-6xl items-center gap-6 overflow-x-auto px-5 sm:px-6 lg:px-10"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls={`panel-${tab.id}`}
                onClick={() => selectTab(tab.id)}
                className={`relative inline-flex shrink-0 items-center gap-2 py-3.5 text-[14px] leading-4 tracking-[-0.14px] transition-colors outline-none focus-visible:text-apple-blue ${
                  isActive
                    ? "font-semibold text-ink"
                    : "text-slate hover:text-ink"
                }`}
              >
                <span>{tab.label}</span>
                {tab.count != null ? (
                  <span
                    className={`numeric rounded-pill px-2 py-0.5 text-[11px] leading-3.5 ${
                      isActive
                        ? "bg-studio-mist font-medium text-ink"
                        : "bg-studio-mist/70 text-steel"
                    }`}
                  >
                    {formatNumber(tab.count)}
                  </span>
                ) : null}
                {isActive ? (
                  <span
                    aria-hidden
                    className="absolute right-0 bottom-0 left-0 h-[2px] bg-ink"
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab panel surface */}
      <div className="w-full bg-studio-mist/55">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-5 py-8 sm:px-6 lg:px-10 lg:py-10">
          {activeTab === "overview" ? (
            <div
              id="panel-overview"
              role="tabpanel"
              aria-labelledby="tab-overview"
              className="flex flex-col gap-5"
            >
              <RecentOverview data={data} />
              <ActivityHeatmap days={data.activity} />
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <ActivityCalendar
                  activity={data.activity}
                  solvedProblems={data.solvedProblems}
                />
                <WeeklyPerformanceChart
                  weeks={data.weeklyActivity}
                  lastWeekSameElapsed={data.lastWeekSameElapsed}
                />
              </div>
              <AllTimeStats data={data} />
            </div>
          ) : null}

          {activeTab === "contests" ? (
            <div
              id="panel-contests"
              role="tabpanel"
              aria-labelledby="tab-contests"
              className="flex flex-col gap-5"
            >
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <RatingTrendCard history={data.ratingHistory} />
                <CumulativeProgressChart series={data.cumulative} />
              </div>
              <ContestHistoryCard history={data.ratingHistory} />
            </div>
          ) : null}

          {activeTab === "insights" ? (
            <div
              id="panel-insights"
              role="tabpanel"
              aria-labelledby="tab-insights"
              className="flex flex-col gap-5"
            >
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <DifficultyProgressChart problems={data.solvedProblems} />
                <RatingDistributionChart problems={data.solvedProblems} />
              </div>
              <TopicBreakdownCard
                problems={data.solvedProblems}
                selectedTags={selectedTags}
                onToggle={toggleTag}
              />
              {selectedTags.length > 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-hairline-silver bg-gallery-white px-5 py-3 text-[13px] leading-4 text-slate">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span>Selected topics:</span>
                    {selectedTags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleTag(tag)}
                        className="inline-flex items-center gap-1 rounded-pill bg-studio-mist px-2.5 py-1 text-[12px] font-medium text-ink transition-colors hover:bg-control-gray"
                      >
                        {tag}
                        <X className="size-3 text-steel" aria-hidden />
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedTags([])}
                      className="text-[12px] text-slate hover:text-ink hover:underline underline-offset-2"
                    >
                      Clear
                    </button>
                    <button
                      type="button"
                      onClick={() => selectTab("problems")}
                      className="inline-flex h-8 items-center gap-1.5 rounded-pill bg-pricing-blue px-3.5 text-[12px] leading-4 font-medium text-white transition-colors hover:bg-[#006edb]"
                    >
                      View {formatNumber(matchingProblemCount)} problem
                      {matchingProblemCount === 1 ? "" : "s"}
                      <ArrowRight className="size-3.5" aria-hidden />
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {activeTab === "problems" ? (
            <div
              id="panel-problems"
              role="tabpanel"
              aria-labelledby="tab-problems"
              className="flex flex-col gap-4"
            >
              {selectedTags.length > 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-[16px] border border-hairline-silver bg-gallery-white px-4 py-2.5 text-[13px] leading-4 text-slate">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span>Filtered by topics:</span>
                    {selectedTags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleTag(tag)}
                        className="inline-flex items-center gap-1 rounded-pill bg-studio-mist px-2.5 py-0.5 text-[12px] font-medium text-ink transition-colors hover:bg-control-gray"
                      >
                        {tag}
                        <X className="size-3 text-steel" aria-hidden />
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedTags([])}
                    className="text-[12px] text-apple-blue hover:underline underline-offset-2"
                  >
                    Clear all
                  </button>
                </div>
              ) : null}
              <RecentSolvedProblems
                problems={data.solvedProblems}
                selectedTags={selectedTags}
                onTagsChange={setSelectedTags}
              />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
