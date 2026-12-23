import Link from "next/link";
import { AlertCircle, ArrowLeft, RefreshCw } from "lucide-react";

import { Card } from "@/components/ui/card";

/**
 * Graceful error state for the whole dashboard: shown when a handle does not
 * exist or when no cached data exists during an upstream outage.
 */
export function DashboardError({
  message,
  handle,
  notFound = false,
}: {
  message: string;
  handle?: string;
  notFound?: boolean;
}) {
  const retryHref = handle ? `/${encodeURIComponent(handle)}` : "/";

  return (
    <Card className="flex flex-col items-center gap-4 px-7 py-14 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-studio-mist">
        <AlertCircle className="size-6 text-launch-orange" aria-hidden />
      </div>
      <div className="flex flex-col gap-1.5">
        <h2 className="font-display text-[21px] leading-[1.05] font-semibold text-ink">
          {notFound
            ? `Handle "${handle}" not found`
            : "Couldn\u2019t load dashboard data"}
        </h2>
        <p className="max-w-md text-[14px] leading-[1.29] text-slate">
          {message}
        </p>
        <p className="max-w-md text-[14px] leading-[1.29] text-steel">
          {notFound
            ? "Double-check the spelling of the Codeforces handle or search for another profile."
            : "Check your connection and try again. If Codeforces is temporarily down, the dashboard will keep working with cached data once it has been fetched successfully at least once."}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <Link
          href="/"
          className="inline-flex h-9 items-center gap-1.5 rounded-pill px-4 text-[12px] leading-4 tracking-[-0.12px] text-ink ring-1 ring-inset ring-steel transition-colors hover:bg-studio-mist"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          Search another handle
        </Link>
        {!notFound ? (
          <form action={retryHref} className="contents">
            <button
              type="submit"
              className="inline-flex h-9 items-center gap-1.5 rounded-pill bg-pricing-blue px-4 text-[12px] leading-4 tracking-[-0.12px] text-white transition-colors hover:bg-[#006edb]"
            >
              <RefreshCw className="size-3.5" aria-hidden />
              Try again
            </button>
          </form>
        ) : null}
      </div>
    </Card>
  );
}
