"use client";

import { useMemo, useSyncExternalStore } from "react";
import { format, parseISO } from "date-fns";

const noopSubscribe = () => () => {};

/**
 * Today's date, read in the browser only. During prerendering it is null, so the
 * static shell never bakes in the build-time date.
 */
export function useToday(): Date | null {
  const iso = useSyncExternalStore(
    noopSubscribe,
    () => format(new Date(), "yyyy-MM-dd"),
    () => null,
  );
  return useMemo(() => (iso ? parseISO(iso) : null), [iso]);
}
