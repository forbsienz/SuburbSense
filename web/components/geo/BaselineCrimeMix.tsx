import {
  CRIME_TYPE_COLORS,
  isMainCrimeType,
  MAIN_CRIME_TYPES,
} from "@/config/crimeTypes";
import { CrimeMixDonut, type DonutSlice } from "@/components/charts/CrimeMixDonut";
import { formatRate } from "@/lib/compare/metrics";

type BaselineCrimeMixProps = {
  placeName: string;
  byCrimeType: Record<string, number>;
  /** Rates are per 1,000 — donut uses them as relative weights. */
};

/**
 * Crime-type mix from geography baselines (rates, not suburb counts).
 */
export function BaselineCrimeMix({ placeName, byCrimeType }: BaselineCrimeMixProps) {
  const slices: DonutSlice[] = MAIN_CRIME_TYPES.filter((t) => byCrimeType[t] != null)
    .map((type) => ({
      label: type,
      value: byCrimeType[type],
      color: isMainCrimeType(type) ? CRIME_TYPE_COLORS[type] : "#5a6578",
    }))
    .filter((s) => s.value > 0)
    .sort((a, b) => b.value - a.value);

  const totalRate = slices.reduce((sum, s) => sum + s.value, 0);

  if (slices.length === 0) {
    return (
      <p className="text-sm text-[var(--text-muted)]">
        No crime-type mix available for {placeName}.
      </p>
    );
  }

  return (
    <div>
      <p className="mb-4 text-sm text-[var(--text-muted)]">
        Share of the rolling rate by crime type in {placeName} (rates per 1,000, not counts).
        Aggregate places hide street-level variation.
      </p>
      <CrimeMixDonut
        slices={slices}
        centerValue={formatRate(totalRate)}
        centerLabel="per 1,000"
      />
      <ul className="mt-4 min-w-0 space-y-1 text-sm text-[var(--text-muted)]">
        {slices.map((s) => (
          <li key={s.label} className="flex min-w-0 items-baseline justify-between gap-3">
            <span className="min-w-0 break-words">{s.label}</span>
            <span className="shrink-0 tabular-nums text-[var(--text-primary)]">
              {formatRate(s.value)} / 1,000
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-[var(--text-muted)]">
        Showing {MAIN_CRIME_TYPES.join(", ")}. Harm/abduction is excluded from this view.
      </p>
    </div>
  );
}
