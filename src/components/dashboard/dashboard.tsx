import { CodeforcesApiError } from "@/lib/codeforces/api";
import { getDashboardData } from "@/lib/dashboard";
import { isValidCodeforcesHandle } from "@/lib/handle-history";

import { DashboardError } from "@/components/dashboard/dashboard-error";
import { DashboardTabs } from "@/components/dashboard/dashboard-tabs";
import { FreshnessBar } from "@/components/dashboard/freshness-bar";
import { ProfileCard } from "@/components/dashboard/profile-card";
import { RecordHandleVisit } from "@/components/dashboard/record-handle-visit";

/**
 * Server component: fetches the normalized dashboard payload, renders the
 * always-visible profile header, and hands the statistics views off to the
 * tabbed `DashboardTabs` layout.
 */
export default async function Dashboard({ handle }: { handle?: string }) {
  const targetHandle = handle?.trim();

  if (targetHandle && !isValidCodeforcesHandle(targetHandle)) {
    return (
      <div className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-6 lg:px-10 lg:py-12">
        <DashboardError
          handle={targetHandle}
          notFound
          message={`"${targetHandle}" is not a valid Codeforces handle.`}
        />
      </div>
    );
  }

  let data;
  let ageMs: number;
  try {
    ({ data, ageMs } = await getDashboardData(targetHandle));
  } catch (error) {
    if (error instanceof CodeforcesApiError) {
      return (
        <div className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-6 lg:px-10 lg:py-12">
          <DashboardError
            handle={targetHandle}
            notFound={error.status === 404}
            message={error.message}
          />
        </div>
      );
    }
    throw error;
  }

  const { profile, stale } = data;

  return (
    <div>
      <RecordHandleVisit
        handle={profile.handle}
        rank={profile.rankCurrent}
        rating={profile.ratingCurrent}
      />

      {/* Profile header band — gallery white, always visible above the tabs */}
      <section
        aria-label="Profile summary"
        className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-5 py-6 sm:px-6 lg:px-10 lg:py-8"
      >
        <FreshnessBar ageMs={ageMs} stale={stale} />

        <ProfileCard
          profile={profile}
          summary={{
            uniqueSolved: data.uniqueSolved,
            currentStreakDays: data.currentStreakDays,
            longestStreakDays: data.longestStreakDays,
            contestsCount: data.ratingHistory.length,
          }}
        />
      </section>

      {/* Tabbed statistics views */}
      <DashboardTabs data={data} />
    </div>
  );
}
