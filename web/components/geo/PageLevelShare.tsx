"use client";

import { FacebookIcon } from "@/components/area/SocialIcons";
import { trackEvent } from "@/lib/analytics";
import { copyPageLink, openFacebookLinkShare, sharePageUrl } from "@/lib/share/nativeShare";
import { useState } from "react";

type PageLevelShareProps = {
  pagePath: string;
  /** Analytics slug (ta slug, region slug, etc.) */
  slug: string;
  title: string;
  dataThrough: string;
  section?: string;
};

type BusyAction = "share" | "copy" | null;

/**
 * Share controls for district & region pages (URL share; no suburb export frames).
 */
export function PageLevelShare({
  pagePath,
  slug,
  title,
  dataThrough,
  section = "page",
}: PageLevelShareProps) {
  const [busy, setBusy] = useState<BusyAction>(null);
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

  async function shareLink() {
    setBusy("share");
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
          format: "link",
          target: "native",
          result: result.ok ? result.mode : result.reason,
        },
      });

      if (result.ok) {
        setHint("Opened the share menu — pick an app if it’s installed.");
        return;
      }
      if (result.reason === "aborted") return;

      const ok = await copyPageLink(pagePath);
      setHint(ok ? "Link copied." : "Couldn’t share — try Copy link.");
    } catch {
      setHint("Couldn’t open the share menu. Try Facebook or Copy link.");
    } finally {
      setBusy(null);
    }
  }

  async function copyLink() {
    setBusy("copy");
    setHint(null);
    try {
      const ok = await copyPageLink(pagePath);
      trackEvent({
        name: "share_attempt",
        params: {
          slug,
          card: section,
          format: "link",
          target: "clipboard",
          result: ok ? "url" : "error",
        },
      });
      setHint(ok ? "Link copied." : "Couldn’t copy — try selecting the address bar.");
    } finally {
      setBusy(null);
    }
  }

  const btnClass =
    "inline-flex h-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg-card)] px-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] disabled:opacity-60";

  return (
    <div className="flex shrink-0 flex-col items-end gap-1">
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        <button
          type="button"
          onClick={shareFacebook}
          disabled={busy !== null}
          title="Share on Facebook"
          aria-label="Share on Facebook"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#1877F2] text-white hover:brightness-95 disabled:opacity-60"
        >
          <FacebookIcon className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => void shareLink()}
          disabled={busy !== null}
          title="Share link"
          aria-label="Share"
          className={btnClass}
        >
          {busy === "share" ? "…" : "Share"}
        </button>
        <button
          type="button"
          onClick={() => void copyLink()}
          disabled={busy !== null}
          title="Copy page link"
          aria-label="Copy link"
          className={btnClass}
        >
          {busy === "copy" ? "…" : "Copy link"}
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
