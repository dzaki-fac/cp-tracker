/**
 * Client-side local history for searched / visited Codeforces handles.
 *
 * Persisted in `localStorage` so users get instant autocomplete suggestions
 * and quick-access chips on the home page. All storage operations degrade
 * gracefully when running on the server or when `localStorage` is unavailable.
 */

export const HANDLE_HISTORY_STORAGE_KEY = "cp-tracker:handle-history:v1";
export const MAX_HISTORY_ENTRIES = 20;

const HANDLE_PATTERN = /^[A-Za-z0-9._-]{1,24}$/;
const PROFILE_URL_PATTERN =
  /^(?:https?:\/\/)?(?:www\.)?codeforces\.com\/profile\/([^/?#]+)/i;

export interface HandleHistoryEntry {
  handle: string;
  lastVisitedAt: number;
  rank?: string | null;
  rating?: number | null;
}

/**
 * Clean up raw user input: trims whitespace, extracts the handle from a pasted
 * Codeforces profile URL, and strips a single leading `/` or `@`.
 */
export function normalizeHandleInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";

  const urlMatch = trimmed.match(PROFILE_URL_PATTERN);
  if (urlMatch?.[1]) {
    try {
      return decodeURIComponent(urlMatch[1]).trim();
    } catch {
      return urlMatch[1].trim();
    }
  }

  return trimmed.replace(/^[/\\@]+/, "").trim();
}

/** Returns true if the normalized string looks like a valid Codeforces handle. */
export function isValidCodeforcesHandle(raw: string): boolean {
  const normalized = normalizeHandleInput(raw);
  return HANDLE_PATTERN.test(normalized);
}

function getDefaultStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function isEntryShape(value: unknown): value is HandleHistoryEntry {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.handle === "string" &&
    candidate.handle.trim().length > 0 &&
    typeof candidate.lastVisitedAt === "number" &&
    Number.isFinite(candidate.lastVisitedAt)
  );
}

/** Read and sanitize saved handle history, newest first. */
export function readHandleHistory(
  storage: Storage | null = getDefaultStorage(),
): HandleHistoryEntry[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(HANDLE_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const seen = new Set<string>();
    const entries: HandleHistoryEntry[] = [];
    for (const item of parsed) {
      if (!isEntryShape(item)) continue;
      const key = item.handle.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      entries.push({
        handle: item.handle,
        lastVisitedAt: item.lastVisitedAt,
        rank: typeof item.rank === "string" ? item.rank : null,
        rating:
          typeof item.rating === "number" && Number.isFinite(item.rating)
            ? item.rating
            : null,
      });
    }

    entries.sort((a, b) => b.lastVisitedAt - a.lastVisitedAt);
    return entries.slice(0, MAX_HISTORY_ENTRIES);
  } catch {
    return [];
  }
}

const EMPTY_HISTORY: HandleHistoryEntry[] = [];
const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedSnapshot: HandleHistoryEntry[] = EMPTY_HISTORY;

function notifyListeners(): void {
  for (const listener of listeners) {
    listener();
  }
}

/**
 * Subscribe to local handle history changes (both same-tab writes and
 * cross-tab `storage` events). Designed for `React.useSyncExternalStore`.
 */
export function subscribeHandleHistory(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window === "undefined") {
    return () => {
      listeners.delete(listener);
    };
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === HANDLE_HISTORY_STORAGE_KEY) {
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Referentially stable snapshot getter for `React.useSyncExternalStore`. */
export function getHandleHistorySnapshot(): HandleHistoryEntry[] {
  const storage = getDefaultStorage();
  if (!storage) return EMPTY_HISTORY;
  try {
    const raw = storage.getItem(HANDLE_HISTORY_STORAGE_KEY);
    if (raw === cachedRaw) return cachedSnapshot;
    cachedRaw = raw;
    cachedSnapshot = readHandleHistory(storage);
    return cachedSnapshot;
  } catch {
    return EMPTY_HISTORY;
  }
}

/** Server snapshot getter for `React.useSyncExternalStore`. */
export function getServerHandleHistorySnapshot(): HandleHistoryEntry[] {
  return EMPTY_HISTORY;
}

function writeHandleHistory(
  entries: HandleHistoryEntry[],
  storage: Storage | null,
): void {
  if (!storage) return;
  try {
    const serialized = JSON.stringify(entries.slice(0, MAX_HISTORY_ENTRIES));
    storage.setItem(HANDLE_HISTORY_STORAGE_KEY, serialized);
    if (storage === getDefaultStorage()) {
      cachedRaw = serialized;
      cachedSnapshot = entries.slice(0, MAX_HISTORY_ENTRIES);
      notifyListeners();
    }
  } catch {
    // Ignore quota or privacy-mode storage errors.
  }
}

/**
 * Record a visited handle at the top of local history, deduplicating
 * case-insensitively and preserving previous rank/rating if not provided.
 */
export function recordHandleVisit(
  visit: {
    handle: string;
    rank?: string | null;
    rating?: number | null;
    now?: number;
  },
  storage: Storage | null = getDefaultStorage(),
): HandleHistoryEntry[] {
  const handle = normalizeHandleInput(visit.handle);
  if (!HANDLE_PATTERN.test(handle)) {
    return readHandleHistory(storage);
  }

  const existing = readHandleHistory(storage);
  const key = handle.toLowerCase();
  const previous = existing.find((item) => item.handle.toLowerCase() === key);

  const nextEntry: HandleHistoryEntry = {
    handle,
    lastVisitedAt: visit.now ?? Date.now(),
    rank: visit.rank !== undefined ? visit.rank : (previous?.rank ?? null),
    rating:
      visit.rating !== undefined ? visit.rating : (previous?.rating ?? null),
  };

  const next = [
    nextEntry,
    ...existing.filter((item) => item.handle.toLowerCase() !== key),
  ].slice(0, MAX_HISTORY_ENTRIES);

  writeHandleHistory(next, storage);
  return next;
}

/** Remove a single handle (case-insensitive) from local history. */
export function removeHandleFromHistory(
  handle: string,
  storage: Storage | null = getDefaultStorage(),
): HandleHistoryEntry[] {
  const key = handle.trim().toLowerCase();
  const next = readHandleHistory(storage).filter(
    (item) => item.handle.toLowerCase() !== key,
  );
  writeHandleHistory(next, storage);
  return next;
}

/** Clear all saved handles from local history. */
export function clearHandleHistory(
  storage: Storage | null = getDefaultStorage(),
): void {
  if (!storage) return;
  try {
    storage.removeItem(HANDLE_HISTORY_STORAGE_KEY);
    if (storage === getDefaultStorage()) {
      cachedRaw = null;
      cachedSnapshot = EMPTY_HISTORY;
      notifyListeners();
    }
  } catch {
    // Ignore storage errors.
  }
}

/**
 * Filter history entries against the user's current query.
 * Prefix matches are ranked ahead of substring matches, preserving recency
 * within each group.
 */
export function filterHandleHistory(
  entries: HandleHistoryEntry[],
  query: string,
): HandleHistoryEntry[] {
  const q = normalizeHandleInput(query).toLowerCase();
  if (!q) return entries;

  const prefixMatches: HandleHistoryEntry[] = [];
  const substringMatches: HandleHistoryEntry[] = [];

  for (const entry of entries) {
    const lower = entry.handle.toLowerCase();
    if (lower.startsWith(q)) {
      prefixMatches.push(entry);
    } else if (lower.includes(q)) {
      substringMatches.push(entry);
    }
  }

  return [...prefixMatches, ...substringMatches];
}
