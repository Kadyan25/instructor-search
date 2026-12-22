import path from "node:path";
import ExcelJS from "exceljs";
import { expect, test } from "@playwright/test";
import type { InstructorDTO } from "../../lib/types";

const WORKBOOK = path.join(process.cwd(), "data", "Whizara_Instructor_Sample_Database.xlsx");

/** "1:00 PM" -> 780 */
function minutes(value: string): number {
  const [, hour, minute, half] = /(\d+):(\d+)\s*(AM|PM)/.exec(value) ?? [];
  return ((Number(hour) % 12) + (half === "PM" ? 12 : 0)) * 60 + Number(minute);
}

/** Reads the workbook directly, so the check does not depend on the seed script. */
async function sheetTimetable() {
  const book = new ExcelJS.Workbook();
  await book.xlsx.readFile(WORKBOOK);
  const names = new Map<string, string>();
  book.getWorksheet("Instructors")?.eachRow((row, i) => {
    if (i > 1 && row.getCell(1).text) names.set(row.getCell(1).text, row.getCell(2).text);
  });
  const windows: { name: string; day: string; start: number; end: number }[] = [];
  book.getWorksheet("Availability")?.eachRow((row, i) => {
    const name = names.get(row.getCell(1).text);
    if (i === 1 || !name) return;
    const [day, from, until] = [2, 3, 4].map((c) => row.getCell(c).text);
    windows.push({ name, day, start: minutes(from), end: minutes(until) });
  });
  return windows;
}

test("stored availability is exactly the workbook's timetable", async ({ request }) => {
  const { instructors } = (await (await request.get("/api/instructors")).json()) as {
    instructors: InstructorDTO[];
  };
  const stored = instructors.flatMap((i) =>
    i.availability.map((w) => `${i.name} ${w.day} ${w.startMinute}-${w.endMinute}`),
  );
  const sheet = (await sheetTimetable()).map((w) => `${w.name} ${w.day} ${w.start}-${w.end}`);
  expect(sheet).toHaveLength(24);
  expect(stored.sort()).toEqual(sheet.sort());
});

test("search follows every window in the workbook", async ({ request }) => {
  test.setTimeout(300_000); // 72 searches against a remote database
  const { instructors } = (await (await request.get("/api/instructors")).json()) as {
    instructors: InstructorDTO[];
  };
  for (const window of await sheetTimetable()) {
    const person = instructors.find((i) => i.name === window.name)!;
    const found = async (startMinute: number, endMinute: number) => {
      const response = await request.post("/api/search", {
        data: {
          subject: person.subjects[0],
          grade: person.gradeBands[0].minGrade,
          day: window.day,
          startMinute,
          endMinute,
          startDate: "2027-01-01",
          endDate: "2027-07-01",
          city: person.city,
          zip: person.zip,
        },
      });
      const body = (await response.json()) as { results: { instructor: { name: string } }[] };
      return body.results.some((r) => r.instructor.name === window.name);
    };
    const label = `${window.name} ${window.day}`;
    expect(await found(window.start, window.end), `${label} whole window`).toBe(true);
    expect(await found(window.start - 1, window.end), `${label} starts early`).toBe(false);
    expect(await found(window.start, window.end + 1), `${label} ends late`).toBe(false);
  }
});
