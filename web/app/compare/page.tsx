import { CompareTool } from "@/components/compare/CompareTool";
import { getComparableTerritorialAuthorities } from "@/lib/data";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Compare suburbs",
  description:
    "Choose a New Zealand city or district and compare suburb victimisation rates side by side — same measures, no rankings.",
  alternates: { canonical: "/compare" },
  openGraph: {
    title: "Compare suburbs | Suburb Sense",
    description:
      "Side-by-side rolling victimisation rates for NZ suburbs. Pick a district and explore.",
    url: "/compare",
    locale: "en_NZ",
  },
};

export default async function ComparePage() {
  const territorialAuthorities = await getComparableTerritorialAuthorities(3);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Compare suburbs</h1>
        <p className="mt-2 max-w-prose text-[var(--text-muted)]">
          Pick a city or district, then choose a few suburbs. You see the same rolling measures
          side by side — rates, year change, and how each compares to its district. This is not a
          “safest” or “most dangerous” list.
        </p>
      </header>
      <CompareTool territorialAuthorities={territorialAuthorities} />
    </div>
  );
}
