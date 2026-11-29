import type { AreaBrief, Meta } from "@/lib/types";

export function areaPageTitle(displayName: string): string {
  return `Crime and victimisation in ${displayName}`;
}

/** Meta description with a concrete rolling-year fact when available. */
export function buildAreaMetaDescription(brief: AreaBrief, meta: Meta): string {
  const { rate_per_1000: rate, delta_pct: delta, confidence } = brief.rolling_year;
  const rateText =
    typeof rate === "number" && Number.isFinite(rate)
      ? `${rate.toFixed(1)} reported victimisations per 1,000 residents over the rolling 12 months`
      : "rolling 12-month rates from NZ Police victimisation data";

  let change = "";
  if (confidence !== "low" && typeof delta === "number" && Number.isFinite(delta)) {
    if (delta === 0) change = " (little change vs the prior year)";
    else if (delta > 0) change = ` (${delta.toFixed(0)}% higher than the prior year)`;
    else change = ` (${Math.abs(delta).toFixed(0)}% lower than the prior year)`;
  }

  return (
    `Crime and victimisation in ${brief.display_name} through ${meta.data_through}: ${rateText}` +
    `${change}. Covers reported NZ Police victimisations for this Area Unit; not all crime is reported.`
  );
}
