import {
  formatDeltaPct,
  formatRate,
  formatVsTa,
  type SuburbCompareRow,
} from "@/lib/compare/metrics";
import Link from "next/link";

interface SuburbCompareTableProps {
  rows: SuburbCompareRow[];
  taName: string;
  caption?: string;
}

export function SuburbCompareTable({ rows, taName, caption }: SuburbCompareTableProps) {
  return (
    <div className="overflow-x-auto rounded-[var(--radius-sub)] border border-[var(--border)]">
      <table className="min-w-full text-left text-sm">
        <caption className="sr-only">
          {caption ?? `Side-by-side rolling victimisation measures for suburbs in ${taName}`}
        </caption>
        <thead className="bg-[var(--bg-card-muted)] text-xs uppercase tracking-wide text-[var(--text-muted)]">
          <tr>
            <th scope="col" className="px-3 py-2.5 font-medium">
              Suburb
            </th>
            <th scope="col" className="px-3 py-2.5 font-medium tabular-nums">
              Rate / 1,000
            </th>
            <th scope="col" className="px-3 py-2.5 font-medium tabular-nums">
              vs prior year
            </th>
            <th scope="col" className="px-3 py-2.5 font-medium">
              vs {taName}
            </th>
            <th scope="col" className="px-3 py-2.5 font-medium tabular-nums">
              Population
            </th>
            <th scope="col" className="px-3 py-2.5 font-medium">
              Confidence
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.slug} className="border-t border-[var(--border)] bg-[var(--bg-card)]">
              <th scope="row" className="px-3 py-2.5 font-medium">
                <Link
                  href={`/area/${row.slug}`}
                  className="text-[var(--accent)] no-underline hover:underline"
                >
                  {row.name}
                </Link>
              </th>
              <td className="px-3 py-2.5 tabular-nums">{formatRate(row.rate_per_1000)}</td>
              <td className="px-3 py-2.5 tabular-nums">
                {formatDeltaPct(row.delta_pct, row.confidence)}
              </td>
              <td className="px-3 py-2.5">
                {formatVsTa(row.vs_ta_ratio, row.rate_comparison_reliable)}
              </td>
              <td className="px-3 py-2.5 tabular-nums">
                {row.population.toLocaleString("en-NZ")}
              </td>
              <td className="px-3 py-2.5 capitalize text-[var(--text-muted)]">{row.confidence}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="border-t border-[var(--border)] bg-[var(--bg-info)] px-3 py-2 text-xs text-[var(--text-muted)]">
        Same measures side by side — not a ranking. Low-confidence or thin-population suburbs may
        show “—” for change or district comparison. Rates are reported victimisations per 1,000
        residents (rolling 12 months).
      </p>
    </div>
  );
}
