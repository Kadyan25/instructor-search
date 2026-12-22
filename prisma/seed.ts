import path from "node:path";
import { PrismaClient } from "@prisma/client";
import ExcelJS from "exceljs";
import { timeToMinutes } from "../lib/format";

const db = new PrismaClient();
const WORKBOOK = path.join(process.cwd(), "data", "Whizara_Instructor_Sample_Database.xlsx");

/** Made-up classes, not in the workbook. They give the search something to clash with. */
const SAMPLE_BOOKINGS: [string, string, string, number, number][] = [
  ["INS-001", "Sample: Grade 4 Robotics", "Monday", 960, 1020],
  ["INS-002", "Sample: Grade 7 Coding", "Tuesday", 840, 900],
  ["INS-003", "Sample: Grade 6 Game Design", "Monday", 960, 1020],
  ["INS-006", "Sample: Grade 8 Media Art", "Monday", 840, 900],
  ["INS-008", "Sample: Grade 5 AI Club", "Tuesday", 900, 960],
  ["INS-009", "Sample: Grade 10 Engineering", "Wednesday", 900, 960],
  ["INS-012", "Sample: Grade 9 Entrepreneurship", "Friday", 840, 900],
];

function rows(book: ExcelJS.Workbook, name: string): string[][] {
  const sheet = book.getWorksheet(name);
  if (!sheet) throw new Error(`Missing sheet: ${name}`);
  const result: string[][] = [];
  sheet.eachRow((row, index) => {
    const cells = Array.from({ length: sheet.columnCount }, (_, i) => row.getCell(i + 1).text.trim());
    if (index > 1 && cells[0]) result.push(cells);
  });
  return result;
}

/** "3:00 PM" -> 900 */
function parseTime(value: string): number {
  const match = value.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) throw new Error(`Unreadable time: ${value}`);
  const hour = (Number(match[1]) % 12) + (match[3].toUpperCase() === "PM" ? 12 : 0);
  return timeToMinutes(`${hour}:${match[2]}`);
}

const list = (value: string) => value.split(/[,;]/).map((v) => v.trim()).filter(Boolean);

function parseBand(value: string) {
  const [low, high = low] = value.split("-").map((v) => (v === "K" ? 0 : Number(v)));
  return { minGrade: low, maxGrade: high };
}

async function seedInstructor(row: string[], windows: string[][]) {
  const [externalId, name, email, subjects, bands, address, zip] = row;
  const [city, street, state] = address.split(",").map((v) => v.trim());
  const relations = {
    gradeBands: list(bands).map(parseBand),
    availability: windows
      .filter((w) => w[0] === externalId)
      .map(([, day, from, until]) => ({
        day,
        startMinute: parseTime(from),
        endMinute: parseTime(until),
      })),
    bookings: SAMPLE_BOOKINGS.filter((b) => b[0] === externalId).map(
      ([, title, day, startMinute, endMinute]) => ({
        title,
        day,
        startMinute,
        endMinute,
        startDate: new Date("2027-01-04"),
        endDate: new Date("2027-06-11"),
      }),
    ),
  };
  await db.instructor.create({
    data: {
      externalId,
      name,
      email,
      street,
      city,
      state,
      zip,
      subjects: {
        connectOrCreate: list(subjects).map((s) => ({ where: { name: s }, create: { name: s } })),
      },
      gradeBands: { create: relations.gradeBands },
      availability: { create: relations.availability },
      bookings: { create: relations.bookings },
    },
  });
}

/** Resets to the sample data, so running it twice never duplicates records. */
async function main() {
  const book = new ExcelJS.Workbook();
  await book.xlsx.readFile(WORKBOOK);
  const windows = rows(book, "Availability");
  await db.instructor.deleteMany();
  await db.subject.deleteMany();
  for (const row of rows(book, "Instructors")) await seedInstructor(row, windows);
  process.stdout.write(
    `Seeded ${await db.instructor.count()} instructors, ${await db.availability.count()} windows\n`,
  );
}

main()
  .catch((error: unknown) => {
    process.stderr.write(`${String(error)}\n`);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
