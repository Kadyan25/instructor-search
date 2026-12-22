import type { Day, GradeBandDTO, InstructorDTO } from "@/lib/types";
import { minutesToTime, timeToMinutes } from "@/lib/format";
import type { InstructorInput } from "@/lib/validation";

/** Times stay as "HH:MM" strings while editing, matching <input type="time">. */
export interface AvailabilityRow {
  day: Day;
  start: string;
  end: string;
}

export interface InstructorDraft {
  name: string;
  email: string;
  street: string;
  city: string;
  zip: string;
  subjects: string[];
  gradeBands: GradeBandDTO[];
  availability: AvailabilityRow[];
}

export const EMPTY_BAND: GradeBandDTO = { minGrade: 0, maxGrade: 0 };
export const EMPTY_WINDOW: AvailabilityRow = { day: "Monday", start: "09:00", end: "15:00" };

export function draftFrom(instructor: InstructorDTO | null): InstructorDraft {
  if (!instructor) {
    return {
      name: "",
      email: "",
      street: "",
      city: "",
      zip: "",
      subjects: [],
      gradeBands: [{ ...EMPTY_BAND }],
      availability: [],
    };
  }
  return {
    name: instructor.name,
    email: instructor.email,
    street: instructor.street,
    city: instructor.city,
    zip: instructor.zip,
    subjects: [...instructor.subjects],
    gradeBands: instructor.gradeBands.map((band) => ({ ...band })),
    availability: instructor.availability.map((slot) => ({
      day: slot.day,
      start: minutesToTime(slot.startMinute),
      end: minutesToTime(slot.endMinute),
    })),
  };
}

/** Blank times cannot be converted, so they are caught here instead of reaching the server as NaN. */
export function localErrors(draft: InstructorDraft): Record<string, string> {
  const errors: Record<string, string> = {};
  draft.availability.forEach((row, index) => {
    if (!row.start) errors[`availability.${index}.startMinute`] = "Enter a start time";
    if (!row.end) errors[`availability.${index}.endMinute`] = "Enter an end time";
  });
  return errors;
}

export function toInput(draft: InstructorDraft): InstructorInput {
  return {
    name: draft.name,
    email: draft.email,
    street: draft.street,
    city: draft.city,
    state: "CA",
    zip: draft.zip,
    subjects: draft.subjects,
    gradeBands: draft.gradeBands,
    availability: draft.availability.map((row) => ({
      day: row.day,
      startMinute: timeToMinutes(row.start),
      endMinute: timeToMinutes(row.end),
    })),
  };
}

/** Returns the first error for `prefix` or any nested key such as `prefix.0.maxGrade`. */
export function errorFor(errors: Record<string, string>, prefix: string): string | undefined {
  const match = Object.entries(errors).find(([key]) => key === prefix || key.startsWith(`${prefix}.`));
  return match?.[1];
}
