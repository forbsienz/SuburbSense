"use client";

import { FacebookIcon } from "@/components/area/SocialIcons";
import { trackEvent } from "@/lib/analytics";
import {
  copyPageLink,
  fetchShareCardPng,
  openFacebookLinkShare,
  shareSuburbImage,
  triggerImageDownload,
} from "@/lib/share/nativeShare";
import {
  areaCardSharePath,
  SHARE_CARD_META,
  type ShareCard,
} from "@/lib/share/types";
import type { AreaBrief, Meta } from "@/lib/types";
import { useState } from "react";

interface SectionShareButtonProps {
  brief: AreaBrief;
  meta: Meta;
  card: ShareCard;
}

type BusyAction = "share" | "download" | "copy" | null;

/**
 * Per-section share controls.
 * Share card → PNG via the OS share sheet (apps like Instagram appear if installed).
 * Download / Copy link are reliable fallbacks. Facebook uses the web sharer URL.
 */
export function SectionShareButton({ brief, meta, card }: SectionShareButtonProps) {
  const [busy, setBusy] = useState<BusyAction>(null);
  const [hint, setHint] = useState<string | null>(null);
  const sharePath = areaCardSharePath(brief.slug, card);

  function shareFacebook() {
    setHint(null);
    openFacebookLinkShare(sharePath);
    trackEvent({
      name: "share_attempt",
      params: {
        slug: brief.slug,
        card,
        format: "facebook",
        target: "facebook",
        result: "url",
      },
    });
  }

  async function shareCard() {
    setBusy("share");
    setHint(null);
    try {
      const file = await fetchShareCardPng({
        slug: brief.slug,
        card,
        format: "instagram",
      });

      const result = await shareSuburbImage({
        file,
        title: `${SHARE_CARD_META[card].label} — ${brief.display_name}`,
        text: `Reported crime victimisation data for ${brief.display_name} (through ${meta.data_through}). Via Suburb Sense.`,
        pagePath: sharePath,
        imageOnly: true,
        allowUrlFallback: false,
      });

      trackEvent({
        name: "share_attempt",
        params: {
          slug: brief.slug,
          card,
          format: "instagram",
          target: "native",
          result: result.ok ? result.mode : result.reason,
        },
      });

      if (result.ok) {
        setHint("Opened the share menu — pick an app if it’s installed.");
        return;
      }
      if (result.reason === "aborted") return;

      triggerImageDownload(file);
      setHint("Share isn’t available here — downloaded the image instead.");
    } catch {
      setHint("Couldn’t prepare the image. Try Download or Copy link.");
    } finally {
      setBusy(null);
    }
  }

  async function downloadImage() {
    setBusy("download");
    setHint(null);
    try {
      const file = await fetchShareCardPng({
        slug: brief.slug,
        card,
        format: "instagram",
      });
      triggerImageDownload(file);
      trackEvent({
        name: "share_attempt",
        params: {
          slug: brief.slug,
          card,
          format: "instagram",
          target: "download",
          result: "download",
        },
      });
      setHint("Image downloaded.");
    } catch {
      setHint("Couldn’t download the image. Try again in a moment.");
    } finally {
      setBusy(null);
    }
  }

  async function copyLink() {
    setBusy("copy");
    setHint(null);
    try {
      const ok = await copyPageLink(sharePath);
      trackEvent({
        name: "share_attempt",
        params: {
          slug: brief.slug,
          card,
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
          onClick={() => void shareCard()}
          disabled={busy !== null}
          title="Share card image"
          aria-label="Share card"
          className={btnClass}
        >
          {busy === "share" ? "…" : "Share card"}
        </button>
        <button
          type="button"
          onClick={() => void downloadImage()}
          disabled={busy !== null}
          title="Download card image"
          aria-label="Download image"
          className={btnClass}
        >
          {busy === "download" ? "…" : "Download"}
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
        <p className="max-w-[16rem] text-right text-[11px] leading-snug text-[var(--text-muted)]">
          {hint}
        </p>
      )}
    </div>
  );
}
