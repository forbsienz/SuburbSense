import { ShareBoundaryMap } from "@/components/area/ShareBoundaryMap";
import { CrimeTrendChart } from "@/components/compare/CrimeTrendChart";
import { GeographicComparisons } from "@/components/compare/GeographicComparisons";
import { RollingYearStats } from "@/components/compare/RollingYearStats";
import { TimeDayPatterns } from "@/components/patterns/TimeDayPatterns";
import { SafetyBrief } from "@/components/safety/SafetyBrief";
import { formatDeltaPct, formatRate } from "@/lib/compare/metrics";
import type { ShareCard } from "@/lib/share/types";
import type { AreaBrief, Meta } from "@/lib/types";

/** Same section visuals used on the brief, composed for social export frames. */
export function ShareSectionBody({
  card,
  brief,
  meta,
  onReady,
}: {
  card: ShareCard;
  brief: AreaBrief;
  meta: Meta;
  /** Fired when async body content (e.g. map silhouette) is capture-ready. */
  onReady?: () => void;
}) {
  const rate = brief.rolling_year.rate_per_1000;
  const delta = brief.rolling_year.delta_pct;
  const conf = brief.rolling_year.confidence;
  const reportCount = brief.rolling_year.total;
  const showComparisons = Boolean(brief.vs_ta || brief.vs_region || brief.vs_national);

  switch (card) {
    case "finding":
      return (
        <div className="space-y-4">
          <p className="text-base leading-relaxed text-[var(--text-primary)]">
            {brief.comparison_narrative.rolling_year}
          </p>
          <RollingYearStats stats={brief.rolling_year} />
          <p className="text-sm text-[var(--text-muted)]">
            Data through {meta.data_through}
            {conf !== "low" && typeof delta === "number"
              ? ` · ${formatDeltaPct(delta, conf)} vs prior year`
              : ""}
            {typeof rate === "number" ? ` · ${formatRate(rate)} per 1,000` : ""}
          </p>
        </div>
      );
    case "map":
      return (
        <ShareBoundaryMap
          slug={brief.slug}
          displayName={brief.display_name}
          taName={brief.geography.ta_name}
          regionName={brief.geography.region_name}
          onReady={onReady}
        />
      );
    case "compare":
      return showComparisons ? (
        <GeographicComparisons
          vsTa={brief.vs_suburb ?? brief.vs_ta}
          vsRegion={brief.vs_region}
          vsNational={brief.vs_national}
          taName={brief.geography.ta_name}
          localBaselineLabel={`City / district — ${brief.geography.ta_name}`}
          regionName={brief.geography.region_name}
          subjectNoun="suburb"
          rateComparisonReliable={brief.rate_comparison_reliable}
          reportCount={reportCount}
          population={brief.geography.population}
        />
      ) : (
        <p className="text-sm text-[var(--text-muted)]">No comparison data for this suburb.</p>
      );
    case "trend":
      return brief.trend && brief.trend.points.length > 0 ? (
        <div className="space-y-4">
          <RollingYearStats stats={brief.rolling_year} />
          <CrimeTrendChart trend={brief.trend} />
        </div>
      ) : (
        <div className="space-y-4">
          <RollingYearStats stats={brief.rolling_year} />
          <p className="text-sm text-[var(--text-muted)]">
            Not enough history to draw the longer-term trend chart for this suburb.
          </p>
        </div>
      );
    case "mix":
      return <SafetyBrief brief={brief} />;
    case "patterns":
      return <TimeDayPatterns brief={brief} />;
  }
}
