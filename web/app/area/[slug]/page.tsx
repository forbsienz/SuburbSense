import { AreaBriefContent } from "@/components/area/AreaBriefContent";
import { JsonLd } from "@/components/seo/JsonLd";
import { getAllCrimeTypes } from "@/config/crimeTypes";
import { getAreaBrief, getMeta, getNational } from "@/lib/data";
import { areaPageTitle, buildAreaMetaDescription } from "@/lib/seo/areaMeta";
import { buildShareCardContent } from "@/lib/share/buildCardContent";
import { areaCardSharePath, isShareCard, SHARE_CARD_META } from "@/lib/share/types";
import { absoluteUrl } from "@/lib/site";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ card?: string | string[] }>;
};

function firstParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const query = await searchParams;
  const cardParam = firstParam(query.card);

  const [brief, meta] = await Promise.all([getAreaBrief(slug), getMeta().catch(() => null)]);
  if (!brief) {
    return {
      title: "Suburb not found",
      robots: { index: false, follow: false },
    };
  }

  const title = areaPageTitle(brief.display_name);
  const description = meta
    ? buildAreaMetaDescription(brief, meta)
    : `Crime and victimisation in ${brief.display_name}. Rolling rates from NZ Police reported victimisations.`;
  const path = `/area/${brief.slug}`;
  const card = cardParam && isShareCard(cardParam) ? cardParam : null;

  if (card && meta) {
    const content = buildShareCardContent(card, brief, meta);
    const cardMeta = SHARE_CARD_META[card];
    const ogTitle = `${cardMeta.label} — ${brief.display_name} | Suburb Sense`;
    const ogDescription =
      content.lines.find((l) => !l.muted)?.text ??
      content.lines[0]?.text ??
      `${cardMeta.blurb} for ${brief.display_name}.`;
    const sharePath = areaCardSharePath(brief.slug, card);
    const shareImage = `/area/${brief.slug}/share/${card}/facebook`;

    return {
      title: `${cardMeta.label} — ${brief.display_name}`,
      description: ogDescription,
      alternates: { canonical: path },
      openGraph: {
        title: ogTitle,
        description: ogDescription,
        url: sharePath,
        type: "article",
        locale: "en_NZ",
        images: [{ url: shareImage, width: 1200, height: 630 }],
      },
      twitter: {
        card: "summary_large_image",
        title: ogTitle,
        description: ogDescription,
        images: [shareImage],
      },
    };
  }

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: `${title} | Suburb Sense`,
      description,
      url: path,
      type: "article",
      locale: "en_NZ",
      images: [{ url: `/area/${brief.slug}/opengraph-image`, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | Suburb Sense`,
      description,
      images: [`/area/${brief.slug}/opengraph-image`],
    },
  };
}

export default async function AreaPage({ params }: PageProps) {
  const { slug } = await params;
  const [meta, brief, national] = await Promise.all([
    getMeta(),
    getAreaBrief(slug),
    getNational(),
  ]);

  if (!brief) {
    notFound();
  }

  const allCrimeTypes = getAllCrimeTypes(national);
  const path = `/area/${brief.slug}`;
  const title = areaPageTitle(brief.display_name);

  const datasetLd = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: `Reported crime brief — ${brief.display_name}`,
    description: `Aggregated NZ Police victimisation statistics and rates for ${brief.display_name}.`,
    url: absoluteUrl(path),
    inLanguage: "en-NZ",
    creator: {
      "@type": "Organization",
      name: "Suburb Sense",
    },
    spatialCoverage: {
      "@type": "Place",
      name: brief.display_name,
      address: {
        "@type": "PostalAddress",
        addressLocality: brief.geography.ta_name,
        addressRegion: brief.geography.region_name,
        addressCountry: "NZ",
      },
    },
    license: "https://creativecommons.org/licenses/by/4.0/",
    isAccessibleForFree: true,
  };

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: absoluteUrl("/"),
      },
      {
        "@type": "ListItem",
        position: 2,
        name: brief.geography.region_name,
        item: absoluteUrl(`/region/${brief.geography.region_slug}`),
      },
      {
        "@type": "ListItem",
        position: 3,
        name: brief.geography.ta_name,
        item: absoluteUrl(`/district/${brief.geography.ta_slug}`),
      },
      {
        "@type": "ListItem",
        position: 4,
        name: title,
        item: absoluteUrl(path),
      },
    ],
  };

  return (
    <>
      <JsonLd data={datasetLd} />
      <JsonLd data={breadcrumbLd} />
      <Suspense fallback={<div className="text-sm text-[var(--text-muted)]">Loading…</div>}>
        <AreaBriefContent brief={brief} meta={meta} allCrimeTypes={allCrimeTypes} />
      </Suspense>
    </>
  );
}
