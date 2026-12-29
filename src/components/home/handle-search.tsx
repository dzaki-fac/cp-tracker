"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Clock, Loader2, Search, X } from "lucide-react";

import { getRankColorByName } from "@/lib/cf-rank";
import {
  clearHandleHistory,
  filterHandleHistory,
  getHandleHistorySnapshot,
  getServerHandleHistorySnapshot,
  isValidCodeforcesHandle,
  normalizeHandleInput,
  removeHandleFromHistory,
  subscribeHandleHistory,
} from "@/lib/handle-history";
import { formatNumber } from "@/lib/utils";

/**
 * Interactive Codeforces handle search box with local-history autocomplete.
 *
 * - Reads previously visited handles from `localStorage` after hydration.
 * - Filters suggestions as the user types (prefix matches first).
 * - Supports ArrowUp / ArrowDown / Enter / Escape keyboard navigation.
 * - Navigates to `/<handle>` on submit or suggestion click.
 */
export function HandleSearch({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const history = useSyncExternalStore(
    subscribeHandleHistory,
    getHandleHistorySnapshot,
    getServerHandleHistorySnapshot,
  );
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        if (compact) setError(null);
        setOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [compact]);

  const suggestions = useMemo(
    () => filterHandleHistory(history, query).slice(0, 8),
    [history, query],
  );

  const showDropdown = open && !error && suggestions.length > 0;

  const navigateToHandle = (rawHandle: string) => {
    const normalized = normalizeHandleInput(rawHandle);
    if (!normalized) {
      setError("Enter a Codeforces handle to continue.");
      inputRef.current?.focus();
      return;
    }
    if (!isValidCodeforcesHandle(normalized)) {
      setError(
        "Handles can only use letters, numbers, dots, underscores, and hyphens (max 24 chars).",
      );
      inputRef.current?.focus();
      return;
    }

    setError(null);
    setOpen(false);
    setActiveIndex(-1);

    startTransition(() => {
      router.push(`/${encodeURIComponent(normalized)}`);
    });
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (showDropdown && activeIndex >= 0 && suggestions[activeIndex]) {
      navigateToHandle(suggestions[activeIndex].handle);
      return;
    }
    navigateToHandle(query);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showDropdown) {
      if (event.key === "ArrowDown" && suggestions.length > 0) {
        event.preventDefault();
        setOpen(true);
        setActiveIndex(0);
      }
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) =>
        prev < suggestions.length - 1 ? prev + 1 : 0,
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) =>
        prev > 0 ? prev - 1 : suggestions.length - 1,
      );
    } else if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      setActiveIndex(-1);
    }
  };

  const handleRemove = (
    event: React.MouseEvent<HTMLButtonElement>,
    handle: string,
  ) => {
    event.preventDefault();
    event.stopPropagation();
    removeHandleFromHistory(handle);
    setActiveIndex(-1);
  };

  const handleClearAll = () => {
    clearHandleHistory();
    setOpen(false);
    setActiveIndex(-1);
  };

  return (
    <div className={compact ? "relative w-36 min-w-0 sm:w-48" : "mx-auto flex w-full max-w-xl flex-col gap-5"}>
      <div ref={containerRef} className="relative">
        <form
          onSubmit={handleSubmit}
          noValidate
          className={`flex items-center rounded-pill border border-steel bg-gallery-white transition-colors focus-within:border-apple-blue focus-within:ring-2 focus-within:ring-apple-blue/25 hover:border-slate ${compact ? "h-8 gap-1 pr-2" : "gap-2 py-1.5 pr-1.5 pl-4"}`}
        >
          {compact ? (
            <button
              type={query.trim() ? "submit" : "button"}
              onClick={query.trim() ? undefined : () => {
                inputRef.current?.focus();
                setOpen(true);
              }}
              disabled={isPending}
              aria-label={query.trim() ? "Open profile" : "Search handles"}
              className="grid size-8 shrink-0 place-items-center rounded-full text-slate hover:text-apple-blue">
              {isPending ? <Loader2 className="size-3.5 animate-spin" /> : <Search className="size-3.5" />}
            </button>
          ) : (
            <Search className="size-4 shrink-0 text-steel" aria-hidden />
          )}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setError(null);
              setOpen(true);
              setActiveIndex(-1);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={handleKeyDown}
            placeholder={compact ? "Switch handle" : "Enter Codeforces handle (e.g. tourist)"}
            aria-label="Codeforces handle"
            aria-autocomplete="list"
            aria-expanded={showDropdown}
            aria-controls={showDropdown ? listboxId : undefined}
            aria-activedescendant={
              showDropdown && activeIndex >= 0
                ? `${listboxId}-option-${activeIndex}`
                : undefined
            }
            aria-invalid={error ? true : undefined}
            role="combobox"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            autoFocus={!compact}
            disabled={isPending}
            className={`w-full min-w-0 bg-transparent leading-[1.3] text-ink outline-none disabled:opacity-60 ${compact ? "h-7 text-[13px] placeholder:text-slate" : "h-9 text-[15px] placeholder:text-steel"}`}
          />

          {query.length > 0 && !isPending ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setError(null);
                setActiveIndex(-1);
                inputRef.current?.focus();
              }}
              aria-label="Clear handle input"
              className="flex size-7 shrink-0 items-center justify-center rounded-full text-steel transition-colors hover:bg-studio-mist hover:text-ink"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          ) : null}

          {!compact && (
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-pill bg-pricing-blue px-4 text-[13px] leading-4 font-medium tracking-[-0.12px] text-white transition-colors hover:bg-[#006edb] disabled:opacity-60"
          >
            {isPending ? (
              <>
                <Loader2 className="size-3.5 animate-spin" aria-hidden />
                Loading
              </>
            ) : (
              <>
                View
                <ArrowRight className="size-3.5" aria-hidden />
              </>
            )}
          </button>
          )}
        </form>

        {showDropdown ? (
          <div
            id={listboxId}
            role="listbox"
            aria-label="Recent Codeforces handles"
            className={`absolute top-[calc(100%+8px)] z-30 overflow-hidden rounded-[20px] border border-hairline-silver bg-gallery-white ${compact ? "right-0 w-60 shadow-lg sm:w-72" : "inset-x-0"}`}
          >
            <div className="flex items-center justify-between border-b border-control-gray px-4 py-2 text-[11px] leading-4 text-steel">
              <span>
                {query.trim() ? "Matching history" : "Recent handles"}
              </span>
              <button
                type="button"
                onClick={handleClearAll}
                className="text-apple-blue transition-colors hover:underline underline-offset-2"
              >
                Clear all
              </button>
            </div>
            <ul className="max-h-72 overflow-y-auto py-1">
              {suggestions.map((entry, index) => {
                const isActive = index === activeIndex;
                const rankColor = getRankColorByName(entry.rank ?? null);
                return (
                  <li
                    key={entry.handle.toLowerCase()}
                    id={`${listboxId}-option-${index}`}
                    role="option"
                    aria-selected={isActive}
                    onMouseEnter={() => setActiveIndex(index)}
                    className={`flex items-center justify-between gap-3 px-4 py-2.5 text-[14px] leading-[1.3] transition-colors ${
                      isActive ? "bg-studio-mist" : "hover:bg-studio-mist/70"
                    }`}
                  >
                    <button
                      type="button"
                      onMouseDown={(event) => {
                        // Prevent blur before click navigation fires.
                        event.preventDefault();
                      }}
                      onClick={() => navigateToHandle(entry.handle)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    >
                      <Clock
                        className="size-3.5 shrink-0 text-steel"
                        aria-hidden
                      />
                      <span
                        className="truncate font-medium"
                        style={rankColor ? { color: rankColor } : undefined}
                      >
                        {entry.handle}
                      </span>
                      {entry.rating != null ? (
                        <span className="numeric shrink-0 text-[12px] text-steel">
                          {formatNumber(entry.rating)}
                        </span>
                      ) : null}
                      {entry.rank ? (
                        <span className="hidden truncate text-[12px] text-steel capitalize sm:inline">
                          · {entry.rank}
                        </span>
                      ) : null}
                    </button>

                    <button
                      type="button"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={(event) => handleRemove(event, entry.handle)}
                      aria-label={`Remove ${entry.handle} from history`}
                      className="flex size-6 shrink-0 items-center justify-center rounded-full text-steel transition-colors hover:bg-control-gray hover:text-ink"
                    >
                      <X className="size-3.5" aria-hidden />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
      </div>

      {error ? (
        <p role="alert" className={compact ? "absolute right-0 top-10 w-60 rounded-xl border border-control-gray bg-white p-3 text-xs text-launch-orange shadow-lg" : "text-center text-[13px] leading-4 text-launch-orange"}>
          {error}
        </p>
      ) : null}

      {!compact && history.length > 0 ? (
        <div className="flex flex-col items-center gap-2.5">
          <div className="flex items-center gap-2 text-[12px] leading-4 text-steel">
            <span>Recent</span>
            <span>·</span>
            <button
              type="button"
              onClick={handleClearAll}
              className="text-apple-blue transition-colors hover:underline underline-offset-2"
            >
              Clear history
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {history.slice(0, 6).map((entry) => {
              const rankColor = getRankColorByName(entry.rank ?? null);
              return (
                <Link
                  key={entry.handle.toLowerCase()}
                  href={`/${encodeURIComponent(entry.handle)}`}
                  className="inline-flex items-center gap-1.5 rounded-pill border border-hairline-silver bg-studio-mist/60 px-3.5 py-1.5 text-[13px] leading-4 transition-colors hover:border-steel hover:bg-studio-mist"
                >
                  <span
                    className="font-medium"
                    style={rankColor ? { color: rankColor } : undefined}
                  >
                    {entry.handle}
                  </span>
                  {entry.rating != null ? (
                    <span className="numeric text-[11px] text-steel">
                      {formatNumber(entry.rating)}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </div>
        </div>
      ) : null}

      {!compact && <p className="text-center text-[12px] leading-5 text-steel">
        You can also open any profile directly via{" "}
        <code className="rounded-md bg-studio-mist px-1.5 py-0.5 font-mono text-[11px] text-slate">
          /&lt;handle&gt;
        </code>
      </p>}
    </div>
  );
}
