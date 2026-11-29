import { CompareTool } from "@/components/compare/CompareTool";
import { SuburbCompareTable } from "@/components/compare/SuburbCompareTable";
import { JsonLd } from "@/components/seo/JsonLd";
import { briefToCompareRow, taDisplayShort } from "@/lib/compare/metrics";
import {
  getAreaBriefs,
  getBriefAreasByTa,
  getComparableTerritorialAuthorities,
  getMeta,
} from "@/lib/data";
import { isSafeSlug } from "@/lib/safeSlug";
import { absoluteUrl } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

type PageProps = { params: Promise<{ taSlug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { taSlug } = await params;
  if (!isSafeSlug(taSlug)) {
    return { title: "Compare suburbs", robots: { index: false } };
  }

  const areas = await getBriefAreasByTa(taSlug);
  if (areas.length < 3) {
    return {
      title: "Compare suburbs",
      robots: { index: false, follow: true },
    };
  }

  const taName = areas[0].ta_name;
  const short = taDisplayShort(taName);
  const title = `Compare suburbs in ${short}`;
  const description = `Side-by-side reported crime victimisation rates for suburbs in ${taName}. Same rolling measures — not a ranking.`;
  const path = `/compare/${taSlug}`;

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: `${title} | Suburb Sense`,
      description,
      url: path,
      locale: "en_NZ",
    },
  };
}

export default async function CompareTaPage({ params }: PageProps) {
  const { taSlug } = await params;
  if (!isSafeSlug(taSlug)) notFound();

  const [areas, meta, territorialAuthorities] = await Promise.all([
    getBriefAreasByTa(taSlug),
    getMeta(),
    getComparableTerritorialAuthorities(3),
  ]);

  if (areas.length === 0) notFound();

  const briefs = await getAreaBriefs(areas.map((a) => a.slug));
  const rows = briefs
    .map(briefToCompareRow)
    .sort((a, b) => a.name.localeCompare(b.name, "en-NZ"));

  const taName = areas[0].ta_name;
  const short = taDisplayShort(taName);
  const path = `/compare/${taSlug}`;

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
      { "@type": "ListItem", position: 2, name: "Compare", item: absoluteUrl("/compare") },
      {
        "@type": "ListItem",
        position: 3,
        name: `Compare suburbs in ${short}`,
        item: absoluteUrl(path),
      },
    ],
  };

  return (
    <div className="space-y-8">
      <JsonLd data={breadcrumbLd} />
      <header className="space-y-3">
        <p className="text-sm text-[var(--text-muted)]">
          <Link href="/compare" className="hover:underline">
            Compare
          </Link>
          {" · "}
          <Link href={`/district/${taSlug}`} className="hover:underline">
            {taName} district brief
          </Link>
          {" · "}
          <Link href={`/region/${areas[0].region_slug}`} className="hover:underline">
            {areas[0].region_name}
          </Link>
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          Compare suburbs in {short}
        </h1>
        <p className="max-w-prose text-[var(--text-muted)]">
          Rolling 12-month reported victimisation rates for {areas.length} suburbs in {taName}{" "}
          with enough data to publish (through {meta.data_through}). Sorted alphabetically — not
          a safest/most-dangerous ranking.
        </p>
      </header>

      <SuburbCompareTable rows={rows} taName={taName} />

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Choose your own set</h2>
        <p className="text-sm text-[var(--text-muted)]">
          Narrow the table to a few suburbs you care about.
        </p>
        <CompareTool
          territorialAuthorities={territorialAuthorities}
          initialTaSlug={taSlug}
          initialAreas={areas}
          initialRows={rows}
        />
      </section>
    </div>
  );
}
