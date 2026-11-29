"use client";

import { FacebookIcon, InstagramIcon } from "@/components/area/SocialIcons";
import { trackEvent } from "@/lib/analytics";
import {
  fetchShareCardPng,
  openFacebookLinkShare,
  shareSuburbImage,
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
 * Instagram → server-rendered PNG via OS share sheet when possible.
 */
export function SectionShareButton({ brief, meta, card }: SectionShareButtonProps) {
  const [busy, setBusy] = useState<"facebook" | "instagram" | null>(null);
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

  async function shareInstagram() {
    setBusy("instagram");
    setHint(null);
    let step = "start";
    try {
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
          hypothesisId: "server",
          location: "SectionShareButton.tsx:shareInstagram:entry",
          message: "IG share via server PNG",
          data: {
            card,
            ua: typeof navigator !== "undefined" ? navigator.userAgent : null,
          },
          timestamp: Date.now(),
        }),
      }).catch(() => {});
      // #endregion

      step = "fetchShareCardPng";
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
          hypothesisId: "server",
          location: "SectionShareButton.tsx:shareInstagram:file",
          message: "server PNG fetched",
          data: { card, fileSize: file.size, fileType: file.type },
          timestamp: Date.now(),
        }),
      }).catch(() => {});
      // #endregion

      step = "shareSuburbImage";
      const result = await shareSuburbImage({
        file,
        title: `${SHARE_CARD_META[card].label} — ${brief.display_name}`,
        text: `Reported crime victimisation data for ${brief.display_name} (through ${meta.data_through}). Via Suburb Sense.`,
        pagePath: sharePath,
      });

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
          hypothesisId: "E",
          location: "SectionShareButton.tsx:shareInstagram:result",
          message: "share result",
          data: { card, ok: result.ok, detail: result },
          timestamp: Date.now(),
        }),
      }).catch(() => {});
      // #endregion

      if (result.ok) {
        setHint(
          result.mode === "files"
            ? "Pick Instagram in the share sheet."
            : "Shared the page link. On a phone, choose Instagram to post the graphic.",
        );
        return;
      }
      if (result.reason === "aborted") return;
      setHint(
        "This browser can’t open Instagram’s share sheet. On iPhone or Android Safari/Chrome, use this button again — or open Facebook to share the page link.",
      );
    } catch (err) {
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
          hypothesisId: "server",
          location: "SectionShareButton.tsx:shareInstagram:catch",
          message: "IG share threw",
          data: {
            card,
            step,
            errName: err instanceof Error ? err.name : typeof err,
            errMessage: err instanceof Error ? err.message : String(err),
          },
          timestamp: Date.now(),
        }),
      }).catch(() => {});
      // #endregion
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
      </div>
      {hint && (
        <p className="max-w-[14rem] text-right text-[11px] leading-snug text-[var(--text-muted)]">
          {hint}
        </p>
      )}
    </div>
  );
}
