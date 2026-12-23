import { ArrowUpRight, Flame } from "lucide-react";

import { Card } from "@/components/ui/card";
import { PlatformAvatar } from "@/components/dashboard/platform-avatar";
import { getRankColorByName } from "@/lib/cf-rank";
import { formatNumber } from "@/lib/utils";
import type { PlatformIdentity } from "@/types/platform";

interface ProfileSummary {
  uniqueSolved: number;
  currentStreakDays: number;
  longestStreakDays: number;
  contestsCount: number;
}

/**
 * Compact profile header — identity, rating summary, link to the upstream
 * profile, and three headline lifetime metrics on desktop so the top of the
 * page is immediately informative when opening `/<handle>`.
 */
export function ProfileCard({
  profile,
  summary,
}: {
  profile: PlatformIdentity;
  summary?: ProfileSummary;
}) {
  const currentRankColor = getRankColorByName(profile.rankCurrent);

  return (
    <Card className="flex flex-col gap-4 px-5 py-4 sm:px-6 md:flex-row md:items-center md:justify-between">
      <div className="flex min-w-0 items-center gap-4 sm:gap-5">
        <PlatformAvatar
          src={profile.avatarUrl}
          handle={profile.handle}
          className="size-12 shrink-0 sm:size-14"
        />

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
            <h1 className="font-display truncate text-[22px] leading-[1.2] font-semibold text-ink">
              {profile.handle}
            </h1>
            {profile.rankCurrent ? (
              <span
                className="text-[13px] leading-[1.2] font-medium capitalize"
                style={
                  currentRankColor ? { color: currentRankColor } : undefined
                }
              >
                {profile.rankCurrent}
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 text-[13px] leading-[1.35] text-slate">
            {profile.ratingCurrent != null ? (
              <span className="numeric">
                <span className="text-steel">Rating </span>
                <span className="font-medium text-ink">
                  {formatNumber(profile.ratingCurrent)}
                </span>
              </span>
            ) : (
              <span>Unrated</span>
            )}
            {profile.ratingMax != null ? (
              <span className="numeric">
                <span className="text-steel">Max </span>
                {formatNumber(profile.ratingMax)}
              </span>
            ) : null}
            {profile.rankMax ? (
              <span className="hidden sm:inline">
                <span className="text-steel">Max rank </span>
                <span
                  className="font-medium capitalize"
                  style={
                    getRankColorByName(profile.rankMax)
                      ? { color: getRankColorByName(profile.rankMax) }
                      : undefined
                  }
                >
                  {profile.rankMax}
                </span>
              </span>
            ) : null}
            <a
              href={profile.profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 text-apple-blue transition-colors hover:underline underline-offset-2"
            >
              Codeforces profile
              <ArrowUpRight className="size-3.5" aria-hidden />
            </a>
          </div>
        </div>
      </div>

      {summary ? (
        <div className="grid grid-cols-3 divide-x divide-control-gray border-t border-control-gray pt-3 md:flex md:shrink-0 md:items-center md:border-t-0 md:border-l md:pt-0 md:pl-6">
          <div className="flex flex-col pr-4 md:px-4 md:first:pl-0">
            <span className="text-[11px] leading-4 text-steel">Solved</span>
            <span className="font-display numeric text-[18px] leading-[1.2] font-semibold text-ink">
              {formatNumber(summary.uniqueSolved)}
            </span>
          </div>
          <div className="flex flex-col px-4">
            <span className="text-[11px] leading-4 text-steel">Streak</span>
            <span className="font-display numeric inline-flex items-center gap-1 text-[18px] leading-[1.2] font-semibold text-ink">
              <Flame
                className={`size-4 shrink-0 ${
                  summary.currentStreakDays > 0
                    ? "text-launch-orange"
                    : "text-steel"
                }`}
                aria-hidden
              />
              {formatNumber(summary.currentStreakDays)}d
            </span>
            <span className="numeric text-[11px] leading-3.5 text-steel">
              Best {formatNumber(summary.longestStreakDays)}d
            </span>
          </div>
          <div className="flex flex-col pl-4">
            <span className="text-[11px] leading-4 text-steel">Contests</span>
            <span className="font-display numeric text-[18px] leading-[1.2] font-semibold text-ink">
              {formatNumber(summary.contestsCount)}
            </span>
          </div>
        </div>
      ) : null}
    </Card>
  );
}
