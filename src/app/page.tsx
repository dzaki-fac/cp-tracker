import { HandleSearch } from "@/components/home/handle-search";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

/**
 * Home page — a quiet, Apple-style white gallery canvas for entering any
 * Codeforces handle, with local-history suggestions and direct `/<handle>`
 * navigation.
 */
export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-gallery-white">
      <SiteHeader showRefresh={false} />
      <main className="flex flex-1 items-center justify-center px-5 py-16 sm:px-6 lg:py-24">
        <section
          aria-label="Find a Codeforces handle"
          className="mx-auto flex w-full max-w-2xl flex-col items-center gap-8 text-center"
        >
          <div className="flex flex-col items-center gap-3">
            <p className="font-display text-[17px] leading-[1.2] font-semibold tracking-[0.01em] text-steel sm:text-[19px]">
              Codeforces
            </p>
            <h1 className="font-display text-[40px] leading-[1.06] font-semibold tracking-[-0.03em] text-ink sm:text-[56px]">
              Track your progress.
            </h1>
            <p className="max-w-lg text-[16px] leading-[1.47] tracking-[-0.3px] text-slate sm:text-[17px]">
              Enter a Codeforces handle to view solved problems, daily streaks,
              difficulty distribution, and rating progression.
            </p>
          </div>

          <HandleSearch />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
