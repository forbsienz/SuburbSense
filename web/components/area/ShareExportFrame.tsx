import { SHARE_CARD_META, SHARE_FORMAT_META, type ShareCard, type ShareFormat } from "@/lib/share/types";
import { absoluteUrl } from "@/lib/site";
import type { AreaBrief, Meta } from "@/lib/types";
import { forwardRef } from "react";
import { ShareSectionBody } from "./ShareSectionBodies";

type ShareExportFrameProps = {
  brief: AreaBrief;
  meta: Meta;
  card: ShareCard;
  format: ShareFormat;
  /** Story progress: which frame index / total for the top segments */
  storyIndex?: number;
  storyTotal?: number;
  onBodyReady?: () => void;
};

export const ShareExportFrame = forwardRef<HTMLDivElement, ShareExportFrameProps>(
  function ShareExportFrame(
    { brief, meta, card, format, storyIndex, storyTotal, onBodyReady },
    ref,
  ) {
    const { width, height } = SHARE_FORMAT_META[format];
    const isStory = format === "story";
    const pageUrl = absoluteUrl(`/area/${brief.slug}`).replace(/^https?:\/\//, "");
    const cardMeta = SHARE_CARD_META[card];

    return (
      <div
        ref={ref}
        className="share-export-frame flex flex-col overflow-hidden bg-[var(--bg-page)] text-[var(--text-primary)]"
        style={{
          width,
          height,
          padding: isStory ? 48 : 36,
          boxSizing: "border-box",
        }}
      >
        {isStory && typeof storyIndex === "number" && storyTotal && storyTotal > 0 && (
          <div className="mb-4 flex gap-1.5">
            {Array.from({ length: storyTotal }, (_, i) => (
              <div
                key={i}
                className="h-1 flex-1 rounded-full bg-[var(--border)]"
                style={{
                  background:
                    i <= storyIndex ? "var(--accent)" : "var(--border)",
                }}
              />
            ))}
          </div>
        )}

        <div className="flex shrink-0 items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/suburb-sense-logo.png"
            alt="Suburb Sense"
            width={isStory ? 240 : 180}
            height={isStory ? 56 : 42}
            className="h-auto object-contain"
            style={{ width: isStory ? 240 : 180 }}
            crossOrigin="anonymous"
          />
        </div>

        <p className="mt-4 shrink-0 text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
          {cardMeta.label}
        </p>
        <h1
          className={`shrink-0 font-semibold tracking-tight text-[var(--text-primary)] ${
            isStory ? "mt-2 text-4xl" : "mt-1 text-2xl"
          }`}
        >
          {brief.display_name}
        </h1>
        <p className="mt-1 shrink-0 text-sm text-[var(--text-muted)]">
          Through {meta.data_through} · {meta.current_period.start} – {meta.current_period.end}
        </p>

        <div className="mt-4 min-h-0 flex-1 overflow-hidden">
          <ShareSectionBody
            card={card}
            brief={brief}
            meta={meta}
            onReady={onBodyReady}
          />
        </div>

        <div className="mt-4 shrink-0 border-t border-[var(--border)] pt-3">
          <p className="text-sm font-semibold text-[var(--accent)]">{pageUrl}</p>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Open data · not affiliated with NZ Police · not a neighbourhood verdict
          </p>
        </div>
      </div>
    );
  },
);
