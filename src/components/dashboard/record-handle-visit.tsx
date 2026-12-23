"use client";

import { useEffect } from "react";

import { recordHandleVisit } from "@/lib/handle-history";

/**
 * Records a successfully loaded Codeforces handle into the browser's local
 * history so it appears in home-page autocomplete suggestions — even when the
 * user navigated directly via `/<handle>`.
 */
export function RecordHandleVisit({
  handle,
  rank,
  rating,
}: {
  handle: string;
  rank?: string | null;
  rating?: number | null;
}) {
  useEffect(() => {
    recordHandleVisit({ handle, rank, rating });
  }, [handle, rank, rating]);

  return null;
}
