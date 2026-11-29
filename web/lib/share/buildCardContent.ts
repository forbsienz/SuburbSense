import { CRIME_TYPE_COLORS, isMainCrimeType } from "@/config/crimeTypes";
import { formatDeltaPct, formatRate, taDisplayShort } from "@/lib/compare/metrics";
import { ratioToPercentOfBaseline, relativeRateCopy } from "@/lib/format/national";
import type { AreaBrief, Meta } from "@/lib/types";
import type { ShareCard } from "./types";

export type ShareLine = { text: string; muted?: boolean; large?: boolean };

export type ShareChart =
  | { kind: "none" }
  | {
      kind: "sparkline";
      values: number[];
      startLabel?: string;
      endLabel?: string;
      unit?: string;
    }
  | {
      kind: "meters";
      items: Array<{ label: string; pctOf: number; headline: string }>;
    }
  | {
      kind: "bars";
      items: Array<{ label: string; value: number; display: string; color: string }>;
    };

export type ShareCardContent = {
  eyebrow: string;
  title: string;
  lines: ShareLine[];
  chart: ShareChart;
};

function suburbShort(brief: AreaBrief): string {
  return brief.display_name.split(",")[0]?.trim() || brief.display_name;
}

function trendValues(brief: AreaBrief): { values: number[]; start?: string; end?: string } {
  const points = brief.trend?.points ?? [];
  if (points.length < 2) return { values: [] };
  const values = points.map((p) => {
    const n = typeof p.all === "number" ? p.all : Number(p.all);
    return Number.isFinite(n) ? n : 0;
  });
  return {
    values,
    start: points[0]?.month,
    end: points[points.length - 1]?.month,
  };
}

function barColor(type: string, index: number): string {
  if (isMainCrimeType(type)) return CRIME_TYPE_COLORS[type];
  const fallback = ["#2c6a7a", "#c17f3a", "#5b4d8a", "#6b8f71", "#8b3a3a"];
  return fallback[index % fallback.length];
}

