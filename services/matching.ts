import { formatBand, formatGrade, formatMinutes } from "../lib/format";
import {
  DAYS,
  type BookingDTO,
  type Day,
  type GradeBandDTO,
  type InstructorDTO,
  type LocationTier,
  type SearchCriteria,
  type SearchResult,
  type TimeWindow,
} from "../lib/types";
import { distanceMiles } from "./locations";

/** Any criterion left out matches anything, so every field is optional. */
export type Criteria = Partial<SearchCriteria>;

interface Slot {
  startMinute: number;
  endMinute: number;
}

interface Location {
  tier: LocationTier;
  miles: number | null;
  reason: string | null;
}

const TIER_ORDER: Record<LocationTier, number> = { zip: 0, city: 1, nearby: 2, other: 3, any: 4 };

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

const slotOf = (c: Criteria): Slot | undefined =>
  c.startMinute === undefined || c.endMinute === undefined
    ? undefined
    : { startMinute: c.startMinute, endMinute: c.endMinute };

/** Availability only filters when a day or a time was given. */
const needsAvailability = (c: Criteria) => c.day !== undefined || slotOf(c) !== undefined;

/** Bookings only exclude when both the day and the time are known. */
function bookingSlot(c: Criteria): (Slot & { day: Day }) | undefined {
  const slot = slotOf(c);
  return c.day === undefined || slot === undefined ? undefined : { day: c.day, ...slot };
}

/**
 * Windows are start-inclusive, end-exclusive, so back-to-back classes do not clash.
 * A missing date means any date, so the booking can clash on any day it falls on.
 */
function clashes(booking: BookingDTO, search: Slot & { day: Day }, c: Criteria): boolean {
  return (
    booking.day === search.day &&
    search.startMinute < booking.endMinute &&
    booking.startMinute < search.endMinute &&
    (c.startDate === undefined || c.startDate <= booking.endDate) &&
    (c.endDate === undefined || booking.startDate <= c.endDate)
  );
}

function hasClash(instructor: InstructorDTO, c: Criteria): boolean {
  const search = bookingSlot(c);
  return search !== undefined && instructor.bookings.some((b) => clashes(b, search, c));
}

/** Joins touching windows, so 1-3 PM plus 3-5 PM can hold a 2-4 PM class. */
function mergedWindows(windows: TimeWindow[], day: Day): TimeWindow[] {
  const sorted = windows
    .filter((w) => w.day === day)
    .sort((a, b) => a.startMinute - b.startMinute);
  const merged: TimeWindow[] = [];
  for (const next of sorted) {
    const last = merged[merged.length - 1];
    if (last && next.startMinute <= last.endMinute) {
      last.endMinute = Math.max(last.endMinute, next.endMinute);
    } else merged.push({ ...next });
  }
  return merged;
}

/** The window that holds the class, or null when none does. Without a time, any window on the day. */
function findWindow(instructor: InstructorDTO, c: Criteria): TimeWindow | null {
  const slot = slotOf(c);
  const days: readonly Day[] = c.day === undefined ? DAYS : [c.day];
  for (const day of days) {
    for (const w of mergedWindows(instructor.availability, day)) {
      if (!slot || (w.startMinute <= slot.startMinute && w.endMinute >= slot.endMinute)) return w;
    }
  }
  return null;
}

function matchSubject(instructor: InstructorDTO, subject: string | undefined): string | undefined {
  if (subject === undefined) return undefined;
  const wanted = subject;
  return instructor.subjects.find((s) => same(s, wanted));
}

function matchBand(instructor: InstructorDTO, grade: number | undefined): GradeBandDTO | undefined {
  if (grade === undefined) return undefined;
  const level = grade;
  return instructor.gradeBands.find((b) => b.minGrade <= level && level <= b.maxGrade);
}

/** Same ZIP, then same city, then distance. Without a ZIP or city there is no location to judge. */
function locate(instructor: InstructorDTO, c: Criteria): Location {
  const { zip, city } = c;
  if (zip === undefined && city === undefined) return { tier: "any", miles: null, reason: null };
  if (zip !== undefined && instructor.zip === zip) {
    return { tier: "zip", miles: 0, reason: `Same ZIP code (${zip})` };
  }
  const miles = city === undefined ? null : distanceMiles(city, instructor.city);
  if (city !== undefined && same(instructor.city, city)) {
    return { tier: "city", miles, reason: `Same city (${instructor.city})` };
  }
  if (miles !== null) return { tier: "other", miles, reason: `About ${miles} miles from the school` };
  if (zip !== undefined && instructor.zip.slice(0, 3) === zip.slice(0, 3)) {
    return { tier: "nearby", miles, reason: "Same ZIP area" };
  }
  return { tier: "other", miles, reason: `Based in ${instructor.city}` };
}

function evaluate(instructor: InstructorDTO, c: Criteria): SearchResult | null {
  const subject = matchSubject(instructor, c.subject);
  const band = matchBand(instructor, c.grade);
  const slotWindow = needsAvailability(c) ? findWindow(instructor, c) : undefined;
  if (c.subject !== undefined && !subject) return null;
  if (c.grade !== undefined && !band) return null;
  if (slotWindow === null || hasClash(instructor, c)) return null;

  const location = locate(instructor, c);
  return {
    instructor,
    tier: location.tier,
    distanceMiles: location.miles,
    reasons: [
      subject && `Teaches ${subject}`,
      band && c.grade !== undefined && `Grade ${formatGrade(c.grade)} is within ${formatBand(band)}`,
      slotWindow &&
        `Free ${slotWindow.day} ${formatMinutes(slotWindow.startMinute)} to ${formatMinutes(slotWindow.endMinute)}`,
      bookingSlot(c) && "No clash with booked classes",
      location.reason,
    ].filter((reason): reason is string => Boolean(reason)),
  };
}

/** Filters to instructors who qualify, then orders them by closeness to the school. */
export function matchInstructors(instructors: InstructorDTO[], criteria: Criteria): SearchResult[] {
  return instructors
    .map((instructor) => evaluate(instructor, criteria))
    .filter((result): result is SearchResult => result !== null)
    .sort(
      (a, b) =>
        TIER_ORDER[a.tier] - TIER_ORDER[b.tier] ||
        (a.distanceMiles ?? Infinity) - (b.distanceMiles ?? Infinity) ||
        a.instructor.name.localeCompare(b.instructor.name),
    );
}
