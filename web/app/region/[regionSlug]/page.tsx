import { PageViewTracker } from "@/components/analytics/PageViewTracker";
import { GeographicComparisons } from "@/components/compare/GeographicComparisons";
import { BaselineCrimeMix } from "@/components/geo/BaselineCrimeMix";
import { GeographyLevelNav } from "@/components/geo/GeographyLevelNav";
import { LevelAboutFigures } from "@/components/geo/LevelAboutFigures";
import { LevelSafetySection } from "@/components/geo/LevelSafetySection";
import { LevelShareStory } from "@/components/geo/LevelShareStory";
import { LevelTransparency } from "@/components/geo/LevelTransparency";
import { PageLevelShare } from "@/components/geo/PageLevelShare";
import { PeerRateTable } from "@/components/geo/PeerRateTable";
import { JsonLd } from "@/components/seo/JsonLd";
import { SectionCard } from "@/components/ui/Card";
import { formatRate } from "@/lib/compare/metrics";
import {
  getBriefAreasByRegion,
  getGeography,
  getMeta,
  getNational,
} from "@/lib/data";
import {
  districtPeersInRegion,
  emptyVs,
  vsBaselineFromRates,
} from "@/lib/geo/baselines";
import { isSafeSlug } from "@/lib/safeSlug";
import { absoluteUrl } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

