/** Approximate city-centre coordinates, so no geocoding service is needed. */
const CITY_COORDINATES: Record<string, [number, number]> = {
  sacramento: [38.58, -121.49],
  "san francisco": [37.77, -122.42],
  oakland: [37.8, -122.27],
  "san jose": [37.34, -121.89],
  fresno: [36.74, -119.79],
  "los angeles": [34.05, -118.24],
  "san diego": [32.72, -117.16],
  riverside: [33.95, -117.4],
  irvine: [33.68, -117.83],
  "long beach": [33.77, -118.19],
  berkeley: [37.87, -122.27],
  "santa rosa": [38.44, -122.71],
  stockton: [37.96, -121.29],
  modesto: [37.64, -120.99],
  bakersfield: [35.37, -119.02],
  anaheim: [33.84, -117.91],
  "santa barbara": [34.42, -119.7],
  redding: [40.59, -122.39],
  davis: [38.54, -121.74],
  "elk grove": [38.41, -121.37],
  roseville: [38.75, -121.29],
};

export const KNOWN_CITIES = Object.keys(CITY_COORDINATES);

/**
 * Rough ZIP prefix (first three digits) to nearest known city. Gaps are areas
 * with no city in the table, so they resolve to null rather than a wrong city.
 */
const ZIP_PREFIX_CITIES: [number, number, string][] = [
  [900, 905, "los angeles"],
  [906, 908, "long beach"],
  [910, 918, "los angeles"],
  [919, 921, "san diego"],
  [923, 925, "riverside"],
  [926, 926, "irvine"],
  [927, 928, "anaheim"],
  [930, 931, "santa barbara"],
  [932, 933, "bakersfield"],
  [935, 935, "bakersfield"],
  [936, 938, "fresno"],
  [940, 944, "san francisco"],
  [945, 948, "oakland"],
  [949, 949, "santa rosa"],
  [950, 951, "san jose"],
  [952, 952, "stockton"],
  [953, 953, "modesto"],
  [954, 954, "santa rosa"],
  [956, 959, "sacramento"],
  [960, 961, "redding"],
];

const EARTH_RADIUS_MILES = 3959;
const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
const titleCase = (value: string) => value.replace(/\b[a-z]/g, (c) => c.toUpperCase());

/** California ZIPs run from 90000 to 96199. */
export function isCaliforniaZip(zip: string): boolean {
  if (!/^\d{5}$/.test(zip)) return false;
  const value = Number(zip);
  return value >= 90000 && value <= 96199;
}

/** Approximate city for a California ZIP, or null when its prefix is not mapped. */
export function cityForZip(zip: string): string | null {
  if (!isCaliforniaZip(zip)) return null;
  const prefix = Number(zip.slice(0, 3));
  const match = ZIP_PREFIX_CITIES.find(([from, to]) => from <= prefix && prefix <= to);
  return match ? titleCase(match[2]) : null;
}

/** Straight-line miles between two city centres, or null if either is unknown. */
export function distanceMiles(from: string, to: string): number | null {
  const a = CITY_COORDINATES[from.trim().toLowerCase()];
  const b = CITY_COORDINATES[to.trim().toLowerCase()];
  if (!a || !b) return null;
  const dLat = toRadians(b[0] - a[0]);
  const dLon = toRadians(b[1] - a[1]);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a[0])) * Math.cos(toRadians(b[0])) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * EARTH_RADIUS_MILES * Math.asin(Math.sqrt(h)));
}
