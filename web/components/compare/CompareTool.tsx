"use client";

import { SuburbCompareTable } from "@/components/compare/SuburbCompareTable";
import { trackEvent } from "@/lib/analytics";
import { taDisplayShort, type SuburbCompareRow } from "@/lib/compare/metrics";
import type { AreaIndex } from "@/lib/types";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type TaOption = {
  ta_slug: string;
  ta_name: string;
  brief_count: number;
};

interface CompareToolProps {
  territorialAuthorities: TaOption[];
  initialTaSlug?: string;
  initialAreas?: AreaIndex[];
  initialRows?: SuburbCompareRow[];
}

const MAX_SELECT = 4;

export function CompareTool({
  territorialAuthorities,
  initialTaSlug,
  initialAreas = [],
  initialRows = [],
}: CompareToolProps) {
  const [taSlug, setTaSlug] = useState(initialTaSlug ?? "");
  const [areas, setAreas] = useState<AreaIndex[]>(initialAreas);
  const [rowsAll, setRowsAll] = useState<SuburbCompareRow[]>(initialRows);
  const [selected, setSelected] = useState<string[]>(() =>
    initialRows.slice(0, MAX_SELECT).map((r) => r.slug),
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    trackEvent({ name: "compare_view", params: { ta_slug: taSlug || undefined } });
  }, [taSlug]);

  useEffect(() => {
    if (!taSlug) return;
    if (initialTaSlug === taSlug && initialRows.length > 0) return;

    let cancelled = false;
    setLoading(true);
    setError(null);
    setSelected([]);
    setRowsAll([]);

    fetch(`/api/compare/${taSlug}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Could not load suburbs for this district.");
        return res.json() as Promise<{
          areas: AreaIndex[];
          rows: SuburbCompareRow[];
          ta_name: string;
        }>;
      })
      .then((data) => {
        if (cancelled) return;
        setAreas(data.areas);
        setRowsAll(data.rows);
        setSelected(data.rows.slice(0, Math.min(3, MAX_SELECT)).map((r) => r.slug));
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [taSlug, initialTaSlug, initialRows.length]);

  const taName =
    territorialAuthorities.find((t) => t.ta_slug === taSlug)?.ta_name ??
    areas[0]?.ta_name ??
    "District";

  const rows = useMemo(() => {
    const bySlug = new Map(rowsAll.map((r) => [r.slug, r]));
    return selected.map((slug) => bySlug.get(slug)).filter((r): r is SuburbCompareRow => r != null);
  }, [rowsAll, selected]);

  function toggleSlug(slug: string) {
    setSelected((prev) => {
      if (prev.includes(slug)) return prev.filter((s) => s !== slug);
      if (prev.length >= MAX_SELECT) return prev;
      return [...prev, slug];
    });
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="font-medium">City / district</span>
          <select
            className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-3 py-2.5"
            value={taSlug}
            onChange={(e) => setTaSlug(e.target.value)}
          >
            <option value="">Select a district…</option>
            {territorialAuthorities.map((t) => (
              <option key={t.ta_slug} value={t.ta_slug}>
                {t.ta_name} ({t.brief_count})
              </option>
            ))}
          </select>
        </label>
      </div>

      {taSlug && (
        <p className="text-sm text-[var(--text-muted)]">
          <Link href={`/compare/${taSlug}`} className="text-[var(--accent)] hover:underline">
            Compare suburbs in {taDisplayShort(taName)}
          </Link>
          {" · "}
          <Link href={`/district/${taSlug}`} className="text-[var(--accent)] hover:underline">
            District brief
          </Link>
        </p>
      )}

      {loading && <p className="text-sm text-[var(--text-muted)]">Loading suburbs…</p>}
      {error && <p className="text-sm text-[var(--benchmark-warm-deep)]">{error}</p>}

      {areas.length > 0 && !loading && (
        <fieldset>
          <legend className="text-sm font-medium">
            Choose 2–{MAX_SELECT} suburbs ({selected.length} selected)
          </legend>
          <div className="mt-2 grid max-h-56 gap-2 overflow-y-auto rounded-lg border border-[var(--border)] bg-[var(--bg-card)] p-3 sm:grid-cols-2">
            {areas.map((a) => {
              const checked = selected.includes(a.slug);
              const disabled = !checked && selected.length >= MAX_SELECT;
              return (
                <label
                  key={a.slug}
                  className={`flex min-h-11 cursor-pointer items-center gap-2 text-sm ${
                    disabled ? "opacity-50" : ""
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={disabled}
                    onChange={() => toggleSlug(a.slug)}
                  />
                  {a.name}
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      {rows.length >= 2 && <SuburbCompareTable rows={rows} taName={taName} />}
      {rows.length === 1 && (
        <p className="text-sm text-[var(--text-muted)]">Select at least one more suburb.</p>
      )}
    </div>
  );
}
