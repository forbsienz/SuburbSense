"use client";

import { FacebookIcon, InstagramIcon } from "@/components/area/SocialIcons";
import { trackEvent } from "@/lib/analytics";
import {
  dataUrlToFile,
  openFacebookLinkShare,
  shareSuburbImage,
} from "@/lib/share/nativeShare";
import {
  areaCardSharePath,
  SHARE_CARD_META,
  type ShareCard,
} from "@/lib/share/types";
import type { AreaBrief, Meta } from "@/lib/types";
import { toPng } from "html-to-image";
import { useRef, useState } from "react";
import { ShareExportFrame } from "./ShareExportFrame";

interface SectionShareButtonProps {
  brief: AreaBrief;
  meta: Meta;
  card: ShareCard;
}

/**
 * Familiar FB / IG controls on each section.
 * Facebook → card-specific URL (OG preview). Instagram → image via system share sheet when possible.
 */
export function SectionShareButton({ brief, meta, card }: SectionShareButtonProps) {
  const [busy, setBusy] = useState<"facebook" | "instagram" | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const captureRef = useRef<HTMLDivElement>(null);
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
    try {
      const node = captureRef.current;
      if (!node) throw new Error("Share frame not ready");
      if (card === "map") {
        const deadline = Date.now() + 4000;
        while (
          node.querySelector('[data-share-map-ready="true"]') == null &&
          Date.now() < deadline
        ) {
          await new Promise((r) => setTimeout(r, 80));
        }
      }
      await new Promise((r) => requestAnimationFrame(() => r(null)));
      await new Promise((r) => setTimeout(r, 200));
      const dataUrl = await toPng(node, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: "#f0ebe3",
      });
      const file = await dataUrlToFile(
        dataUrl,
        `suburb-sense-${brief.slug}-${card}-instagram.png`,
      );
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

      if (result.ok) {
        setHint(
          result.mode === "files"
            ? "Pick Instagram in the share sheet."
            : "Shared the page link. On a phone, choose Instagram to post the graphic.",
        );
        return;
      }
      if (result.reason === "aborted") return;
      setHint("Instagram needs a phone share sheet — try this button on iPhone or Android.");
    } catch {
      setHint("Couldn’t prepare the image. Try again on your phone.");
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

      <div className="pointer-events-none fixed top-0 -left-[200vw] opacity-0" aria-hidden>
        <ShareExportFrame
          ref={captureRef}
          brief={brief}
          meta={meta}
          card={card}
          format="instagram"
        />
      </div>
    </div>
  );
}
