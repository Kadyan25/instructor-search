import type { ChatSearchResponse, InstructorDTO, ParsedQuery } from "../lib/types";
import { cityForZip, isCaliforniaZip } from "./locations";
import { matchInstructors, type Criteria } from "./matching";

/** Subject, grade, day, time and location: the fields a typed sentence can name. */
const TOTAL_FIELDS = 5;

const EMPTY_NOTE = "Tell me a subject, grade, day, time or location so I can search.";

/** Plain-word names of the fields the sentence did not give. */
function missingFields(c: Criteria): string[] {
  const missing: string[] = [];
  if (c.subject === undefined) missing.push("subject");
  if (c.grade === undefined) missing.push("grade");
  if (c.day === undefined) missing.push("day");
  if (c.startMinute === undefined || c.endMinute === undefined) missing.push("time");
  if (c.city === undefined && c.zip === undefined) missing.push("location");
  return missing;
}

function withoutZip(c: Criteria): Criteria {
  const next: Criteria = { ...c };
  delete next.zip;
  return next;
}

/**
 * A typed city wins. Otherwise a California ZIP fills in its approximate city,
 * and a ZIP outside California is dropped so it cannot filter results.
 */
function resolveLocation(c: Criteria, notes: string[]): { criteria: Criteria; droppedZip: boolean } {
  const zip = c.zip;
  if (zip === undefined) return { criteria: c, droppedZip: false };
  if (!isCaliforniaZip(zip)) {
    notes.push(`ZIP ${zip} is outside California, so it was ignored.`);
    return { criteria: withoutZip(c), droppedZip: true };
  }
  if (c.city !== undefined) return { criteria: c, droppedZip: false };
  const city = cityForZip(zip);
  if (city === null) {
    notes.push(`No city is known near ZIP ${zip}, so distances are not shown.`);
    return { criteria: c, droppedZip: false };
  }
  notes.push(`Location for ZIP ${zip} is approximate (near ${city})`);
  return { criteria: { ...c, city }, droppedZip: false };
}

/** Instructors and a parsed sentence in, the direct-search response out. */
export function chatSearch(instructors: InstructorDTO[], parsed: ParsedQuery): ChatSearchResponse {
  const notes: string[] = [];
  const { criteria, droppedZip } = resolveLocation(parsed.criteria, notes);
  const missing = missingFields(criteria);
  const understood = droppedZip
    ? parsed.understood.filter((line) => !line.startsWith("ZIP:"))
    : parsed.understood;
  // Listing everyone for a sentence with no usable criteria would hide the real question.
  if (missing.length === TOTAL_FIELDS) {
    return { results: [], understood, missing, notes: [...notes, EMPTY_NOTE] };
  }
  return { results: matchInstructors(instructors, criteria), understood, missing, notes };
}
