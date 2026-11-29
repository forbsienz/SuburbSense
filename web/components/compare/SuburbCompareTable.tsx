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
    <div className="min-w-0 overflow-x-auto rounded-[var(--radius-sub)] border border-[var(--border)]">
      <table className="w-full min-w-[28rem] text-left text-sm">
        <caption className="sr-only">
          {caption ?? `Side-by-side rolling victimisation measures for suburbs in ${taName}`}
        </caption>
        <thead className="bg-[var(--bg-card-muted)] text-xs uppercase tracking-wide text-[var(--text-muted)]">
          <tr>
            <th scope="col" className="px-2.5 py-2.5 font-medium sm:px-3">
              Suburb
            </th>
            <th scope="col" className="whitespace-nowrap px-2.5 py-2.5 font-medium tabular-nums sm:px-3">
              Rate / 1,000
            </th>
            <th scope="col" className="whitespace-nowrap px-2.5 py-2.5 font-medium tabular-nums sm:px-3">
              vs prior year
            </th>
            <th scope="col" className="px-2.5 py-2.5 font-medium sm:px-3">
              vs district
            </th>
            <th scope="col" className="whitespace-nowrap px-2.5 py-2.5 font-medium tabular-nums sm:px-3">
              Pop.
            </th>
            <th scope="col" className="px-2.5 py-2.5 font-medium sm:px-3">
              Conf.
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.slug} className="border-t border-[var(--border)] bg-[var(--bg-card)]">
              <th scope="row" className="max-w-[9rem] px-2.5 py-2.5 font-medium sm:max-w-none sm:px-3">
                <Link
                  href={`/area/${row.slug}`}
                  className="break-words text-[var(--accent)] no-underline hover:underline"
                >
                  {row.name}
                </Link>
              </th>
              <td className="whitespace-nowrap px-2.5 py-2.5 tabular-nums sm:px-3">
                {formatRate(row.rate_per_1000)}
              </td>
              <td className="whitespace-nowrap px-2.5 py-2.5 tabular-nums sm:px-3">
                {formatDeltaPct(row.delta_pct, row.confidence)}
              </td>
              <td className="px-2.5 py-2.5 sm:px-3">
                {formatVsTa(row.vs_ta_ratio, row.rate_comparison_reliable)}
              </td>
              <td className="whitespace-nowrap px-2.5 py-2.5 tabular-nums sm:px-3">
                {row.population.toLocaleString("en-NZ")}
              </td>
              <td className="px-2.5 py-2.5 capitalize text-[var(--text-muted)] sm:px-3">
                {row.confidence}
              </td>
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
