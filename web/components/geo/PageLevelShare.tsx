"use client";

import { FacebookIcon, InstagramIcon } from "@/components/area/SocialIcons";
import { trackEvent } from "@/lib/analytics";
import { openFacebookLinkShare, sharePageUrl } from "@/lib/share/nativeShare";
import { absoluteUrl } from "@/lib/site";
import { useState } from "react";

type PageLevelShareProps = {
  pagePath: string;
  /** Analytics slug (ta slug, region slug, etc.) */
  slug: string;
  title: string;
  dataThrough: string;
  section?: string;
};

/**
 * FB / IG for district & region pages (URL share; no suburb export frames).
 */
export function PageLevelShare({
  pagePath,
  slug,
  title,
  dataThrough,
  section = "page",
}: PageLevelShareProps) {
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState<string | null>(null);

  function shareFacebook() {
    setHint(null);
    openFacebookLinkShare(pagePath);
    trackEvent({
      name: "share_attempt",
      params: {
        slug,
        card: section,
        format: "facebook",
        target: "facebook",
        result: "url",
      },
    });
  }

  async function shareInstagram() {
    setBusy(true);
    setHint(null);
    try {
      const result = await sharePageUrl({
        title,
        text: `${title} — reported victimisation summary through ${dataThrough}. Via Suburb Sense.`,
        pagePath,
      });

      trackEvent({
        name: "share_attempt",
        params: {
          slug,
          card: section,
          format: "instagram",
          target: "instagram",
          result: result.ok ? result.mode : result.reason,
        },
      });

      if (result.ok) {
        setHint("Shared the page link — pick Instagram from the sheet on your phone.");
        return;
      }
      if (result.reason === "aborted") return;
      setHint(`Copy this link on your phone to share: ${absoluteUrl(pagePath)}`);
    } catch {
      setHint("Couldn’t open the share sheet. Try Facebook, or copy the page URL.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex shrink-0 flex-col items-end gap-1">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={shareFacebook}
          disabled={busy}
          title="Share on Facebook"
          aria-label="Share on Facebook"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#1877F2] text-white hover:brightness-95 disabled:opacity-60"
        >
          <FacebookIcon className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => void shareInstagram()}
          disabled={busy}
          title="Share on Instagram"
          aria-label="Share on Instagram"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#f58529] via-[#dd2a7b] to-[#8134af] text-white hover:brightness-95 disabled:opacity-60"
        >
          {busy ? (
            <span className="text-[10px] font-semibold">…</span>
          ) : (
            <InstagramIcon className="h-4 w-4" />
          )}
        </button>
      </div>
      {hint && (
        <p className="max-w-[14rem] text-right text-[11px] leading-snug text-[var(--text-muted)]">
          {hint}
        </p>
      )}
    </div>
  );
}
