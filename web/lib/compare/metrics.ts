import type { AreaBrief, Confidence } from "@/lib/types";

export type SuburbCompareRow = {
  slug: string;
  name: string;
  display_name: string;
  population: number;
  rate_per_1000: number | null;
  delta_pct: number | null;
  vs_ta_ratio: number | null;
  confidence: Confidence;
  rate_comparison_reliable: boolean;
};

export function briefToCompareRow(brief: AreaBrief): SuburbCompareRow {
  const rate = brief.rolling_year.rate_per_1000;
  const delta = brief.rolling_year.delta_pct;
  const vsTa = brief.vs_ta?.total_ratio;

  return {
    slug: brief.slug,
    name: brief.display_name.split(",")[0]?.trim() || brief.display_name,
    display_name: brief.display_name,
    population: brief.geography.population,
    rate_per_1000: typeof rate === "number" && Number.isFinite(rate) ? rate : null,
    delta_pct: typeof delta === "number" && Number.isFinite(delta) ? delta : null,
    vs_ta_ratio: typeof vsTa === "number" && Number.isFinite(vsTa) ? vsTa : null,
    confidence: brief.rolling_year.confidence,
    rate_comparison_reliable: brief.rate_comparison_reliable,
  };
}

export function formatRate(rate: number | null): string {
  if (rate == null) return "—";
  return rate.toFixed(1);
}

export function formatDeltaPct(delta: number | null, confidence: Confidence): string {
  if (delta == null || confidence === "low") return "—";
  if (delta === 0) return "0%";
  const sign = delta > 0 ? "+" : "";
  return `${sign}${delta.toFixed(0)}%`;
}

export function formatVsTa(ratio: number | null, reliable: boolean): string {
  if (ratio == null || !reliable) return "—";
  return `${Math.round(ratio * 100)}% of district`;
}

export function taDisplayShort(taName: string): string {
  return taName.replace(/\s+(City|District|Territory)$/i, "").trim() || taName;
}
