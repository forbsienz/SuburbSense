"use client";

import { trackEvent, type AnalyticsEvent } from "@/lib/analytics";
import { useEffect } from "react";

/** Fires a named GA event once on mount. */
export function PageViewTracker({ event }: { event: AnalyticsEvent }) {
  useEffect(() => {
    trackEvent(event);
    // Intentionally once per mount for the given event identity
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
