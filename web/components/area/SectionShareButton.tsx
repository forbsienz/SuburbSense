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
 * Facebook → opens Facebook sharer with card URL (direct).
 * Instagram → image file share (Story-oriented). No FB-style web sharer exists;
 * never falls back to the same URL sheet as Share.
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
          runId: "post-fix",
          hypothesisId: "H1",
          location: "SectionShareButton.tsx:shareGeneric",
          message: "generic Share = URL sheet only",
          data: { card, result, payload: "url+text" },
          timestamp: Date.now(),
        }),
      }).catch(() => {});
      // #endregion
      if (result.ok) {
        setHint("mode: url-only · Share sends the page link (not the Instagram image).");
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
          runId: "post-fix",
          hypothesisId: "H2",
          location: "SectionShareButton.tsx:shareInstagram:file",
          message: "PNG ready for IG image share (not Share URL path)",
          data: {
            card,
            fileType: file.type,
            fileSize: file.size,
            allowUrlFallback: false,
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
        allowUrlFallback: false,
        openInstagramOnFallback: true,
        onDebug: (info) => {
          debugBox.info = info;
        },
      });

      const path =
        debugBox.info?.pathTried?.join(">") ?? (result.ok ? result.mode : "n/a");
      const sameAsShare =
        result.ok && result.mode === "url"
          ? "same-as-share"
          : result.ok && result.mode === "files"
            ? "files-only"
            : result.ok && result.mode === "download-open-app"
              ? "download-open-app"
              : "failed";

      // #region agent log
      fetch("http://127.0.0.1:7498/ingest/0f31db01-bab5-4d89-af69-47e0d7ab872d", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Debug-Session-Id": "bd9ed4",
        },
        body: JSON.stringify({
          sessionId: "bd9ed4",
          runId: "post-fix",
          hypothesisId: "H2-H4",
          location: "SectionShareButton.tsx:shareInstagram:result",
          message: "IG share finished (no URL fallback)",
          data: {
            card,
            result,
            sameAsShare,
            path,
            debugInfo: debugBox.info,
          },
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
        if (result.mode === "files") {
          setHint(
            `mode: files-only · Tap Instagram in the sheet (image for Story/Post). Unlike Share (link) or Facebook (opens FB). Path: ${path}`,
          );
          return;
        }
        if (result.mode === "download-open-app") {
          setHint(
            `mode: download-open-app · Saved the image and opened Instagram. Add it from Camera Roll / paste. (Web can’t deep-link an image like Facebook’s sharer.) Path: ${path}`,
          );
          return;
        }
        // Should not happen with allowUrlFallback:false — flag if it does.
        setHint(
          `mode: url-fallback · same-as-share (unexpected). Path: ${path}`,
        );
        return;
      }
      if (result.reason === "aborted") return;
      setHint(
        `mode: unsupported · ${debugBox.info?.canShareFilesOnly ? "files ok but share failed" : "no file share on this browser"}. Install Instagram and try Safari on iPhone.`,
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
