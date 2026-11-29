/** Convert ratio (e.g. 0.04) to % of baseline average (4). */
export function ratioToPercentOfBaseline(ratio: number): number {
  return Math.round(ratio * 100);
}

export type ComparisonPosition = "above" | "below" | "close";

export function comparisonPosition(ratio: number): ComparisonPosition {
  const pctOf = ratio * 100;
  if (pctOf > 105) return "above";
  if (pctOf < 95) return "below";
  return "close";
}

export function positionDescription(
  position: ComparisonPosition,
  baselineLabel: string,
): string {
  if (position === "above") return `Above the ${baselineLabel} average over the last 12 months.`;
  if (position === "below") return `Below the ${baselineLabel} average over the last 12 months.`;
  return `Close to the ${baselineLabel} average over the last 12 months.`;
}

/**
 * Plain-language rate comparison. Avoids “87% of Auckland”, which reads like a
 * share of the city’s crime rather than “87% of the average rate”.
 */
export function relativeRateCopy(
  ratio: number,
  baselineLabel: string,
  subjectNoun: string = "suburb",
): { headline: string; detail: string; position: ComparisonPosition } {
  const pctOf = ratioToPercentOfBaseline(ratio);
  const position = comparisonPosition(ratio);
  const diff = Math.abs(pctOf - 100);
  const subjectPossessive = `This ${subjectNoun}’s`;

  if (position === "above") {
    return {
      position,
      headline: `${diff}% above ${baselineLabel}’s average rate`,
      detail: `${subjectPossessive} rate per 1,000 is ${pctOf}% of ${baselineLabel}’s average rate (100% = the average — not a share of all crime there).`,
    };
  }
  if (position === "below") {
    return {
      position,
      headline: `${diff}% below ${baselineLabel}’s average rate`,
      detail: `${subjectPossessive} rate per 1,000 is ${pctOf}% of ${baselineLabel}’s average rate (100% = the average — not a share of all crime there).`,
    };
  }
  return {
    position,
    headline: `About the same as ${baselineLabel}’s average rate`,
    detail: `${subjectPossessive} rate per 1,000 is ${pctOf}% of ${baselineLabel}’s average rate (100% = the average).`,
  };
}

export interface VsBaseline {
  total_ratio: number;
  by_crime_type: Record<string, number>;
}

export function getComparisonRatio(
  vs: VsBaseline,
  crimeType?: string,
): number | undefined {
  if (crimeType) return vs.by_crime_type[crimeType];
  return vs.total_ratio;
}

// Legacy aliases used by national-specific call sites
export const ratioToPercentOfNational = ratioToPercentOfBaseline;
export const nationalPosition = comparisonPosition;