type PageProps = { params: Promise<{ regionSlug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { regionSlug } = await params;
  if (!isSafeSlug(regionSlug)) {
    return { title: "Region brief", robots: { index: false } };
  }

  const [areas, meta, geography] = await Promise.all([
    getBriefAreasByRegion(regionSlug),
    getMeta().catch(() => null),
    getGeography().catch(() => null),
  ]);

  const regionName =
    geography?.regions[regionSlug]?.name ?? areas[0]?.region_name ?? null;

  if (!regionName || !meta) {
    return {
      title: "Region brief",
      robots: { index: false, follow: true },
    };
  }

  const title = `Reported victimisation in ${regionName}`;
  const description = `Qualified summary of reported NZ Police victimisations in ${regionName} through ${meta.data_through}, compared with New Zealand, with district rates. Not a safety ranking.`;
  const path = `/region/${regionSlug}`;

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: `${title} | Suburb Sense`,
      description,
      url: path,
      locale: "en_NZ",
      images: [{ url: `/region/${regionSlug}/opengraph-image`, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | Suburb Sense`,
      description,
      images: [`/region/${regionSlug}/opengraph-image`],
    },
  };
}

export default async function RegionPage({ params }: PageProps) {
  const { regionSlug } = await params;
  if (!isSafeSlug(regionSlug)) notFound();

  const [areas, meta, geography, national] = await Promise.all([
    getBriefAreasByRegion(regionSlug),
    getMeta(),
    getGeography(),
    getNational(),
  ]);

  const regionBaseline = geography.regions[regionSlug];
  const regionName = regionBaseline?.name ?? areas[0]?.region_name;
  if (!regionName || !regionBaseline) notFound();

  const regionRate = regionBaseline.rolling_year.total_rate_per_1000 ?? null;
  const nationalRate = national.rolling_year.total_rate_per_1000;
  const path = `/region/${regionSlug}`;

  const vsNational =
    vsBaselineFromRates(
      regionRate,
      nationalRate,
      regionBaseline.rolling_year.by_crime_type,
      national.rolling_year.by_crime_type,
    ) ?? emptyVs();

  const peerDistricts = districtPeersInRegion(geography, regionSlug);
  // Anchor district for level nav (first TA with a published brief, else first peer)
  const districtAnchor =
    areas[0] != null
      ? { slug: areas[0].ta_slug, name: areas[0].ta_name }
      : peerDistricts[0]
        ? { slug: peerDistricts[0].slug, name: peerDistricts[0].name }
        : null;

  if (!districtAnchor) notFound();

  let finding: string;
  if (regionRate != null) {
    const vsNzPct = nationalRate > 0 ? Math.round((regionRate / nationalRate) * 100) : null;
    if (vsNzPct != null && vsNzPct !== 100) {
      const relation = vsNzPct > 100 ? "higher than" : "lower than";
      finding = `Across ${regionName} as a whole, the rolling 12-month reported victimisation rate was ${formatRate(regionRate)} per 1,000 residents (through ${meta.data_through}) — about ${Math.abs(vsNzPct - 100)}% ${relation} the New Zealand rate of ${formatRate(nationalRate)}. Region totals hide large differences between districts and suburbs.`;
    } else {
      finding = `Across ${regionName} as a whole, the rolling 12-month reported victimisation rate was ${formatRate(regionRate)} per 1,000 residents through ${meta.data_through}, similar to the New Zealand rate (${formatRate(nationalRate)}).`;
    }
  } else {
    finding = `${regionName} has published Suburb Sense suburb briefs based on NZ Police victimisation data through ${meta.data_through}.`;
  }

  const mixTypes = regionBaseline.rolling_year.by_crime_type
    ? Object.keys(regionBaseline.rolling_year.by_crime_type)
    : undefined;

  // Distinct TAs with brief counts for the children index
  const taIndex = new Map<string, { slug: string; name: string; brief_count: number }>();
  for (const a of areas) {
    const existing = taIndex.get(a.ta_slug);
    if (existing) existing.brief_count += 1;
    else taIndex.set(a.ta_slug, { slug: a.ta_slug, name: a.ta_name, brief_count: 1 });
  }
  const taList = [...taIndex.values()].sort((a, b) => a.name.localeCompare(b.name, "en-NZ"));

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
      {
        "@type": "ListItem",
        position: 2,
        name: regionName,
        item: absoluteUrl(path),
      },
    ],
  };

  return (
    <div className="space-y-6">
      <PageViewTracker
        event={{ name: "region_view", params: { region_slug: regionSlug } }}
      />
      <JsonLd data={breadcrumbLd} />

      <header className="space-y-4">
        <Link
          href="/"
          className="text-sm font-medium text-[var(--text-muted)] no-underline hover:text-[var(--accent)]"
        >
          ← Back to search
        </Link>

        <GeographyLevelNav
          level="region"
          region={{ slug: regionSlug, name: regionName }}
          district={districtAnchor}
        />

        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Reported victimisation in {regionName}
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          Region brief · Data through {meta.data_through} · {meta.current_period.start} –{" "}
          {meta.current_period.end}
        </p>
        <p className="max-w-prose text-base leading-relaxed">{finding}</p>
      </header>

      <LevelShareStory
        pagePath={path}
        slug={regionSlug}
        placeName={regionName}
        levelLabel="region"
        dataThrough={meta.data_through}
      />

      <LevelAboutFigures meta={meta} placeName={regionName} levelLabel="region" />

      {regionRate != null && (
        <SectionCard
          title="How this compares"
          accent="compare"
          headerAction={
            <PageLevelShare
              pagePath={path}
              slug={regionSlug}
              title={`Reported victimisation in ${regionName}`}
              dataThrough={meta.data_through}
              section="compare"
            />
          }
        >
          <GeographicComparisons vsNational={vsNational} subjectNoun="region" />
          <p className="mt-4 text-sm text-[var(--text-muted)]">
            Region rolling rate: {formatRate(regionRate)} per 1,000 · National:{" "}
            {formatRate(nationalRate)} per 1,000.
          </p>
        </SectionCard>
      )}

      <SectionCard title="Districts in this region" accent="compare">
        <PeerRateTable
          title={`Territorial authorities in ${regionName}`}
          intro="Side-by-side rolling rates — alphabetical order, not a ranking of safest or most dangerous places."
          rows={peerDistricts}
        />
      </SectionCard>

      {regionBaseline.rolling_year.by_crime_type && (
        <SectionCard
          title="Reported crime mix"
          accent="neutral"
          headerAction={
            <PageLevelShare
              pagePath={path}
              slug={regionSlug}
              title={`Crime mix — ${regionName}`}
              dataThrough={meta.data_through}
              section="mix"
            />
          }
        >
          <BaselineCrimeMix
            placeName={regionName}
            byCrimeType={regionBaseline.rolling_year.by_crime_type}
          />
        </SectionCard>
      )}

      {taList.length > 0 && (
        <SectionCard title="District briefs" accent="neutral">
          <p className="mb-3 text-sm text-[var(--text-muted)]">
            Open a district brief for TA-level detail and suburb links.
          </p>
          <ul className="columns-1 gap-x-8 sm:columns-2">
            {taList.map((ta) => (
              <li key={ta.slug} className="mb-1.5 break-inside-avoid text-sm">
                <Link
                  href={`/district/${ta.slug}`}
                  className="text-[var(--accent)] no-underline hover:underline"
                >
                  {ta.name}
                </Link>
                <span className="text-[var(--text-muted)]">
                  {" "}
                  · {ta.brief_count} suburb brief{ta.brief_count === 1 ? "" : "s"}
                </span>
              </li>
            ))}
          </ul>
        </SectionCard>
      )}

      <SectionCard title="Staying safe" accent="safety">
        <LevelSafetySection
          placeName={regionName}
          levelLabel="region"
          crimeTypes={mixTypes}
        />
      </SectionCard>

      <SectionCard title="Data transparency" accent="transparency">
        <LevelTransparency meta={meta} placeName={regionName} levelLabel="region" />
      </SectionCard>
    </div>
  );
}
