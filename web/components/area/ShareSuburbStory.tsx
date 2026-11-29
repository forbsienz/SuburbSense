"use client";

import { trackEvent } from "@/lib/analytics";
import {
  dataUrlToFile,
  openFacebookLinkShare,
  shareFilesPack,
  shareSuburbImage,
} from "@/lib/share/nativeShare";
import { SHARE_CARDS, SHARE_CARD_META, type ShareCard } from "@/lib/share/types";
import type { AreaBrief, Meta } from "@/lib/types";
import { toPng } from "html-to-image";
import { useCallback, useRef, useState } from "react";
import { ShareExportFrame } from "./ShareExportFrame";

interface ShareSuburbStoryProps {
  brief: AreaBrief;
  meta: Meta;
}

function wait(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

export function ShareSuburbStory({ brief, meta }: ShareSuburbStoryProps) {
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [frameCard, setFrameCard] = useState<ShareCard>("finding");
  const captureRef = useRef<HTMLDivElement>(null);
  const bodyReadyRef = useRef(false);
  const pagePath = `/area/${brief.slug}`;

  const onBodyReady = useCallback(() => {
    bodyReadyRef.current = true;
  }, []);

  async function waitForBody(card: ShareCard): Promise<void> {
    if (card !== "map") {
      await wait(550);
      return;
    }
    const deadline = Date.now() + 4000;
    while (!bodyReadyRef.current && Date.now() < deadline) {
      await wait(80);
    }
    // Extra paint after silhouette mounts
    await wait(200);
  }

  async function captureFor(card: ShareCard): Promise<File> {
    bodyReadyRef.current = card !== "map";
    setFrameCard(card);
    await waitForBody(card);
    const node = captureRef.current;
    if (!node) throw new Error("Story frame not ready");
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    await wait(150);
    const dataUrl = await toPng(node, {
      cacheBust: true,
      pixelRatio: 2,
      backgroundColor: "#f0ebe3",
    });
    return dataUrlToFile(dataUrl, `suburb-sense-${brief.slug}-${card}-story.png`);
  }

  async function sharePack() {
    setBusy(true);
    setError(null);
    setHint(null);
    const previous = frameCard;
    try {
      const files: File[] = [];
      for (const next of SHARE_CARDS) {
        files.push(await captureFor(next));
      }

      const pack = await shareFilesPack({
        files,
        title: `Suburb Sense story — ${brief.display_name}`,
        text: `Reported crime victimisation story for ${brief.display_name} (through ${meta.data_through}). Via Suburb Sense.`,
        pagePath,
      });

      trackEvent({
        name: "share_attempt",
        params: {
          slug: brief.slug,
          card: "story-pack",
          format: "story",
          target: "instagram",
          result: pack.ok ? pack.mode : pack.reason,
        },
      });

      if (pack.ok) {
        setHint("Pick Instagram or Facebook Stories and add the frames in order.");
        return;
      }
      if (pack.reason === "aborted") return;

      setHint("Sharing story frames one at a time — choose Stories for each.");
      for (let i = 0; i < files.length; i++) {
        setFrameCard(SHARE_CARDS[i]);
        const one = await shareSuburbImage({
          file: files[i],
          title: `${SHARE_CARD_META[SHARE_CARDS[i]].label} — ${brief.display_name}`,
          text: `Suburb Sense story frame for ${brief.display_name}.`,
          pagePath,
        });
        if (!one.ok && one.reason === "aborted") break;
        if (!one.ok && one.reason === "unsupported") {
          openFacebookLinkShare(pagePath);
          setHint(
            "This device can’t share story images from the browser. Opened Facebook with the suburb link — try Stories on your phone.",
          );
          break;
        }
        await wait(400);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not share story");
    } finally {
      setFrameCard(previous);
      setBusy(false);
    }
  }

  return (
    <div className="rounded-[var(--radius-sub)] border border-[var(--border)] bg-[var(--bg-card)] px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[var(--text-primary)]">Share suburb story</p>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Flip through all section cards as Stories (including the map). On a phone, pick
            Instagram or Facebook from the share sheet; desktop may only open the page link.
          </p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => void sharePack()}
          className="inline-flex min-h-11 shrink-0 items-center rounded-lg bg-[var(--accent)] px-4 text-sm font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
        >
          {busy ? "Preparing…" : "Share story"}
        </button>
      </div>
      {hint && <p className="mt-2 text-xs text-[var(--text-muted)]">{hint}</p>}
      {error && <p className="mt-2 text-xs text-[var(--benchmark-warm-deep)]">{error}</p>}

      <div className="pointer-events-none fixed top-0 -left-[200vw] opacity-0" aria-hidden>
        <ShareExportFrame
          key={frameCard}
          ref={captureRef}
          brief={brief}
          meta={meta}
          card={frameCard}
          format="story"
          storyIndex={SHARE_CARDS.indexOf(frameCard)}
          storyTotal={SHARE_CARDS.length}
          onBodyReady={onBodyReady}
        />
      </div>
    </div>
  );
}
