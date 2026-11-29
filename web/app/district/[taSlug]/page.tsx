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
import { formatRate, taDisplayShort } from "@/lib/compare/metrics";
import {
  getBriefAreasByTa,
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

type PageProps = { params: Promise<{ taSlug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { taSlug } = await params;
  if (!isSafeSlug(taSlug)) {
    return { title: "District brief", robots: { index: false } };
  }

  const [areas, meta] = await Promise.all([
    getBriefAreasByTa(taSlug),
    getMeta().catch(() => null),
  ]);

  if (areas.length === 0 || !meta) {
    return {
      title: "District brief",
      robots: { index: false, follow: true },
    };
  }

  const taName = areas[0].ta_name;
  const title = `Reported victimisation in ${taName}`;
  const description = `Qualified summary of reported NZ Police victimisations in ${taName} through ${meta.data_through}, compared with the region and New Zealand. Not a safety ranking.`;
  const path = `/district/${taSlug}`;

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: `${title} | Suburb Sense`,
      description,
      url: path,
      locale: "en_NZ",
      images: [{ url: `/district/${taSlug}/opengraph-image`, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | Suburb Sense`,
      description,
      images: [`/district/${taSlug}/opengraph-image`],
    },
  };
}

export default async function DistrictPage({ params }: PageProps) {
  const { taSlug } = await params;
  if (!isSafeSlug(taSlug)) notFound();

  const [areas, meta, geography, national] = await Promise.all([
    getBriefAreasByTa(taSlug),
    getMeta(),
    getGeography(),
    getNational(),
  ]);

  if (areas.length === 0) notFound();

  const taName = areas[0].ta_name;
  const regionName = areas[0].region_name;
  const regionSlug = areas[0].region_slug;
  const short = taDisplayShort(taName);
  const taBaseline = geography.territorial_authorities[taSlug];
  const regionBaseline = geography.regions[regionSlug];
  const taRate = taBaseline?.rolling_year.total_rate_per_1000 ?? null;
  const regionRate = regionBaseline?.rolling_year.total_rate_per_1000 ?? null;
  const nationalRate = national.rolling_year.total_rate_per_1000;
  const path = `/district/${taSlug}`;

  const vsRegion =
    vsBaselineFromRates(
      taRate,
      regionRate,
      taBaseline?.rolling_year.by_crime_type,
      regionBaseline?.rolling_year.by_crime_type,
    ) ?? emptyVs();
  const vsNational =
    vsBaselineFromRates(
      taRate,
      nationalRate,
      taBaseline?.rolling_year.by_crime_type,
      national.rolling_year.by_crime_type,
    ) ?? emptyVs();

  let finding: string;
  if (taRate != null && regionRate != null) {
    const vsRegionPct = regionRate > 0 ? Math.round((taRate / regionRate) * 100) : null;
    if (vsRegionPct != null && vsRegionPct !== 100) {
      const relation = vsRegionPct > 100 ? "higher than" : "lower than";
      finding = `Across ${taName} as a whole, the rolling 12-month reported victimisation rate was ${formatRate(taRate)} per 1,000 residents (through ${meta.data_through}) — about ${Math.abs(vsRegionPct - 100)}% ${relation} the ${regionName} rate of ${formatRate(regionRate)}. This is not a ranking of suburbs.`;
    } else {
      finding = `Across ${taName} as a whole, the rolling 12-month reported victimisation rate was ${formatRate(taRate)} per 1,000 residents through ${meta.data_through}, similar to the ${regionName} rate (${formatRate(regionRate)}).`;
    }
  } else if (taRate != null) {
    finding = `Across ${taName} as a whole, the rolling 12-month reported victimisation rate was ${formatRate(taRate)} per 1,000 residents through ${meta.data_through}.`;
  } else {
    finding = `${areas.length} suburbs in ${taName} currently have published Suburb Sense briefs based on NZ Police victimisation data through ${meta.data_through}.`;
  }

  const peerDistricts = districtPeersInRegion(geography, regionSlug);
  const suburbList = areas.slice().sort((a, b) => a.name.localeCompare(b.name, "en-NZ"));
  const mixTypes = taBaseline?.rolling_year.by_crime_type
    ? Object.keys(taBaseline.rolling_year.by_crime_type)
    : undefined;

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
      {
        "@type": "ListItem",
        position: 2,
        name: regionName,
        item: absoluteUrl(`/region/${regionSlug}`),
      },
      {
        "@type": "ListItem",
        position: 3,
        name: taName,
        item: absoluteUrl(path),
      },
    ],
  };

  return (
    <div className="space-y-6">
      <PageViewTracker event={{ name: "district_view", params: { ta_slug: taSlug } }} />
      <JsonLd data={breadcrumbLd} />

      <header className="space-y-4">
        <Link
          href="/"
          className="text-sm font-medium text-[var(--text-muted)] no-underline hover:text-[var(--accent)]"
        >
          ← Back to search
        </Link>

        <GeographyLevelNav
          level="district"
          region={{ slug: regionSlug, name: regionName }}
          district={{ slug: taSlug, name: taName }}
        />

        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Reported victimisation in {taName}
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          District brief · Data through {meta.data_through} · {meta.current_period.start} –{" "}
          {meta.current_period.end}
        </p>
        <p className="max-w-prose text-base leading-relaxed">{finding}</p>
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <Link
            href={`/compare/${taSlug}`}
            className="font-medium text-[var(--accent)] no-underline hover:underline"
          >
            Compare suburbs in {short}
          </Link>
          <Link
            href={`/region/${regionSlug}`}
            className="font-medium text-[var(--accent)] no-underline hover:underline"
          >
            {regionName} region brief
          </Link>
        </p>
      </header>

      <LevelShareStory
        pagePath={path}
        slug={taSlug}
        placeName={taName}
        levelLabel="district"
        dataThrough={meta.data_through}
      />

      <LevelAboutFigures meta={meta} placeName={taName} levelLabel="district" />

      {taRate != null && (
        <SectionCard
          title="How this compares"
          accent="compare"
          headerAction={
            <PageLevelShare
              pagePath={path}
              slug={taSlug}
              title={`Reported victimisation in ${taName}`}
              dataThrough={meta.data_through}
              section="compare"
            />
          }
        >
          <GeographicComparisons
            vsRegion={regionRate != null ? vsRegion : null}
            vsNational={vsNational}
            regionName={regionName}
            subjectNoun="district"
          />
          <p className="mt-4 text-sm text-[var(--text-muted)]">
            District rolling rate: {formatRate(taRate)} per 1,000 · National:{" "}
            {formatRate(nationalRate)} per 1,000.
          </p>
        </SectionCard>
      )}

      {peerDistricts.length > 1 && (
        <SectionCard title="Districts in this region" accent="compare">
          <PeerRateTable
            title={`Territorial authorities in ${regionName}`}
            intro="Side-by-side rolling rates for districts in the same region — alphabetical, not a safest list."
            rows={peerDistricts}
            highlightSlug={taSlug}
          />
        </SectionCard>
      )}

      {taBaseline?.rolling_year.by_crime_type && (
        <SectionCard
          title="Reported crime mix"
          accent="neutral"
          headerAction={
            <PageLevelShare
              pagePath={path}
              slug={taSlug}
              title={`Crime mix — ${taName}`}
              dataThrough={meta.data_through}
              section="mix"
            />
          }
        >
          <BaselineCrimeMix
            placeName={taName}
            byCrimeType={taBaseline.rolling_year.by_crime_type}
          />
        </SectionCard>
      )}

      <SectionCard title={`Suburb briefs in ${short}`} accent="neutral">
        <p className="mb-3 text-sm text-[var(--text-muted)]">
          Open a suburb brief for local detail, or{" "}
          <Link href={`/compare/${taSlug}`} className="text-[var(--accent)] hover:underline">
            compare suburbs in {short}
          </Link>
          .
        </p>
        <ul className="columns-1 gap-x-8 sm:columns-2 md:columns-3">
          {suburbList.map((a) => (
            <li key={a.slug} className="mb-1.5 break-inside-avoid text-sm">
              <Link
                href={`/area/${a.slug}`}
                className="text-[var(--accent)] no-underline hover:underline"
              >
                {a.name}
              </Link>
            </li>
          ))}
        </ul>
      </SectionCard>

      <SectionCard title="Staying safe" accent="safety">
        <LevelSafetySection
          placeName={taName}
          levelLabel="district"
          crimeTypes={mixTypes}
        />
      </SectionCard>

      <SectionCard title="Data transparency" accent="transparency">
        <LevelTransparency meta={meta} placeName={taName} levelLabel="district" />
      </SectionCard>
    </div>
  );
}
