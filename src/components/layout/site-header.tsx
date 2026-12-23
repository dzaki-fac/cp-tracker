import { Suspense } from "react";
import Link from "next/link";
import { Search } from "lucide-react";

import { RefreshButton } from "@/components/layout/refresh-button";

/**
 * Site header — a compact white bar with a product title on the left and
 * compact pill controls on the right, per the Apple product-local navigation.
 */
export function SiteHeader({ showRefresh = true }: { showRefresh?: boolean }) {
  return (
    <header className="sticky top-0 z-40 border-b border-control-gray bg-gallery-white/85 backdrop-blur-[20px]">
      <div className="mx-auto flex h-13 max-w-6xl items-center justify-between px-5 sm:px-6">
        <div className="flex items-baseline gap-3">
          <Link
            href="/"
            className="font-display text-[19px] leading-[1.21] font-semibold text-ink transition-opacity hover:opacity-75"
          >
            CP&nbsp;Tracker
          </Link>
          <span className="hidden text-[12px] leading-4 text-steel sm:inline">
            Competitive programming dashboard
          </span>
        </div>
        {showRefresh ? (
          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="inline-flex h-8 items-center gap-1.5 rounded-pill px-3 font-text text-[12px] leading-4 tracking-[-0.12px] text-ink ring-1 ring-inset ring-steel transition-colors hover:bg-studio-mist"
            >
              <Search className="size-3.5" aria-hidden />
              <span className="hidden sm:inline">Switch handle</span>
              <span className="sm:hidden">Search</span>
            </Link>
            <Suspense fallback={null}>
              <RefreshButton />
            </Suspense>
          </div>
        ) : null}
      </div>
    </header>
  );
}
