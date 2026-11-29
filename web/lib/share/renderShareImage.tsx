import { readFile } from "fs/promises";
import path from "path";
import { ImageResponse } from "next/og";
import { absoluteUrl } from "@/lib/site";
import type { ShareCardContent } from "./buildCardContent";
import { SHARE_FORMAT_META, type ShareFormat } from "./types";

async function loadLogoDataUrl(): Promise<string | null> {
  try {
    const buf = await readFile(
      path.join(process.cwd(), "public", "brand", "suburb-sense-logo.png"),
    );
    return `data:image/png;base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

export async function renderShareImage(opts: {
  format: ShareFormat;
  content: ShareCardContent;
  pagePath: string;
}): Promise<ImageResponse> {
  const { width, height } = SHARE_FORMAT_META[opts.format];
  const isStory = opts.format === "story";
  const isSquare = opts.format === "instagram";
  const logo = await loadLogoDataUrl();
  const siteUrl = absoluteUrl(opts.pagePath).replace(/^https?:\/\//, "");
  const pad = isStory ? 72 : isSquare ? 64 : 56;
  const titleSize = isStory ? 64 : isSquare ? 52 : 44;
  const lineLarge = isStory ? 40 : isSquare ? 34 : 30;
  const lineNormal = isStory ? 30 : isSquare ? 26 : 22;
  const mutedSize = isStory ? 24 : 20;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: pad,
          background: "#f0ebe3",
          color: "#3d4a3f",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: isStory ? 28 : 18 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logo}
                width={isStory ? 280 : isSquare ? 220 : 200}
                height={isStory ? 66 : isSquare ? 52 : 47}
                alt=""
                style={{ objectFit: "contain" }}
              />
            ) : (
              <div
                style={{
                  display: "flex",
                  fontSize: 28,
                  fontWeight: 700,
                  color: "#5c6b4f",
                }}
              >
                Suburb Sense
              </div>
            )}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: mutedSize,
              color: "#6b7566",
              fontWeight: 600,
              textTransform: "uppercase",
              letterSpacing: 1,
            }}
          >
            {opts.content.eyebrow}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: titleSize,
              fontWeight: 700,
              lineHeight: 1.15,
              maxWidth: width - pad * 2,
            }}
          >
            {opts.content.title}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: isStory ? 16 : 10 }}>
            {opts.content.lines.map((line, i) => (
              <div
                key={`${i}-${line.text.slice(0, 24)}`}
                style={{
                  display: "flex",
                  fontSize: line.large ? lineLarge : line.muted ? mutedSize : lineNormal,
                  fontWeight: line.large ? 700 : 500,
                  color: line.muted ? "#6b7566" : "#3d4a3f",
                  lineHeight: 1.3,
                  maxWidth: width - pad * 2,
                }}
              >
                {line.text}
              </div>
            ))}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 8,
            borderTop: "2px solid #d4c9b8",
            paddingTop: isStory ? 28 : 18,
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: isStory ? 28 : 22,
              fontWeight: 600,
              color: "#5c6b4f",
            }}
          >
            {siteUrl}
          </div>
          <div style={{ display: "flex", fontSize: mutedSize - 2, color: "#6b7566" }}>
            Open data · not affiliated with NZ Police
          </div>
        </div>
      </div>
    ),
    { width, height },
  );
}
