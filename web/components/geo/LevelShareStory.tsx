"use client";

import { trackEvent } from "@/lib/analytics";
import { openFacebookLinkShare } from "@/lib/share/nativeShare";
import { absoluteUrl } from "@/lib/site";
import { useState } from "react";

type LevelShareStoryProps = {
  pagePath: string;
  slug: string;
  placeName: string;
  levelLabel: "district" | "region";
  dataThrough: string;
};

/** Top-of-brief share CTA for district/region (page URL; no suburb story frames). */
export function LevelShareStory({
  pagePath,
  slug,
  placeName,
  levelLabel,
  dataThrough,
}: LevelShareStoryProps) {
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState<string | null>(null);

  async function share() {
    setBusy(true);
    setHint(null);
    const url = absoluteUrl(pagePath);
    const title = `Suburb Sense — ${placeName}`;
    const text = `Reported crime victimisation summary for ${placeName} (${levelLabel}, through ${dataThrough}). Not a safety ranking. Via Suburb Sense.`;

    try {
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        await navigator.share({ title, text: `${text}\n${url}`, url });
        trackEvent({
          name: "share_attempt",
          params: {
            slug,
            card: "story",
            format: "story",
            target: "native",
            result: "url",
          },
        });
        setHint("Pick Instagram or Facebook Stories from the share sheet on your phone.");
        return;
      }
      openFacebookLinkShare(pagePath);
      trackEvent({
        name: "share_attempt",
        params: {
          slug,
          card: "story",
          format: "story",
          target: "facebook",
          result: "url",
        },
      });
      setHint("Opened Facebook with this page link.");
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      openFacebookLinkShare(pagePath);
      setHint("Opened Facebook with this page link.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-[var(--radius-sub)] border border-[var(--border)] bg-[var(--bg-card)] px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            Share this {levelLabel}
          </p>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Share the {levelLabel} summary link. On a phone, choose Instagram or Facebook from the
            system sheet.
          </p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => void share()}
          className="inline-flex min-h-11 shrink-0 items-center rounded-lg bg-[var(--accent)] px-4 text-sm font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
        >
          {busy ? "Opening…" : "Share"}
        </button>
      </div>
      {hint && <p className="mt-2 text-xs text-[var(--text-muted)]">{hint}</p>}
    </div>
  );
}
