import { briefToCompareRow, type SuburbCompareRow } from "@/lib/compare/metrics";
import { getAreaBriefs, getBriefAreasByTa } from "@/lib/data";
import { isSafeSlug } from "@/lib/safeSlug";
import { NextResponse } from "next/server";

type RouteContext = { params: Promise<{ taSlug: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { taSlug } = await context.params;
  if (!isSafeSlug(taSlug)) {
    return NextResponse.json({ error: "Invalid district" }, { status: 400 });
  }

  const areas = await getBriefAreasByTa(taSlug);
  if (areas.length === 0) {
    return NextResponse.json({ error: "No suburb briefs for this district" }, { status: 404 });
  }

  const briefs = await getAreaBriefs(areas.map((a) => a.slug));
  const rows: SuburbCompareRow[] = briefs
    .map(briefToCompareRow)
    .sort((a, b) => a.name.localeCompare(b.name, "en-NZ"));

  return NextResponse.json(
    {
      ta_slug: taSlug,
      ta_name: areas[0]?.ta_name ?? taSlug,
      areas,
      rows,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    },
  );
}
