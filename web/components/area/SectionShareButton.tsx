"use client";

import { FacebookIcon, InstagramIcon } from "@/components/area/SocialIcons";
import { trackEvent } from "@/lib/analytics";
import {
  fetchShareCardPng,
  openFacebookLinkShare,
  sharePageUrl,
  shareSuburbImage,
  type ShareSuburbImageDebug,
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

/**
 * Familiar FB / IG controls on each section.
 * Facebook → card-specific URL (OG preview).
 * Instagram → server PNG via OS share sheet (image-only payload so IG appears).
 * Generic share → page URL sheet.
 */
export function SectionShareButton({ brief, meta, card }: SectionShareButtonProps) {
  const [busy, setBusy] = useState<"facebook" | "instagram" | "share" | null>(null);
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

  async function shareGeneric() {
    setBusy("share");
    setHint(null);
    try {
      const result = await sharePageUrl({
        title: `${SHARE_CARD_META[card].label} — ${brief.display_name}`,
        text: `Reported crime victimisation data for ${brief.display_name} (through ${meta.data_through}). Via Suburb Sense.`,
        pagePath: sharePath,
      });
      // #region agent log
      fetch("http://127.0.0.1:7498/ingest/0f31db01-bab5-4d89-af69-47e0d7ab872d", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Debug-Session-Id": "bd9ed4",
        },
        body: JSON.stringify({
          sessionId: "bd9ed4",
          runId: "pre-fix",
          hypothesisId: "generic",
          location: "SectionShareButton.tsx:shareGeneric",
          message: "generic share result",
          data: { card, result },
          timestamp: Date.now(),
        }),
      }).catch(() => {});
      // #endregion
      if (result.ok) {
        setHint("Pick an app from the share sheet.");
        return;
      }
      if (result.reason === "aborted") return;
      openFacebookLinkShare(sharePath);
      setHint("Opened Facebook with the page link.");
    } finally {
      setBusy(null);
    }
  }

  async function shareInstagram() {
    setBusy("instagram");
    setHint(null);
    // Object holder so TS tracks callback mutation (let+callback narrows to never).
    const debugBox: { info: ShareSuburbImageDebug | null } = { info: null };
    try {
      const file = await fetchShareCardPng({
        slug: brief.slug,
        card,
        format: "instagram",
      });

      // #region agent log
      fetch("http://127.0.0.1:7498/ingest/0f31db01-bab5-4d89-af69-47e0d7ab872d", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Debug-Session-Id": "bd9ed4",
        },
        body: JSON.stringify({
          sessionId: "bd9ed4",
          runId: "pre-fix",
          hypothesisId: "A",
          location: "SectionShareButton.tsx:shareInstagram:file",
          message: "PNG ready for IG share",
          data: {
            card,
            fileType: file.type,
            fileSize: file.size,
            ua: typeof navigator !== "undefined" ? navigator.userAgent : null,
          },
          timestamp: Date.now(),
        }),
      }).catch(() => {});
      // #endregion

      const result = await shareSuburbImage({
        file,
        title: `${SHARE_CARD_META[card].label} — ${brief.display_name}`,
        text: `Reported crime victimisation data for ${brief.display_name} (through ${meta.data_through}). Via Suburb Sense.`,
        pagePath: sharePath,
        imageOnly: true,
        onDebug: (info) => {
          debugBox.info = info;
        },
      });

      // #region agent log
      fetch("http://127.0.0.1:7498/ingest/0f31db01-bab5-4d89-af69-47e0d7ab872d", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Debug-Session-Id": "bd9ed4",
        },
        body: JSON.stringify({
          sessionId: "bd9ed4",
          runId: "pre-fix",
          hypothesisId: "B",
          location: "SectionShareButton.tsx:shareInstagram:result",
          message: "IG share finished",
          data: { card, result, debugInfo: debugBox.info },
          timestamp: Date.now(),
        }),
      }).catch(() => {});
      // #endregion

      trackEvent({
        name: "share_attempt",
        params: {
          slug: brief.slug,
          card,
          format: "instagram",
          target: "instagram",
          result: result.ok ? result.mode : result.reason,
        },
      });

      if (result.ok) {
        const path = debugBox.info?.pathTried?.join(">") ?? result.mode;
        setHint(
          result.mode === "files"
            ? `Pick Instagram in the sheet (shared image · ${path}).`
            : `Shared a link only (${path}) — Instagram needs the image share; try again on iPhone with Instagram installed.`,
        );
        return;
      }
      if (result.reason === "aborted") return;
      setHint(
        `Share unavailable (${debugBox.info?.canShareFilesOnly ? "files ok" : "no file share"}). Install Instagram and try on Safari iOS.`,
      );
    } catch {
      setHint("Couldn’t prepare the image. Try again in a moment.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex shrink-0 flex-col items-end gap-1">
      <div className="flex items-center gap-1.5">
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
          onClick={() => void shareInstagram()}
          disabled={busy !== null}
          title="Share on Instagram"
          aria-label="Share on Instagram"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#f58529] via-[#dd2a7b] to-[#8134af] text-white hover:brightness-95 disabled:opacity-60"
        >
          {busy === "instagram" ? (
            <span className="text-[10px] font-semibold">…</span>
          ) : (
            <InstagramIcon className="h-4 w-4" />
          )}
        </button>
        <button
          type="button"
          onClick={() => void shareGeneric()}
          disabled={busy !== null}
          title="Share"
          aria-label="Share"
          className="inline-flex h-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg-card)] px-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] disabled:opacity-60"
        >
          {busy === "share" ? "…" : "Share"}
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
