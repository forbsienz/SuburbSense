import Link from "next/link";
import type { Meta } from "@/lib/types";

type LevelAboutFiguresProps = {
  meta: Meta;
  placeName: string;
  levelLabel: "district" | "region";
};

export function LevelAboutFigures({ meta, placeName, levelLabel }: LevelAboutFiguresProps) {
  return (
    <aside
      className="rounded-[var(--radius-sub)] border border-[var(--border)] bg-[var(--bg-info)] px-4 py-3 text-sm leading-relaxed text-[var(--text-primary)]"
      aria-label="About these figures"
    >
      <p className="font-semibold">About these figures</p>
      <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[var(--text-muted)]">
        <li>
          Cover <strong className="font-medium text-[var(--text-primary)]">reported</strong> NZ
          Police crime victimisations aggregated for {placeName} as a whole, through{" "}
          {meta.data_through} (rolling window {meta.current_period.start} –{" "}
          {meta.current_period.end}).
        </li>
        <li>
          A {levelLabel} rate blends many suburbs and localities. Individual places can differ a
          lot — this is not a street-level picture and not a “safe” or “unsafe” verdict.
        </li>
        <li>
          Only reported victimisations appear in Police extracts; under-reporting varies by crime
          type and place.
        </li>
      </ul>
      <p className="mt-3">
        <Link href="/methodology" className="text-[var(--accent)] hover:underline">
          Full methodology
        </Link>
      </p>
    </aside>
  );
}
