import type { VsBaseline } from "@/lib/format/national";
import type { GeographyBaselines, NationalBaseline } from "@/lib/types";

/** Ratio of subject rate to baseline rate (1 = equal). */
export function rateRatio(subject: number | null | undefined, baseline: number | null | undefined): number | null {
  if (subject == null || baseline == null || !Number.isFinite(subject) || !Number.isFinite(baseline)) {
    return null;
  }
  if (baseline <= 0) return null;
  return subject / baseline;
}

export function vsBaselineFromRates(
  subjectTotal: number | null | undefined,
  baselineTotal: number | null | undefined,
  subjectByType?: Record<string, number>,
  baselineByType?: Record<string, number>,
): VsBaseline | null {
  const total = rateRatio(subjectTotal, baselineTotal);
  if (total == null) return null;

  const by_crime_type: Record<string, number> = {};
  if (subjectByType && baselineByType) {
    for (const [type, rate] of Object.entries(subjectByType)) {
      const r = rateRatio(rate, baselineByType[type]);
      if (r != null) by_crime_type[type] = r;
    }
  }

  return { total_ratio: total, by_crime_type };
}

export function emptyVs(): VsBaseline {
  return { total_ratio: 1, by_crime_type: {} };
}

export type PeerRateRow = {
  slug: string;
  name: string;
  rate_per_1000: number | null;
  href: string;
};

/** Districts in a region with rates from geography.json (alphabetical). */
export function districtPeersInRegion(
  geography: GeographyBaselines,
  regionSlug: string,
): PeerRateRow[] {
  const rows: PeerRateRow[] = [];
  for (const ta of Object.values(geography.territorial_authorities)) {
    if (ta.region_slug !== regionSlug) continue;
    rows.push({
      slug: ta.slug,
      name: ta.name,
      rate_per_1000: ta.rolling_year.total_rate_per_1000 ?? null,
      href: `/district/${ta.slug}`,
    });
  }
  return rows.sort((a, b) => a.name.localeCompare(b.name, "en-NZ"));
}

export function regionPeerRows(geography: GeographyBaselines): PeerRateRow[] {
  return Object.values(geography.regions)
    .map((r) => ({
      slug: r.slug,
      name: r.name,
      rate_per_1000: r.rolling_year.total_rate_per_1000 ?? null,
      href: `/region/${r.slug}`,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "en-NZ"));
}

export function nationalRate(national: NationalBaseline): number {
  return national.rolling_year.total_rate_per_1000;
}
