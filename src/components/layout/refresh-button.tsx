"use client";

import { useTransition } from "react";
import { useParams, useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

import { refreshDashboard } from "@/app/actions";
import { Button } from "@/components/ui/button";

/**
 * Manual refresh control. Runs the server action (cache invalidation +
 * upstream refetch for the active handle), then refreshes the route so server
 * components re-render.
 */
export function RefreshButton({
  handle,
  label = "Refresh",
}: {
  handle?: string;
  label?: string;
}) {
  const router = useRouter();
  const params = useParams<{ handle?: string }>();
  const [isPending, startTransition] = useTransition();

  const resolvedHandle =
    handle ??
    (typeof params?.handle === "string"
      ? decodeURIComponent(params.handle)
      : undefined);

  const handleClick = () => {
    startTransition(async () => {
      await refreshDashboard(resolvedHandle);
      router.refresh();
    });
  };

  return (
    <Button
      variant="primary"
      size="sm"
      onClick={handleClick}
      disabled={isPending}
      aria-busy={isPending}
      aria-label="Refresh dashboard data"
    >
      <RefreshCw
        className={`size-3.5 ${isPending ? "animate-spin" : ""}`}
        aria-hidden
      />
      <span className="hidden sm:inline">{isPending ? "Refreshing…" : label}</span>
    </Button>
  );
}
