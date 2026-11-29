"use client";

import { isShareCard, shareCardSectionId } from "@/lib/share/types";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";

/** Scroll once to the section named by ?card= when opening a share deep link. */
export function ScrollToShareCard() {
  const searchParams = useSearchParams();
  const cardParam = searchParams.get("card");

  useEffect(() => {
    if (!cardParam || !isShareCard(cardParam)) return;
    const id = shareCardSectionId(cardParam);
    const el = document.getElementById(id);
    if (!el) return;
    // Wait a tick for layout / map mount
    const t = window.setTimeout(() => {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);
    return () => window.clearTimeout(t);
  }, [cardParam]);

  return null;
}
