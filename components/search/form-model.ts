import { minutesToTime, timeToMinutes } from "@/lib/format";
import type { SearchCriteria } from "@/lib/types";
import { fieldErrors, searchSchema } from "@/lib/validation";
import { FORM_FIELDS, type FormErrors, type FormFieldName, type FormValues } from "./types";

export const EMPTY_FORM: FormValues = {
  subject: "",
  grade: "",
  day: "",
  startTime: "",
  endTime: "",
  startDate: "",
  endDate: "",
  city: "",
  zip: "",
};

/** The server schema names times as minutes, the form names them as clock times. */
const SCHEMA_TO_FIELD: Partial<Record<string, FormFieldName>> = {
  startMinute: "startTime",
  endMinute: "endTime",
};

export type FormCheck =
  | { ok: true; criteria: SearchCriteria }
  | { ok: false; errors: FormErrors };

function isFormField(key: string): key is FormFieldName {
  return (FORM_FIELDS as readonly string[]).includes(key);
}

function toFieldName(key: string): FormFieldName | null {
  const mapped: string = SCHEMA_TO_FIELD[key] ?? key;
  return isFormField(mapped) ? mapped : null;
}

/** Maps schema or server field keys (e.g. "endMinute") onto form field names. */
export function toFormErrors(raw: Record<string, string>): FormErrors {
  const errors: FormErrors = {};
  for (const [key, message] of Object.entries(raw)) {
    const field = toFieldName(key);
    if (field && !errors[field]) errors[field] = message;
  }
  return errors;
}

function requiredErrors(values: FormValues): FormErrors {
  const errors: FormErrors = {};
  for (const field of FORM_FIELDS) {
    if (values[field].trim() === "") errors[field] = "Required";
  }
  return errors;
}

function toCandidate(values: FormValues) {
  return {
    subject: values.subject.trim(),
    grade: Number(values.grade),
    day: values.day,
    startMinute: timeToMinutes(values.startTime),
    endMinute: timeToMinutes(values.endTime),
    startDate: values.startDate,
    endDate: values.endDate,
    city: values.city.trim(),
    zip: values.zip.trim(),
  };
}

/** Same schema the server runs, so the client only sends what the API will accept. */
export function validateForm(values: FormValues): FormCheck {
  const missing = requiredErrors(values);
  if (Object.keys(missing).length > 0) return { ok: false, errors: missing };

  const parsed = searchSchema.safeParse(toCandidate(values));
  if (parsed.success) return { ok: true, criteria: parsed.data };
  return { ok: false, errors: toFormErrors(fieldErrors(parsed.error)) };
}

/** Fills only the fields the parser recognised and leaves the rest as the user had them. */
export function applyParsedCriteria(
  current: FormValues,
  criteria: Partial<SearchCriteria>,
): FormValues {
  const next: FormValues = { ...current };
  if (criteria.subject !== undefined) next.subject = criteria.subject;
  if (criteria.grade !== undefined) next.grade = String(criteria.grade);
  if (criteria.day !== undefined) next.day = criteria.day;
  if (criteria.startMinute !== undefined) next.startTime = minutesToTime(criteria.startMinute);
  if (criteria.endMinute !== undefined) next.endTime = minutesToTime(criteria.endMinute);
  if (criteria.startDate !== undefined) next.startDate = criteria.startDate;
  if (criteria.endDate !== undefined) next.endDate = criteria.endDate;
  if (criteria.city !== undefined) next.city = criteria.city;
  if (criteria.zip !== undefined) next.zip = criteria.zip;
  return next;
}

export function withoutError(errors: FormErrors, field: FormFieldName): FormErrors {
  const next: FormErrors = { ...errors };
  delete next[field];
  return next;
}
