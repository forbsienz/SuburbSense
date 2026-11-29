import { BenchmarkMeter } from "@/components/compare/BenchmarkMeter";
import {
  relativeRateCopy,
  type VsBaseline,
} from "@/lib/format/national";

interface ComparisonRowProps {
  baselineLabel: string;
  baselineShort: string;
  ratio: number;
  subjectNoun: string;
  showMeter?: boolean;
  subdued?: boolean;
}

function ComparisonRow({
  baselineLabel,
  baselineShort,
  ratio,
  subjectNoun,
  showMeter = true,
  subdued = false,
}: ComparisonRowProps) {
  const { headline, detail, position } = relativeRateCopy(ratio, baselineShort, subjectNoun);

  return (
    <div className={subdued ? "card-sub" : "border-t border-[var(--border)] pt-4 first:border-0 first:pt-0"}>
      <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
        {baselineLabel}
      </p>
      <p className={`stat-value mt-1 font-semibold tracking-tight ${subdued ? "text-xl" : "text-2xl"}`}>
        {headline}
      </p>
      <p
        className={`mt-1 text-sm ${
          position === "above"
            ? "text-[var(--trend-up)]"
            : position === "below"
              ? "text-[var(--trend-down)]"
              : "text-[var(--text-muted)]"
        }`}
      >
        {detail}
      </p>
      {showMeter && (
        <div className="mt-3">
          <BenchmarkMeter ratio={ratio} baselineShort={baselineShort} />
        </div>
      )}
    </div>
  );
}

interface GeographicComparisonsProps {
  /** Omit on district/region pages that do not compare to a TA baseline. */
  vsTa?: VsBaseline | null;
  vsRegion?: VsBaseline | null;
  vsNational: VsBaseline;
  taName?: string;
  localBaselineLabel?: string;
  regionName?: string;
  crimeType?: string;
  /** suburb | district | region — used in intro and meter copy */
  subjectNoun?: string;
  rateComparisonReliable?: boolean;
  reportCount?: number;
  population?: number;
}

export function GeographicComparisons({
  vsTa,
  vsRegion,
  vsNational,
  taName,
  localBaselineLabel,
  regionName,
  crimeType,
  subjectNoun = "suburb",
  rateComparisonReliable = true,
  reportCount = 0,
  population = 0,
}: GeographicComparisonsProps) {
  const taRatio = vsTa
    ? crimeType
      ? vsTa.by_crime_type[crimeType]
      : vsTa.total_ratio
    : undefined;
  const regionRatio = vsRegion
    ? crimeType
      ? vsRegion.by_crime_type[crimeType]
      : vsRegion.total_ratio
    : undefined;
  const nationalRatio = crimeType
    ? vsNational.by_crime_type[crimeType]
    : vsNational.total_ratio;

  const subject = crimeType ? crimeType.toLowerCase() : "all reported crime";

  if (taRatio === undefined && regionRatio === undefined && nationalRatio === undefined) {
    return (
      <p className="text-sm text-[var(--text-muted)]">
        No comparison data available for {crimeType ?? "this selection"} in this area.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-[var(--text-muted)]">
        How this {subjectNoun}’s rate per 1,000 for {subject} (rolling 12 months) compares with each
        average rate. The bar’s centre is the average; left is lower, right is higher (scale
        0–200%). Not a ranking.
      </p>

      {!rateComparisonReliable && (
        <div className="card-inset text-sm">
          <p className="font-medium">Small population area ({population.toLocaleString()} residents)</p>
          <p className="mt-1 text-[var(--text-muted)]">
            This boundary has few residents but may include commercial, CBD, or institutional
            land. Crime is often recorded here without people living in the area — rates per 1,000
            can be misleading.
          </p>
          <p className="mt-2 font-medium">
            {reportCount.toLocaleString()} victimisations reported in the last 12 months.
          </p>
        </div>
      )}

      <div className="space-y-4">
        {taRatio !== undefined && taName && (
          <ComparisonRow
            baselineLabel={localBaselineLabel ?? `City / district — ${taName}`}
            baselineShort={taName}
            ratio={taRatio}
            subjectNoun={subjectNoun}
            showMeter={rateComparisonReliable}
            subdued={!rateComparisonReliable}
          />
        )}
        {regionRatio !== undefined && regionName && (
          <ComparisonRow
            baselineLabel={`Region — ${regionName}`}
            baselineShort={regionName}
            ratio={regionRatio}
            subjectNoun={subjectNoun}
            showMeter={rateComparisonReliable}
            subdued={!rateComparisonReliable}
          />
        )}
        {nationalRatio !== undefined && (
          <ComparisonRow
            baselineLabel="New Zealand"
            baselineShort="New Zealand"
            ratio={nationalRatio}
            subjectNoun={subjectNoun}
            showMeter={rateComparisonReliable}
            subdued={!rateComparisonReliable}
          />
        )}
      </div>
    </div>
  );
}
