import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import type { Day, InstructorDTO } from "@/lib/types";
import type { InstructorInput } from "@/lib/validation";

// Kept as one value so the Prisma payload type and the query stay in step.
const instructorInclude = {
  subjects: { select: { name: true }, orderBy: { name: "asc" } },
  gradeBands: { orderBy: { minGrade: "asc" } },
  availability: { orderBy: { startMinute: "asc" } },
  bookings: { orderBy: { startDate: "asc" } },
} satisfies Prisma.InstructorInclude;

type InstructorRecord = Prisma.InstructorGetPayload<{ include: typeof instructorInclude }>;

/** Date-only columns come back as UTC midnight, so the UTC date is the calendar date. */
function toDateString(value: Date): string {
  return value.toISOString().slice(0, 10);
}

export function toDTO(record: InstructorRecord): InstructorDTO {
  return {
    id: record.id,
    name: record.name,
    email: record.email,
    street: record.street,
    city: record.city,
    state: record.state,
    zip: record.zip,
    subjects: record.subjects.map((s) => s.name),
    gradeBands: record.gradeBands.map((b) => ({ minGrade: b.minGrade, maxGrade: b.maxGrade })),
    // Stored days are only ever written from the validated DAYS list.
    availability: record.availability.map((a) => ({
      day: a.day as Day,
      startMinute: a.startMinute,
      endMinute: a.endMinute,
    })),
    bookings: record.bookings.map((b) => ({
      title: b.title,
      day: b.day as Day,
      startMinute: b.startMinute,
      endMinute: b.endMinute,
      startDate: toDateString(b.startDate),
      endDate: toDateString(b.endDate),
    })),
  };
}

/** Picks only known fields, so request bodies never reach the database spread-in. */
function scalarsOf(input: InstructorInput) {
  return {
    name: input.name,
    email: input.email,
    street: input.street,
    city: input.city,
    state: input.state,
    zip: input.zip,
  };
}

/**
 * Reuses the stored spelling, so "coding" and "Coding" stay one subject. Used inside the
 * instructor write, so a failed save leaves no new subject behind.
 */
async function subjectLinks(names: string[]) {
  const stored = await db.subject.findMany({ select: { name: true } });
  const byKey = new Map(stored.map((s) => [s.name.toLowerCase(), s.name]));
  const chosen = new Map(
    names.map((name) => [name.toLowerCase(), byKey.get(name.toLowerCase()) ?? name]),
  );
  return [...chosen.values()].map((name) => ({ where: { name }, create: { name } }));
}

export async function listInstructors(): Promise<InstructorDTO[]> {
  const records = await db.instructor.findMany({
    orderBy: { name: "asc" },
    include: instructorInclude,
  });
  return records.map(toDTO);
}

export async function getInstructor(id: string): Promise<InstructorDTO | null> {
  const record = await db.instructor.findUnique({ where: { id }, include: instructorInclude });
  return record ? toDTO(record) : null;
}

export async function listSubjects(): Promise<string[]> {
  const rows = await db.subject.findMany({ orderBy: { name: "asc" }, select: { name: true } });
  return rows.map((row) => row.name);
}

export async function createInstructor(input: InstructorInput): Promise<InstructorDTO> {
  const record = await db.instructor.create({
    data: {
      ...scalarsOf(input),
      subjects: { connectOrCreate: await subjectLinks(input.subjects) },
      gradeBands: { create: input.gradeBands },
      availability: { create: input.availability },
    },
    include: instructorInclude,
  });
  return toDTO(record);
}

/**
 * Grade bands and availability are replaced wholesale. Bookings are not in the
 * edit form, so they are left alone here.
 */
export async function updateInstructor(id: string, input: InstructorInput): Promise<InstructorDTO> {
  const subjects = await subjectLinks(input.subjects);
  const record = await db.instructor.update({
    where: { id },
    data: {
      ...scalarsOf(input),
      subjects: { set: [], connectOrCreate: subjects },
      gradeBands: { deleteMany: {}, create: input.gradeBands },
      availability: { deleteMany: {}, create: input.availability },
    },
    include: instructorInclude,
  });
  return toDTO(record);
}

export async function deleteInstructor(id: string): Promise<void> {
  await db.instructor.delete({ where: { id } });
}
