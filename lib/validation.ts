import { z } from "zod";
import { DAYS } from "./types";

const minute = z.number().int().min(0).max(1439);
const day = z.enum(DAYS);
const grade = z.number().int().min(0).max(12);
const zip = z.string().regex(/^\d{5}$/, "ZIP must be 5 digits");
const text = z.string().trim().min(1, "Required").max(120);
const date = z.iso.date("Enter a valid date");

const endAfterStart = (value: { startMinute: number; endMinute: number }) =>
  value.endMinute > value.startMinute;
const timeError = { message: "End time must be after start time", path: ["endMinute"] };

function includesWeekday(startDate: string, endDate: string, weekday: string): boolean {
  const current = new Date(`${startDate}T00:00:00Z`);
  const last = new Date(`${endDate}T00:00:00Z`);
  for (let i = 0; i < 7 && current <= last; i++) {
    if (DAYS[(current.getUTCDay() + 6) % 7] === weekday) return true;
    current.setUTCDate(current.getUTCDate() + 1);
  }
  return false;
}

export const searchSchema = z
  .strictObject({
    subject: text,
    grade,
    day,
    startMinute: minute,
    endMinute: minute,
    startDate: date,
    endDate: date,
    city: text,
    zip,
  })
  .refine(endAfterStart, timeError)
  .refine((v) => v.endDate >= v.startDate, {
    message: "End date must be on or after start date",
    path: ["endDate"],
  })
  .refine((v) => v.endDate < v.startDate || includesWeekday(v.startDate, v.endDate, v.day), {
    message: "The date range does not include that weekday",
    path: ["day"],
  });

const windowSchema = z
  .strictObject({ day, startMinute: minute, endMinute: minute })
  .refine(endAfterStart, timeError);

const bandSchema = z
  .strictObject({ minGrade: grade, maxGrade: grade })
  .refine((v) => v.maxGrade >= v.minGrade, {
    message: "Highest grade must not be below the lowest",
    path: ["maxGrade"],
  });

export const instructorSchema = z.strictObject({
  name: text,
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email").max(160)),
  street: text,
  city: text,
  state: z.literal("CA"),
  zip,
  subjects: z.array(text).min(1, "Pick at least one subject").max(20),
  gradeBands: z.array(bandSchema).min(1, "Add at least one grade band").max(13),
  availability: z.array(windowSchema).max(40),
});

export type InstructorInput = z.infer<typeof instructorSchema>;

export const querySchema = z.strictObject({ text: z.string().trim().min(1).max(300) });

/** Flattens Zod issues to { "gradeBands.0.maxGrade": "message" }. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  return Object.fromEntries(error.issues.map((i) => [i.path.join("."), i.message]));
}
