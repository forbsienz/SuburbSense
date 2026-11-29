import type { Confidence, Meta } from "@/lib/types";
import { ConfidenceBadge } from "./ConfidenceBadge";
import Link from "next/link";

interface AboutTheseFiguresProps {
  meta: Meta;
  confidence: Confidence;
  areaDisplayName: string;
}

/** Compact trust callout near the top of every brief. */
export function AboutTheseFigures({
  meta,
  confidence,
  areaDisplayName,
}: AboutTheseFiguresProps) {
  return (
    <aside
      className="rounded-[var(--radius-sub)] border border-[var(--border)] bg-[var(--bg-info)] px-4 py-3 text-sm leading-relaxed text-[var(--text-primary)]"
      aria-label="About these figures"
    >
      <p className="font-semibold">About these figures</p>
      <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[var(--text-muted)]">
        <li>
          Cover <strong className="font-medium text-[var(--text-primary)]">reported</strong> NZ
          Police crime victimisations for the Area Unit matching {areaDisplayName}, through{" "}
          {meta.data_through} (rolling window {meta.current_period.start} –{" "}
          {meta.current_period.end}).
        </li>
        <li>
          Rates use Stats NZ census population for that Area Unit. Official boundaries can differ
          from colloquial suburb names; address search resolves via meshblock when available.
        </li>
        <li>
          These figures cannot show unreported crime, individual risk on a given street, or prove
          a neighbourhood is “safe” or “unsafe”.
        </li>
      </ul>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <span className="text-[var(--text-muted)]">Confidence:</span>
        <ConfidenceBadge level={confidence} />
        <Link href="/methodology" className="text-[var(--accent)] hover:underline">
          Full methodology
        </Link>
      </div>
    </aside>
  );
}
