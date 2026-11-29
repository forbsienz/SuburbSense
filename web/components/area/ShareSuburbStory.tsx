"use client";

import { trackEvent } from "@/lib/analytics";
import {
  fetchShareCardPng,
  openFacebookLinkShare,
  shareFilesPack,
  shareSuburbImage,
} from "@/lib/share/nativeShare";
import { SHARE_CARDS, SHARE_CARD_META, type ShareCard } from "@/lib/share/types";
import type { AreaBrief, Meta } from "@/lib/types";
import { useState } from "react";

interface ShareSuburbStoryProps {
  brief: AreaBrief;
  meta: Meta;
}

export function ShareSuburbStory({ brief, meta }: ShareSuburbStoryProps) {
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const pagePath = `/area/${brief.slug}`;

  async function sharePack() {
    setBusy(true);
    setError(null);
    setHint(null);
    try {
      const files: File[] = [];
      for (const card of SHARE_CARDS) {
        files.push(
          await fetchShareCardPng({
            slug: brief.slug,
            card,
            format: "story",
          }),
        );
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
        const card = SHARE_CARDS[i] as ShareCard;
        const one = await shareSuburbImage({
          file: files[i],
          title: `${SHARE_CARD_META[card].label} — ${brief.display_name}`,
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
        await new Promise((r) => setTimeout(r, 400));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not share story");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-[var(--radius-sub)] border border-[var(--border)] bg-[var(--bg-card)] px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[var(--text-primary)]">Share suburb story</p>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Flip through section cards as Stories. On a phone, pick Instagram or Facebook from the
            share sheet; desktop may only open the page link.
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
    </div>
  );
}
