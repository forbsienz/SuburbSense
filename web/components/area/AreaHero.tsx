import type { AreaBrief, Meta } from "@/lib/types";
import { areaPageTitle } from "@/lib/seo/areaMeta";
import { taDisplayShort } from "@/lib/compare/metrics";
import { GeographyLevelNav } from "@/components/geo/GeographyLevelNav";
import Link from "next/link";

interface AreaHeroProps {
  brief: AreaBrief;
  meta: Meta;
  narrative: string;
}

export function AreaHero({ brief, meta, narrative }: AreaHeroProps) {
  const title = areaPageTitle(brief.display_name);
  const taShort = taDisplayShort(brief.geography.ta_name);

  return (
    <div id="share-card-finding" className="area-hero space-y-4 scroll-mt-20">
      <Link
        href="/"
        className="text-sm font-medium text-[var(--text-muted)] no-underline hover:text-[var(--accent)]"
      >
        ← Back to search
      </Link>

      <GeographyLevelNav
        level="suburb"
        region={{
          slug: brief.geography.region_slug,
          name: brief.geography.region_name,
        }}
        district={{
          slug: brief.geography.ta_slug,
          name: brief.geography.ta_name,
        }}
        suburb={{
          slug: brief.slug,
          name: brief.display_name.split(",")[0]?.trim() || brief.display_name,
        }}
      />

      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
      <p className="text-sm text-[var(--text-muted)]">
        {brief.display_name} · Data through {meta.data_through} ·{" "}
        {meta.current_period.start} – {meta.current_period.end}
      </p>
      <p className="max-w-prose text-base leading-relaxed text-[var(--text-primary)]">
        {narrative}
      </p>
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <Link
          href={`/compare/${brief.geography.ta_slug}`}
          className="font-medium text-[var(--accent)] no-underline hover:underline"
        >
          Compare suburbs in {taShort}
        </Link>
        <Link
          href={`/district/${brief.geography.ta_slug}`}
          className="font-medium text-[var(--accent)] no-underline hover:underline"
        >
          {brief.geography.ta_name} district brief
        </Link>
        <Link
          href={`/region/${brief.geography.region_slug}`}
          className="font-medium text-[var(--accent)] no-underline hover:underline"
        >
          {brief.geography.region_name}
        </Link>
      </p>
    </div>
  );
}
