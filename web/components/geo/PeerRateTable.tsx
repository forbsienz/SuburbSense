import { formatRate } from "@/lib/compare/metrics";
import type { PeerRateRow } from "@/lib/geo/baselines";
import Link from "next/link";

type PeerRateTableProps = {
  title: string;
  intro: string;
  rows: PeerRateRow[];
  /** Highlight the current place in the list */
  highlightSlug?: string;
  /** Optional link above the table (e.g. suburb compare) */
  relatedHref?: string;
  relatedLabel?: string;
};

/**
 * Side-by-side rates for peer places — alphabetical, no “safest” ranking.
 */
export function PeerRateTable({
  title,
  intro,
  rows,
  highlightSlug,
  relatedHref,
  relatedLabel,
}: PeerRateTableProps) {
  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-base font-semibold text-[var(--text-primary)]">{title}</h3>
        <p className="mt-1 text-sm text-[var(--text-muted)]">{intro}</p>
        {relatedHref && relatedLabel && (
          <p className="mt-2 text-sm">
            <Link href={relatedHref} className="text-[var(--accent)] hover:underline">
              {relatedLabel}
            </Link>
          </p>
        )}
      </div>

      {rows.length === 0 ? (
        <p className="text-sm text-[var(--text-muted)]">No peer places to list.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[20rem] text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] text-xs uppercase tracking-wide text-[var(--text-muted)]">
                <th className="py-2 pr-3 font-semibold">Place</th>
                <th className="py-2 text-right font-semibold">Rate / 1,000</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const active = row.slug === highlightSlug;
                return (
                  <tr
                    key={row.slug}
                    className={`border-b border-[var(--border)] last:border-0 ${
                      active ? "bg-[var(--mint-bg)]" : ""
                    }`}
                  >
                    <td className="py-2.5 pr-3">
                      <Link
                        href={row.href}
                        className={`no-underline hover:underline ${
                          active
                            ? "font-semibold text-[var(--text-primary)]"
                            : "text-[var(--accent)]"
                        }`}
                      >
                        {row.name}
                      </Link>
                    </td>
                    <td className="py-2.5 text-right tabular-nums text-[var(--text-primary)]">
                      {formatRate(row.rate_per_1000)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-[var(--text-muted)]">
        Listed A–Z by name. Higher or lower rates are not a safety verdict — aggregates hide local
        variation.
      </p>
    </div>
  );
}