export function buildShareCardContent(
  card: ShareCard,
  brief: AreaBrief,
  meta: Meta,
): ShareCardContent {
  const suburb = suburbShort(brief);
  const through = meta.data_through;
  const rate = brief.rolling_year.rate_per_1000;
  const delta = brief.rolling_year.delta_pct;
  const conf = brief.rolling_year.confidence;
  const taShort = taDisplayShort(brief.geography.ta_name);
  const spark = trendValues(brief);

  switch (card) {
    case "finding": {
      const lines: ShareLine[] = [
        {
          text: `${formatRate(typeof rate === "number" ? rate : null)} per 1,000 residents`,
          large: true,
        },
        { text: `Rolling 12 months through ${through}`, muted: true },
      ];
      if (conf !== "low" && typeof delta === "number") {
        lines.push({ text: `${formatDeltaPct(delta, conf)} vs prior year` });
      }
      lines.push({
        text: "Reported NZ Police victimisations — not a neighbourhood verdict",
        muted: true,
      });
      return {
        eyebrow: "Suburb finding",
        title: suburb,
        lines,
        chart:
          spark.values.length > 1
            ? {
                kind: "sparkline",
                values: spark.values,
                startLabel: spark.start,
                endLabel: spark.end,
                unit: "rate / 1,000",
              }
            : { kind: "none" },
      };
    }
    case "map": {
      return {
        eyebrow: "Where this is",
        title: suburb,
        lines: [
          { text: brief.geography.ta_name, large: true },
          { text: brief.geography.region_name },
          {
            text: "Official Area Unit boundary — open the brief for the interactive map",
            muted: true,
          },
          {
            text: `Through ${through} · not a neighbourhood verdict`,
            muted: true,
          },
        ],
        chart: { kind: "none" },
      };
    }
    case "compare": {
      const lines: ShareLine[] = [
        { text: `Rate per 1,000 vs averages · through ${through}`, muted: true },
      ];
      const items: Array<{ label: string; pctOf: number; headline: string }> = [];
      const ta = brief.vs_ta?.total_ratio;
      const region = brief.vs_region?.total_ratio;
      const national = brief.vs_national?.total_ratio;
      if (typeof ta === "number") {
        const copy = relativeRateCopy(ta, taShort);
        items.push({ label: taShort, pctOf: ratioToPercentOfBaseline(ta), headline: copy.headline });
        lines.push({ text: copy.headline, large: true });
      }
      if (typeof region === "number") {
        const copy = relativeRateCopy(region, brief.geography.region_name);
        items.push({
          label: brief.geography.region_name,
          pctOf: ratioToPercentOfBaseline(region),
          headline: copy.headline,
        });
        lines.push({ text: copy.headline });
      }
      if (typeof national === "number") {
        const copy = relativeRateCopy(national, "New Zealand");
        items.push({
          label: "New Zealand",
          pctOf: ratioToPercentOfBaseline(national),
          headline: copy.headline,
        });
        lines.push({ text: copy.headline });
      }
      if (!brief.rate_comparison_reliable) {
        lines.push({
          text: "Small population — rate comparisons can mislead",
          muted: true,
        });
      }
      return {
        eyebrow: "How this suburb compares",
        title: suburb,
        lines,
        chart: items.length > 0 ? { kind: "meters", items } : { kind: "none" },
      };
    }
    case "trend": {
      const lines: ShareLine[] = [
        {
          text: `${brief.rolling_year.total.toLocaleString("en-NZ")} reported victimisations`,
          large: true,
        },
        {
          text: `${formatRate(typeof rate === "number" ? rate : null)} per 1,000 · through ${through}`,
        },
      ];
      if (conf !== "low" && typeof delta === "number") {
        lines.push({ text: `${formatDeltaPct(delta, conf)} vs prior rolling year` });
      }
      if (spark.start && spark.end) {
        lines.push({ text: `Chart: ${spark.start} → ${spark.end}`, muted: true });
      }
      return {
        eyebrow: "Rolling trend",
        title: suburb,
        lines,
        chart:
          spark.values.length > 1
            ? {
                kind: "sparkline",
                values: spark.values,
                startLabel: spark.start,
                endLabel: spark.end,
                unit: "rolling rate / 1,000",
              }
            : { kind: "none" },
      };
    }
    case "mix": {
      const byType = brief.rolling_year.by_crime_type ?? {};
      const ranked = Object.entries(byType)
        .map(([type, stats]) => ({ type, count: stats.count ?? 0 }))
        .filter((r) => r.count > 0)
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);
      const total = ranked.reduce((s, r) => s + r.count, 0) || brief.rolling_year.total || 1;
      const lines: ShareLine[] = [
        { text: `Main crime types · rolling 12 months through ${through}`, muted: true },
      ];
      const items = ranked.map((r, i) => {
        const pct = Math.round((r.count / total) * 100);
        lines.push({
          text: `${r.type}: ${r.count.toLocaleString("en-NZ")} (${pct}%)`,
          large: i === 0,
        });
        return {
          label: r.type,
          value: r.count,
          display: `${pct}%`,
          color: barColor(r.type, i),
        };
      });
      if (ranked.length === 0) {
        lines.push({ text: "No crime-type breakdown available", muted: true });
      }
      return {
        eyebrow: "Reported crime mix",
        title: suburb,
        lines,
        chart: items.length > 0 ? { kind: "bars", items } : { kind: "none" },
      };
    }
    case "patterns": {
      const byType = brief.patterns?.by_crime_type ?? {};
      // Prefer "all"-like aggregate: use the type with most day_distribution signal
      let best:
        | {
            type: string;
            days: Array<{ label: string; value: number }>;
          }
        | undefined;
      for (const [type, block] of Object.entries(byType)) {
        const days = Object.entries(block.day_distribution ?? {}).map(([label, value]) => ({
          label: label.slice(0, 3),
          value: Number(value) || 0,
        }));
        const sum = days.reduce((s, d) => s + d.value, 0);
        if (!best || sum > best.days.reduce((s, d) => s + d.value, 0)) {
          best = { type, days };
        }
      }
      const lines: ShareLine[] = [
        { text: `Peak day / time where known · through ${through}`, muted: true },
      ];
      const entries = Object.entries(byType).slice(0, 4);
      if (entries.length === 0) {
        lines.push({ text: "No time patterns available for this suburb", muted: true });
      } else {
        for (const [type, block] of entries) {
          const unknown = block.unknown_time_pct ?? 0;
          if (unknown >= 40) {
            lines.push({
              text: `${type}: time often unknown (${unknown}% missing)`,
              muted: true,
            });
          } else {
            lines.push({
              text: `${type}: ${block.peak_day}, ${block.peak_hour_band}`,
              large: lines.filter((l) => !l.muted).length === 0,
            });
          }
        }
      }
      const dayItems =
        best?.days
          .filter((d) => d.value > 0)
          .sort((a, b) => b.value - a.value)
          .slice(0, 7)
          .map((d, i) => ({
            label: d.label,
            value: d.value,
            display: String(d.value),
            color: barColor(best.type, i),
          })) ?? [];
      return {
        eyebrow: "When it happens",
        title: suburb,
        lines,
        chart: dayItems.length > 0 ? { kind: "bars", items: dayItems } : { kind: "none" },
      };
    }
  }
}
