"use client";

import type { BoundaryCollection } from "@/lib/map/types";
import { useEffect, useMemo, useState } from "react";

type ShareBoundaryMapProps = {
  slug: string;
  displayName: string;
  taName: string;
  regionName: string;
  /** Called once the silhouette (or error) is ready to capture. */
  onReady?: () => void;
};

type Ring = number[][];

function flattenRings(collection: BoundaryCollection | null): Ring[] {
  if (!collection) return [];
  const rings: Ring[] = [];
  for (const feature of collection.features) {
    const geom = feature.geometry;
    if (geom.type === "Polygon") {
      for (const ring of geom.coordinates) rings.push(ring as Ring);
    } else if (geom.type === "MultiPolygon") {
      for (const poly of geom.coordinates) {
        for (const ring of poly) rings.push(ring as Ring);
      }
    }
  }
  return rings;
}

function boundsOf(rings: Ring[]): [number, number, number, number] | null {
  let minLon = Infinity;
  let minLat = Infinity;
  let maxLon = -Infinity;
  let maxLat = -Infinity;
  for (const ring of rings) {
    for (const [lon, lat] of ring) {
      if (!Number.isFinite(lon) || !Number.isFinite(lat)) continue;
      minLon = Math.min(minLon, lon);
      minLat = Math.min(minLat, lat);
      maxLon = Math.max(maxLon, lon);
      maxLat = Math.max(maxLat, lat);
    }
  }
  if (!Number.isFinite(minLon)) return null;
  return [minLon, minLat, maxLon, maxLat];
}

function ringToPath(
  ring: Ring,
  bbox: [number, number, number, number],
  width: number,
  height: number,
  pad: number,
): string {
  const [minLon, minLat, maxLon, maxLat] = bbox;
  const spanLon = Math.max(maxLon - minLon, 1e-9);
  const spanLat = Math.max(maxLat - minLat, 1e-9);
  const innerW = width - pad * 2;
  const innerH = height - pad * 2;
  const scale = Math.min(innerW / spanLon, innerH / spanLat);
  const ox = pad + (innerW - spanLon * scale) / 2;
  const oy = pad + (innerH - spanLat * scale) / 2;

  return ring
    .map(([lon, lat], i) => {
      const x = ox + (lon - minLon) * scale;
      // SVG y grows down; geographic lat grows up
      const y = oy + (maxLat - lat) * scale;
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ")
    .concat(" Z");
}

/**
 * Static boundary silhouette for share/story capture (WebGL maps don’t rasterise reliably).
 */
export function ShareBoundaryMap({
  slug,
  displayName,
  taName,
  regionName,
  onReady,
}: ShareBoundaryMapProps) {
  const [selfFc, setSelfFc] = useState<BoundaryCollection | null>(null);
  const [nearFc, setNearFc] = useState<BoundaryCollection | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setDone(false);
    setError(null);

    async function load() {
      try {
        const [selfRes, nearRes] = await Promise.all([
          fetch(`/api/boundary/suburbs?slug=${encodeURIComponent(slug)}&scope=self`),
          fetch(`/api/boundary/suburbs?slug=${encodeURIComponent(slug)}&scope=nearby`),
        ]);
        const selfData = (await selfRes.json()) as BoundaryCollection & { error?: string };
        const nearData = (await nearRes.json()) as BoundaryCollection & { error?: string };
        if (!selfRes.ok) throw new Error(selfData.error ?? "Boundary unavailable");
        if (cancelled) return;
        setSelfFc(selfData);
        setNearFc(nearRes.ok ? nearData : null);
      } catch (e) {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : "Could not load boundary");
        setSelfFc(null);
        setNearFc(null);
      } finally {
        if (!cancelled) setDone(true);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    if (done) onReady?.();
  }, [done, onReady]);

  const { nearPaths, selfPaths, viewW, viewH } = useMemo(() => {
    const viewW = 900;
    const viewH = 900;
    const selfRings = flattenRings(selfFc);
    const nearRings = flattenRings(nearFc).filter((ring) => {
      // Drop rings that match self roughly by skipping exact duplicates is hard;
      // draw nearby under self instead.
      return ring.length > 0;
    });
    const bbox = boundsOf([...nearRings, ...selfRings]) ?? boundsOf(selfRings);
    if (!bbox) {
      return { nearPaths: [] as string[], selfPaths: [] as string[], viewW, viewH };
    }
    // Expand bbox slightly
    const padFrac = 0.08;
    const [minLon, minLat, maxLon, maxLat] = bbox;
    const expanded: [number, number, number, number] = [
      minLon - (maxLon - minLon) * padFrac,
      minLat - (maxLat - minLat) * padFrac,
      maxLon + (maxLon - minLon) * padFrac,
      maxLat + (maxLat - minLat) * padFrac,
    ];
    const pad = 24;
    return {
      viewW,
      viewH,
      nearPaths: nearRings.map((r) => ringToPath(r, expanded, viewW, viewH, pad)),
      selfPaths: selfRings.map((r) => ringToPath(r, expanded, viewW, viewH, pad)),
    };
  }, [selfFc, nearFc]);

  return (
    <div
      className="flex h-full flex-col"
      data-share-map-ready={done ? "true" : "false"}
    >
      <p className="text-sm text-[var(--text-muted)]">
        Official Area Unit boundary for {displayName}
        {taName ? ` · ${taName}` : ""}
        {regionName ? ` · ${regionName}` : ""}.
      </p>

      {error && (
        <p className="mt-4 text-sm text-[var(--text-muted)]">
          Map outline unavailable ({error}). Open the suburb brief for the interactive map.
        </p>
      )}

      {!error && (
        <div className="mt-3 min-h-0 flex-1 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg-card)]">
          <svg
            viewBox={`0 0 ${viewW} ${viewH}`}
            className="h-full w-full"
            role="img"
            aria-label={`Map outline of ${displayName}`}
          >
            <rect width={viewW} height={viewH} fill="#f7f3ec" />
            {nearPaths.map((d, i) => (
              <path
                key={`n-${i}`}
                d={d}
                fill="#d9e0d4"
                stroke="#9aab90"
                strokeWidth={2}
                opacity={0.85}
              />
            ))}
            {selfPaths.map((d, i) => (
              <path
                key={`s-${i}`}
                d={d}
                fill="var(--mint-bg, #dce8d8)"
                stroke="var(--accent, #3d6b4f)"
                strokeWidth={5}
              />
            ))}
          </svg>
        </div>
      )}

      <p className="mt-3 text-xs text-[var(--text-muted)]">
        Neighbours shown in light green for context. Boundaries may differ from everyday suburb
        names.
      </p>
    </div>
  );
}
