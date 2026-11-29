import { getAreaBrief, getMeta } from "@/lib/data";
import { buildShareCardContent } from "@/lib/share/buildCardContent";
import { renderShareImage } from "@/lib/share/renderShareImage";
import { isShareCard, isShareFormat } from "@/lib/share/types";
import { isSafeSlug } from "@/lib/safeSlug";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ slug: string; card: string; format: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const { slug, card, format } = await context.params;

  if (!isSafeSlug(slug) || !isShareCard(card) || !isShareFormat(format)) {
    return new Response("Not found", { status: 404 });
  }

  const [brief, meta] = await Promise.all([getAreaBrief(slug), getMeta()]);
  if (!brief) {
    return new Response("Suburb not found", { status: 404 });
  }

  const content = buildShareCardContent(card, brief, meta);
  const image = await renderShareImage({
    format,
    content,
    pagePath: `/area/${brief.slug}`,
  });

  // Next ImageResponse is already a Response with PNG body
  image.headers.set(
    "Cache-Control",
    "public, s-maxage=3600, stale-while-revalidate=86400",
  );
  image.headers.set(
    "Content-Disposition",
    `inline; filename="suburb-sense-${brief.slug}-${card}-${format}.png"`,
  );
  return image;
}
