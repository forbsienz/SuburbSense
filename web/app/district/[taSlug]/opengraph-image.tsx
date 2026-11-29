import { formatRate, taDisplayShort } from "@/lib/compare/metrics";
import { getBriefAreasByTa, getGeography, getMeta } from "@/lib/data";
import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

type Props = { params: Promise<{ taSlug: string }> };

export default async function DistrictOgImage({ params }: Props) {
  const { taSlug } = await params;
  const [areas, meta, geography] = await Promise.all([
    getBriefAreasByTa(taSlug),
    getMeta().catch(() => null),
    getGeography().catch(() => null),
  ]);

  const taName = areas[0]?.ta_name ?? taSlug;
  const short = taDisplayShort(taName);
  const rate = geography?.territorial_authorities[taSlug]?.rolling_year.total_rate_per_1000;
  const rateText = typeof rate === "number" ? formatRate(rate) : "—";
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
            {`Reported victimisation in ${short}`}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
            <div style={{ display: "flex", fontSize: 36, fontWeight: 600 }}>{rateText}</div>
            <div style={{ display: "flex", fontSize: 24, fontWeight: 400 }}>
              per 1,000 (district rolling rate)
            </div>
          </div>
          {through ? (
            <div style={{ display: "flex", fontSize: 22, color: "#6b7566" }}>
              Data through {through}
            </div>
          ) : null}
          <div style={{ display: "flex", fontSize: 18, color: "#6b7566", marginTop: 8 }}>
            Period summary · not a safety ranking
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
