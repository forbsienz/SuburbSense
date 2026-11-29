import type { Meta } from "@/lib/types";
import Link from "next/link";

type LevelTransparencyProps = {
  meta: Meta;
  placeName: string;
  levelLabel: "district" | "region";
};

export function LevelTransparency({ meta, placeName, levelLabel }: LevelTransparencyProps) {
  return (
    <dl className="space-y-3 text-sm">
      <div>
        <dt className="font-medium">Current period</dt>
        <dd className="text-[var(--text-muted)]">
          {meta.current_period.start} – {meta.current_period.end}
        </dd>
      </div>
      <div>
        <dt className="font-medium">Comparison period</dt>
        <dd className="text-[var(--text-muted)]">
          {meta.prior_period.start} – {meta.prior_period.end}
        </dd>
      </div>
      <div>
        <dt className="font-medium">Population basis</dt>
        <dd className="text-[var(--text-muted)]">{meta.population_caveat}</dd>
      </div>
      <div>
        <dt className="font-medium">{levelLabel === "district" ? "District" : "Region"} boundary</dt>
        <dd className="text-[var(--text-muted)]">
          Figures for {placeName} use Territorial Authority / Regional Council aggregates from the
          same Police extracts as suburb briefs. They are not a ranking of places and hide
          neighbourhood variation.
        </dd>
      </div>
      <div>
        <dt className="font-medium">Limitations</dt>
        <dd className="text-[var(--text-muted)]">
          Reported victimisations only — not all crime is reported. Multi-year trend charts and
          time-of-day patterns are currently published at suburb level; {levelLabel} pages use
          rolling rates and mix from geography baselines.
        </dd>
      </div>
      <p className="text-xs text-[var(--text-muted)]">
        Source: NZ Police victimisation data (CC BY 4.0). Not affiliated with NZ Police or Stats
        NZ. <Link href="/methodology">Methodology</Link>
        {" · "}
        <Link href="/glossary">Glossary</Link>
      </p>
    </dl>
  );
}
