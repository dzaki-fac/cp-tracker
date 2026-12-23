import { describe, expect, it } from "vitest";

import {
  MAX_HISTORY_ENTRIES,
  clearHandleHistory,
  filterHandleHistory,
  isValidCodeforcesHandle,
  normalizeHandleInput,
  readHandleHistory,
  recordHandleVisit,
  removeHandleFromHistory,
} from "@/lib/handle-history";

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe("normalizeHandleInput & isValidCodeforcesHandle", () => {
  it("trims whitespace and strips leading / or @", () => {
    expect(normalizeHandleInput("  tourist  ")).toBe("tourist");
    expect(normalizeHandleInput("/tourist")).toBe("tourist");
    expect(normalizeHandleInput("@Benq")).toBe("Benq");
  });

  it("extracts handle from a Codeforces profile URL", () => {
    expect(
      normalizeHandleInput("https://codeforces.com/profile/zukozuno7"),
    ).toBe("zukozuno7");
    expect(normalizeHandleInput("codeforces.com/profile/jiangly?foo=1")).toBe(
      "jiangly",
    );
  });

  it("validates Codeforces handle syntax", () => {
    expect(isValidCodeforcesHandle("tourist")).toBe(true);
    expect(isValidCodeforcesHandle("user_name-1.2")).toBe(true);
    expect(isValidCodeforcesHandle("")).toBe(false);
    expect(isValidCodeforcesHandle("bad handle")).toBe(false);
    expect(isValidCodeforcesHandle("a/b")).toBe(false);
    expect(isValidCodeforcesHandle("a".repeat(25))).toBe(false);
  });
});

describe("handle history storage", () => {
  it("records visits newest-first and deduplicates case-insensitively", () => {
    const storage = createMemoryStorage();
    recordHandleVisit(
      { handle: "tourist", rank: "legendary grandmaster", rating: 3800, now: 100 },
      storage,
    );
    recordHandleVisit(
      { handle: "Benq", rank: "legendary grandmaster", rating: 3600, now: 200 },
      storage,
    );
    const updated = recordHandleVisit(
      { handle: "Tourist", now: 300 },
      storage,
    );

    expect(updated).toHaveLength(2);
    expect(updated[0]).toMatchObject({
      handle: "Tourist",
      lastVisitedAt: 300,
      rank: "legendary grandmaster",
      rating: 3800,
    });
    expect(updated[1]?.handle).toBe("Benq");
  });

  it("caps history at MAX_HISTORY_ENTRIES", () => {
    const storage = createMemoryStorage();
    for (let i = 0; i < MAX_HISTORY_ENTRIES + 5; i++) {
      recordHandleVisit({ handle: `user_${i}`, now: i + 1 }, storage);
    }
    const entries = readHandleHistory(storage);
    expect(entries).toHaveLength(MAX_HISTORY_ENTRIES);
    expect(entries[0]?.handle).toBe(`user_${MAX_HISTORY_ENTRIES + 4}`);
  });

  it("removes individual handles and clears all history", () => {
    const storage = createMemoryStorage();
    recordHandleVisit({ handle: "tourist", now: 1 }, storage);
    recordHandleVisit({ handle: "jiangly", now: 2 }, storage);

    const afterRemove = removeHandleFromHistory("TOURIST", storage);
    expect(afterRemove.map((e) => e.handle)).toEqual(["jiangly"]);

    clearHandleHistory(storage);
    expect(readHandleHistory(storage)).toEqual([]);
  });

  it("ranks prefix matches ahead of substring matches when filtering", () => {
    const entries = [
      { handle: "super_tour", lastVisitedAt: 300 },
      { handle: "tourist", lastVisitedAt: 200 },
      { handle: "jiangly", lastVisitedAt: 100 },
    ];
    expect(filterHandleHistory(entries, "tour").map((e) => e.handle)).toEqual([
      "tourist",
      "super_tour",
    ]);
    expect(filterHandleHistory(entries, "").map((e) => e.handle)).toEqual([
      "super_tour",
      "tourist",
      "jiangly",
    ]);
  });
});
