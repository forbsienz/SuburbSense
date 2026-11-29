import type {
  AreaBrief,
  AreaIndex,
  GeographyBaselines,
  Meta,
  NationalBaseline,
} from "@/lib/types";
import { isSafeSlug } from "@/lib/safeSlug";
import { readFile } from "fs/promises";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "public", "data");

async function readJson<T>(filename: string): Promise<T> {
  const filePath = path.join(DATA_DIR, filename);
  const raw = await readFile(filePath, "utf-8");
  return JSON.parse(raw) as T;
}

export async function getMeta(): Promise<Meta> {
  return readJson<Meta>("meta.json");
}

export async function getAreas(): Promise<AreaIndex[]> {
  return readJson<AreaIndex[]>("areas.json");
}

export async function getNational(): Promise<NationalBaseline> {
  return readJson<NationalBaseline>("national.json");
}

export async function getGeography(): Promise<GeographyBaselines> {
  return readJson<GeographyBaselines>("geography.json");
}

export async function getAreaBrief(slug: string): Promise<AreaBrief | null> {
  if (!isSafeSlug(slug)) return null;
  try {
    return await readJson<AreaBrief>(`briefs/${slug}.json`);
  } catch {
    return null;
  }
}

/** Load multiple briefs; skips missing or unsafe slugs. */
export async function getAreaBriefs(slugs: string[]): Promise<AreaBrief[]> {
  const results = await Promise.all(slugs.map((slug) => getAreaBrief(slug)));
  return results.filter((b): b is AreaBrief => b != null);
}

export async function getAreasByTa(taSlug: string): Promise<AreaIndex[]> {
  if (!isSafeSlug(taSlug)) return [];
  const areas = await getAreas();
  return areas
    .filter((a) => a.ta_slug === taSlug)
    .sort((a, b) => a.name.localeCompare(b.name, "en-NZ"));
}

export async function getBriefAreasByTa(taSlug: string): Promise<AreaIndex[]> {
  const areas = await getAreasByTa(taSlug);
  return areas.filter((a) => a.has_brief);
}

/** Distinct TAs that have at least `minBriefs` publishable suburb briefs. */
export async function getComparableTerritorialAuthorities(
  minBriefs = 3,
): Promise<Array<{ ta_slug: string; ta_name: string; brief_count: number; region_slug: string; region_name: string }>> {
  const areas = await getAreas();
  const byTa = new Map<
    string,
    { ta_slug: string; ta_name: string; brief_count: number; region_slug: string; region_name: string }
  >();

  for (const a of areas) {
    if (!a.has_brief) continue;
    const existing = byTa.get(a.ta_slug);
    if (existing) {
      existing.brief_count += 1;
    } else {
      byTa.set(a.ta_slug, {
        ta_slug: a.ta_slug,
        ta_name: a.ta_name,
        brief_count: 1,
        region_slug: a.region_slug,
        region_name: a.region_name,
      });
    }
  }

  return [...byTa.values()]
    .filter((t) => t.brief_count >= minBriefs)
    .sort((a, b) => a.ta_name.localeCompare(b.ta_name, "en-NZ"));
}

export async function getAreasByRegion(): Promise<
  Record<string, Record<string, AreaIndex[]>>
> {
  const areas = await getAreas();
  const grouped: Record<string, Record<string, AreaIndex[]>> = {};

  for (const area of areas) {
    if (!grouped[area.region_slug]) {
      grouped[area.region_slug] = {};
    }
    if (!grouped[area.region_slug][area.ta_slug]) {
      grouped[area.region_slug][area.ta_slug] = [];
    }
    grouped[area.region_slug][area.ta_slug].push(area);
  }

  return grouped;
}

/** Areas (with briefs) in a region, grouped by TA. */
export async function getBriefAreasByRegion(
  regionSlug: string,
): Promise<AreaIndex[]> {
  if (!isSafeSlug(regionSlug)) return [];
  const areas = await getAreas();
  return areas
    .filter((a) => a.region_slug === regionSlug && a.has_brief)
    .sort((a, b) => a.name.localeCompare(b.name, "en-NZ"));
}

/** Regions that have at least one publishable suburb brief. */
export async function getPublishedRegions(): Promise<
  Array<{ region_slug: string; region_name: string; brief_count: number; ta_count: number }>
> {
  const areas = await getAreas();
  const byRegion = new Map<
    string,
    { region_slug: string; region_name: string; brief_count: number; tas: Set<string> }
  >();

  for (const a of areas) {
    if (!a.has_brief) continue;
    const existing = byRegion.get(a.region_slug);
    if (existing) {
      existing.brief_count += 1;
      existing.tas.add(a.ta_slug);
    } else {
      byRegion.set(a.region_slug, {
        region_slug: a.region_slug,
        region_name: a.region_name,
        brief_count: 1,
        tas: new Set([a.ta_slug]),
      });
    }
  }

  return [...byRegion.values()]
    .map(({ tas, ...rest }) => ({ ...rest, ta_count: tas.size }))
    .sort((a, b) => a.region_name.localeCompare(b.region_name, "en-NZ"));
}

export { showLatestMonth } from "@/lib/area/confidence";
