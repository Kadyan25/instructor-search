export const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export type Day = (typeof DAYS)[number];

/** Kindergarten is 0, grades 1-12 are their own number. */
export const GRADES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

export interface GradeBandDTO {
  minGrade: number;
  maxGrade: number;
}

/** Times are minutes from midnight, California local time. */
export interface TimeWindow {
  day: Day;
  startMinute: number;
  endMinute: number;
}

export interface BookingDTO extends TimeWindow {
  title: string;
  /** YYYY-MM-DD */
  startDate: string;
  endDate: string;
}

export interface InstructorDTO {
  id: string;
  name: string;
  email: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  subjects: string[];
  gradeBands: GradeBandDTO[];
  availability: TimeWindow[];
  bookings: BookingDTO[];
}

export interface SearchCriteria extends TimeWindow {
  subject: string;
  grade: number;
  startDate: string;
  endDate: string;
  city: string;
  zip: string;
}

export type LocationTier = "zip" | "city" | "nearby" | "other" | "any";

export interface SearchResult {
  instructor: InstructorDTO;
  tier: LocationTier;
  distanceMiles: number | null;
  reasons: string[];
}

export interface ParsedQuery {
  criteria: Partial<SearchCriteria>;
  /** Human-readable list of what was recognised, e.g. "Subject: Robotics". */
  understood: string[];
}

/** Direct search: what was understood, what is still missing, and caveats about the result. */
export interface ChatSearchResponse {
  results: SearchResult[];
  understood: string[];
  /** Plain-word names of unrecognised fields: subject, grade, day, time, location. */
  missing: string[];
  notes: string[];
}

export interface ApiError {
  error: string;
  fields?: Record<string, string>;
}
