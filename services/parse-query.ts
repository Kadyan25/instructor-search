import { formatGrade, formatMinutes } from "../lib/format";
import { DAYS, type ParsedQuery, type SearchCriteria } from "../lib/types";
import { findFuzzy } from "./fuzzy";
import { KNOWN_CITIES } from "./locations";

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const TIME = String.raw`(\d{1,2})(?::(\d{2}))?\s*(am|pm)?`;
const RANGE = new RegExp(String.raw`(?<![\d-])${TIME}\s*(?:-|–|to|until)\s*${TIME}(?![\d-])`);
const SINGLE = /(?<![\d-])(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b|\bat\s+(\d{1,2})(?::(\d{2}))?\b/;
const DATE =
  /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b|\b(\d{4})-(\d{2})-(\d{2})\b/g;

function toMinutes(hour: string, minute: string | undefined, half: string | undefined) {
  let h = Number(hour);
  if (Number(minute ?? 0) > 59 || (half && (h < 1 || h > 12))) return undefined;
  if (half === "pm" && h < 12) h += 12;
  if (half === "am" && h === 12) h = 0;
  // Without am/pm, 1 to 7 means afternoon: classes do not start at 2 in the morning.
  if (!half && h >= 1 && h <= 7) h += 12;
  const total = h * 60 + Number(minute ?? 0);
  return total < 1440 ? total : undefined;
}

function parseTimes(text: string): Partial<SearchCriteria> {
  const range = text.match(RANGE);
  if (range) {
    const [, h1, m1, a1, h2, m2, a2] = range;
    const end = toMinutes(h2, m2, a2);
    let start = toMinutes(h1, m1, a1 ?? a2);
    // "11-1pm": copying "pm" onto the start would put it after the end.
    if (!a1 && start !== undefined && end !== undefined && start >= end) start -= 720;
    return { startMinute: start, endMinute: end };
  }
  const single = text.match(SINGLE);
  if (!single) return {};
  const start = toMinutes(single[1] ?? single[4], single[2] ?? single[5], single[3]);
  return start === undefined ? {} : { startMinute: start, endMinute: Math.min(start + 60, 1439) };
}

function parseDates(text: string): Partial<SearchCriteria> {
  const dates = [...text.matchAll(DATE)].map((m) => {
    if (m[4]) return `${m[4]}-${m[5]}-${m[6]}`;
    const month = String(MONTHS.indexOf(m[1]) + 1).padStart(2, "0");
    return `${m[3]}-${month}-${m[2].padStart(2, "0")}`;
  });
  return { startDate: dates[0], endDate: dates[1] };
}

/** Numbers are never fuzzy matched: "1" and "10" are one edit apart but different grades. */
const GRADE =
  /\b(?:grades?|gr)\s*(\d{1,2})(?:st|nd|rd|th)?(?:\s*(?:-|to)\s*\d{1,2})?\b|\b(\d{1,2})(?:st|nd|rd|th)[\s-]*grade(?:r|rs|s)?\b/;

function parseGrade(text: string): number | undefined {
  if (/\b(kindergarten|kinder|grade\s*k)\b/.test(text)) return 0;
  const match = text.match(GRADE);
  const grade = Number(match?.[1] ?? match?.[2]);
  return grade >= 1 && grade <= 12 ? grade : undefined;
}

const titleCase = (value: string) => value.replace(/\b[a-z]/g, (c) => c.toUpperCase());

function describe(criteria: Partial<SearchCriteria>): string[] {
  const { subject, grade, day, startMinute, endMinute, startDate, endDate, city, zip } = criteria;
  return [
    subject && `Subject: ${subject}`,
    grade !== undefined && `Grade: ${formatGrade(grade)}`,
    day && `Day: ${day}`,
    startMinute !== undefined && `Starts: ${formatMinutes(startMinute)}`,
    endMinute !== undefined && `Ends: ${formatMinutes(endMinute)}`,
    startDate && `From: ${startDate}`,
    endDate && `Until: ${endDate}`,
    city && `City: ${city}`,
    zip && `ZIP: ${zip}`,
  ].filter((item): item is string => Boolean(item));
}

/** Turns a typed request into form values. Anything not recognised is left out. */
export function parseQuery(input: string, subjects: string[]): ParsedQuery {
  const text = input.toLowerCase();
  const words = text.match(/[a-z]+/g) ?? [];
  // Dates, grades and ZIPs are removed first so their digits are not read as times.
  const timeText = text
    .replace(/\b(noon|midday)\b/g, "12pm")
    .replace(DATE, " ").replace(GRADE, " ").replace(/\b\d{5}\b/g, " ");
  const day = findFuzzy(words, [...DAYS]) as SearchCriteria["day"] | undefined;
  const city = findFuzzy(words, KNOWN_CITIES);
  const found: Partial<SearchCriteria> = {
    subject: findFuzzy(words, subjects),
    grade: parseGrade(text),
    day,
    ...parseTimes(timeText),
    ...parseDates(text),
    city: city && titleCase(city),
    zip: text.match(/\b\d{5}\b/)?.[0],
  };
  const criteria = Object.fromEntries(
    Object.entries(found).filter(([, value]) => value !== undefined),
  ) as Partial<SearchCriteria>;
  return { criteria, understood: describe(criteria) };
}
