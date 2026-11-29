export const SHARE_CARDS = ["finding", "map", "compare", "trend", "mix", "patterns"] as const;
export type ShareCard = (typeof SHARE_CARDS)[number];

export const SHARE_FORMATS = ["facebook", "instagram", "story"] as const;
export type ShareFormat = (typeof SHARE_FORMATS)[number];

export const SHARE_FORMAT_META: Record<
  ShareFormat,
  { label: string; platforms: string; width: number; height: number }
> = {
  facebook: {
    label: "Facebook post",
    platforms: "Facebook feed",
    width: 1200,
    height: 630,
  },
  instagram: {
    label: "Instagram post",
    platforms: "Instagram feed",
    width: 1080,
    height: 1080,
  },
  story: {
    label: "Story",
    platforms: "Instagram / Facebook Stories",
    width: 1080,
    height: 1920,
  },
};

export const SHARE_CARD_META: Record<ShareCard, { label: string; blurb: string }> = {
  finding: {
    label: "Headline finding",
    blurb: "Narrative + rolling year stats from the brief",
  },
  map: {
    label: "Where this is",
    blurb: "Suburb boundary outline (and nearby context)",
  },
  compare: {
    label: "How it compares",
    blurb: "Same benchmark meters as on the brief",
  },
  trend: {
    label: "Rolling trend",
    blurb: "Same trend chart as “What is the trend?”",
  },
  mix: {
    label: "Crime mix",
    blurb: "Same donut breakdown as “Reported crime mix”",
  },
  patterns: {
    label: "When it happens",
    blurb: "Same day/time bars as on the brief",
  },
};

export function isShareCard(value: string): value is ShareCard {
  return (SHARE_CARDS as readonly string[]).includes(value);
}

export function isShareFormat(value: string): value is ShareFormat {
  return (SHARE_FORMATS as readonly string[]).includes(value);
}

/** Suburb brief URL with card query for per-section Open Graph / deep links. */
export function areaCardSharePath(slug: string, card: ShareCard): string {
  return `/area/${slug}?card=${card}`;
}

/** DOM id for scrolling to a shareable section. */
export function shareCardSectionId(card: ShareCard): string {
  return `share-card-${card}`;
}
