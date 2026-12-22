import { formatBand } from "@/lib/format";
import type { LocationTier, SearchResult } from "@/lib/types";
import type { ResultFilters, SortKey } from "./types";

export const NO_FILTERS: ResultFilters = { subject: "", gradeBand: "", tier: "", city: "" };

const TIER_ORDER: LocationTier[] = ["zip", "city", "nearby", "other"];

export interface Facets {
  subjects: string[];
  gradeBands: string[];
  tiers: LocationTier[];
  cities: string[];
}

export function availabilityHours(result: SearchResult): number {
  const minutes = result.instructor.availability.reduce(
    (sum, window) => sum + (window.endMinute - window.startMinute),
    0,
  );
  return minutes / 60;
}

/** Instructors without a distance go to the end, since they cannot be ranked by it. */
function compareDistance(a: SearchResult, b: SearchResult): number {
  if (a.distanceMiles === null) return b.distanceMiles === null ? 0 : 1;
  if (b.distanceMiles === null) return -1;
  return a.distanceMiles - b.distanceMiles;
}

/** Returns a new array. "best" keeps the server order, which is already location ranked. */
export function sortResults(results: SearchResult[], key: SortKey): SearchResult[] {
  const copy = [...results];
  switch (key) {
    case "distance":
      return copy.sort(compareDistance);
    case "name":
      return copy.sort((a, b) => a.instructor.name.localeCompare(b.instructor.name));
    case "availability":
      return copy.sort((a, b) => availabilityHours(b) - availabilityHours(a));
    default:
      return copy;
  }
}

function matchesFilters(result: SearchResult, filters: ResultFilters): boolean {
  const { instructor } = result;
  if (filters.subject && !instructor.subjects.includes(filters.subject)) return false;
  if (filters.gradeBand && !instructor.gradeBands.some((band) => formatBand(band) === filters.gradeBand)) {
    return false;
  }
  if (filters.tier && result.tier !== filters.tier) return false;
  return !filters.city || instructor.city === filters.city;
}

export function filterResults(results: SearchResult[], filters: ResultFilters): SearchResult[] {
  return results.filter((result) => matchesFilters(result, filters));
}

/** Options come from the full result set, so switching one filter does not hide the others. */
export function buildFacets(results: SearchResult[]): Facets {
  const subjects = new Set<string>();
  const bands = new Map<string, number>();
  const tiers = new Set<LocationTier>();
  const cities = new Set<string>();
  for (const result of results) {
    result.instructor.subjects.forEach((subject) => subjects.add(subject));
    result.instructor.gradeBands.forEach((band) => bands.set(formatBand(band), band.minGrade));
    tiers.add(result.tier);
    cities.add(result.instructor.city);
  }
  return {
    subjects: [...subjects].sort(),
    gradeBands: [...bands.entries()].sort((a, b) => a[1] - b[1]).map(([label]) => label),
    tiers: TIER_ORDER.filter((tier) => tiers.has(tier)),
    cities: [...cities].sort(),
  };
}
