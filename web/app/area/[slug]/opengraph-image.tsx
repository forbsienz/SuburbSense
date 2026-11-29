import { getAreaBrief, getMeta } from "@/lib/data";
import { formatRate } from "@/lib/compare/metrics";
import { areaPageTitle } from "@/lib/seo/areaMeta";
import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

type Props = { params: Promise<{ slug: string }> };

export default async function AreaOgImage({ params }: Props) {
  const { slug } = await params;
  const [brief, meta] = await Promise.all([
    getAreaBrief(slug),
    getMeta().catch(() => null),
  ]);

  const title = brief ? areaPageTitle(brief.display_name) : "Suburb Sense";
  const rate =
    brief && typeof brief.rolling_year.rate_per_1000 === "number"
      ? formatRate(brief.rolling_year.rate_per_1000)
      : "—";
  const through = meta?.data_through ?? "";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 64,
          background: "#f0ebe3",
          color: "#3d4a3f",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", fontSize: 28, color: "#5c6b4f", fontWeight: 600 }}>
            Suburb Sense
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 48,
              fontWeight: 700,
              lineHeight: 1.2,
              maxWidth: 1000,
            }}
          >
            {title}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
            <div style={{ display: "flex", fontSize: 36, fontWeight: 600 }}>{rate}</div>
            <div style={{ display: "flex", fontSize: 24, fontWeight: 400 }}>
              per 1,000 (rolling 12 months)
            </div>
          </div>
          {through ? (
            <div style={{ display: "flex", fontSize: 22, color: "#6b7566" }}>
              Data through {through}
            </div>
          ) : null}
          <div style={{ display: "flex", fontSize: 18, color: "#6b7566", marginTop: 8 }}>
            Reported victimisations · not a neighbourhood verdict
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
