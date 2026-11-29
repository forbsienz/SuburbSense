import Link from "next/link";

export type GeoLevel = "suburb" | "district" | "region";

export type GeographyLevelNavProps = {
  level: GeoLevel;
  region: { slug: string; name: string };
  district: { slug: string; name: string };
  suburb?: { slug: string; name: string };
};

/**
 * Visible hierarchy + chip switcher (tab feel, separate URLs).
 * Suburb chip only enabled when a suburb context is known.
 */
export function GeographyLevelNav({
  level,
  region,
  district,
  suburb,
}: GeographyLevelNavProps) {
  const chips: Array<{
    id: GeoLevel;
    label: string;
    href: string | null;
  }> = [
    { id: "region", label: "Region", href: `/region/${region.slug}` },
    { id: "district", label: "District", href: `/district/${district.slug}` },
    {
      id: "suburb",
      label: "Suburb",
      href: suburb ? `/area/${suburb.slug}` : null,
    },
  ];

  return (
    <nav aria-label="Geography level" className="space-y-3">
      <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-[var(--text-muted)]">
        <Link href={`/region/${region.slug}`} className="hover:text-[var(--accent)] hover:underline">
          {region.name}
        </Link>
        <span aria-hidden>›</span>
        <Link
          href={`/district/${district.slug}`}
          className="hover:text-[var(--accent)] hover:underline"
        >
          {district.name}
        </Link>
        {suburb && (
          <>
            <span aria-hidden>›</span>
            <Link
              href={`/area/${suburb.slug}`}
              className="hover:text-[var(--accent)] hover:underline"
            >
              {suburb.name}
            </Link>
          </>
        )}
      </p>

      <div className="flex flex-wrap gap-2">
        {chips.map((chip) => {
          const active = chip.id === level;
          const disabled = !chip.href;
          if (disabled) {
            return (
              <span
                key={chip.id}
                className="inline-flex min-h-9 items-center rounded-full border border-[var(--border)] px-3 text-sm text-[var(--text-muted)] opacity-50"
              >
                {chip.label}
              </span>
            );
          }
          return (
            <Link
              key={chip.id}
              href={chip.href!}
              aria-current={active ? "page" : undefined}
              className={`inline-flex min-h-9 items-center rounded-full border px-3 text-sm font-medium no-underline ${
                active
                  ? "border-[var(--accent)] bg-[var(--mint-bg)] text-[var(--text-primary)]"
                  : "border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
              }`}
            >
              {chip.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
