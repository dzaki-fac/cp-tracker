import { Suspense } from "react";
import Link from "next/link";
import { HandleSearch } from "@/components/home/handle-search";

import { RefreshButton } from "@/components/layout/refresh-button";

/**
 * Site header — a compact white bar with a product title on the left and
 * compact pill controls on the right, per the Apple product-local navigation.
 */
export function SiteHeader({ showRefresh = true }: { showRefresh?: boolean }) {
  return (
    <header className="sticky top-0 z-40 border-b border-control-gray bg-gallery-white/85 backdrop-blur-[20px]">
      <div className="mx-auto flex h-13 max-w-6xl items-center justify-between px-3 sm:px-6">
        <div className="flex items-baseline gap-3">
          <Link
            href="/"
            className="font-display text-[19px] leading-[1.21] font-semibold text-ink transition-opacity hover:opacity-75"
          >
            CP&nbsp;Tracker
          </Link>
          <span className="hidden text-[12px] leading-4 text-steel md:inline">
            Competitive programming dashboard
          </span>
        </div>
        {showRefresh ? (
          <div className="flex min-w-0 items-center gap-1.5 pl-2 sm:gap-2.5">
            <HandleSearch compact />
            <Suspense fallback={null}>
              <RefreshButton />
            </Suspense>
          </div>
        ) : null}
      </div>
    </header>
  );
}
