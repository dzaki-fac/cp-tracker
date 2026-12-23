import type { Metadata } from "next";
import { Suspense } from "react";

import Dashboard from "@/components/dashboard/dashboard";
import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

function decodeHandle(raw: string): string {
  try {
    return decodeURIComponent(raw).trim();
  } catch {
    return raw.trim();
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle } = await params;
  const decoded = decodeHandle(handle);

  return {
    title: `${decoded} — CP Tracker`,
    description: `Codeforces progress dashboard for ${decoded}: solved problems, activity streaks, difficulty distribution, and rating history.`,
  };
}

async function HandleDashboard({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  return <Dashboard handle={decodeHandle(handle)} />;
}

/**
 * Dynamic handle dashboard route (`/<handle>`).
 *
 * The static shell (header, footer, skeleton) renders immediately while
 * `params` and the upstream Codeforces data stream inside `<Suspense>`,
 * matching Next.js 16 Cache Components requirements.
 */
export default function HandlePage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-gallery-white">
      <SiteHeader showRefresh />
      <main className="flex-1">
        <Suspense fallback={<DashboardSkeleton />}>
          <HandleDashboard params={params} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
