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
 * Fits the card width on phones (no forced horizontal scroll).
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
    <div className="min-w-0 space-y-3">
      <div className="min-w-0">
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
        <table className="w-full table-fixed text-left text-sm">
          <colgroup>
            <col className="w-[70%]" />
            <col className="w-[30%]" />
          </colgroup>
          <thead>
            <tr className="border-b border-[var(--border)] text-xs uppercase tracking-wide text-[var(--text-muted)]">
              <th className="py-2 pr-2 font-semibold">Place</th>
              <th className="py-2 pl-2 text-right font-semibold">Rate / 1,000</th>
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
                  <td className="min-w-0 py-2.5 pr-2 align-top">
                    <Link
                      href={row.href}
                      className={`break-words no-underline hover:underline ${
                        active
                          ? "font-semibold text-[var(--text-primary)]"
                          : "text-[var(--accent)]"
                      }`}
                    >
                      {row.name}
                    </Link>
                  </td>
                  <td className="whitespace-nowrap py-2.5 pl-2 text-right align-top tabular-nums text-[var(--text-primary)]">
                    {formatRate(row.rate_per_1000)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      <p className="text-xs text-[var(--text-muted)]">
        Listed A–Z by name. Higher or lower rates are not a safety verdict — aggregates hide local
        variation.
      </p>
    </div>
  );
}
