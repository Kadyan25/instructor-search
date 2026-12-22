import { describe, expect, it } from "vitest";
import type { InstructorDTO, SearchCriteria } from "../../lib/types";
import { matchInstructors } from "../../services/matching";

const search: SearchCriteria = {
  subject: "Robotics",
  grade: 5,
  day: "Monday",
  startMinute: 840,
  endMinute: 900,
  startDate: "2027-01-01",
  endDate: "2027-07-01",
  city: "Sacramento",
  zip: "95814",
};

function instructor(overrides: Partial<InstructorDTO>): InstructorDTO {
  return {
    id: "1",
    name: "Test",
    email: "test@example.com",
    street: "1 Main St",
    city: "Sacramento",
    state: "CA",
    zip: "95814",
    subjects: ["Robotics"],
    gradeBands: [{ minGrade: 3, maxGrade: 5 }],
    availability: [{ day: "Monday", startMinute: 780, endMinute: 1080 }],
    bookings: [],
    ...overrides,
  };
}

const booking = (startMinute: number, endMinute: number, endDate = "2027-06-30") => ({
  title: "Booked",
  day: "Monday" as const,
  startMinute,
  endMinute,
  startDate: "2027-01-04",
  endDate,
});

const count = (overrides: Partial<InstructorDTO>, criteria = search) =>
  matchInstructors([instructor(overrides)], criteria).length;

describe("matchInstructors", () => {
  it("returns an instructor who meets every requirement", () => {
    expect(count({})).toBe(1);
  });

  it.each([
    ["another subject", { subjects: ["Coding"] }],
    ["another grade", { gradeBands: [{ minGrade: 6, maxGrade: 8 }] }],
    ["another day", { availability: [{ day: "Tuesday" as const, startMinute: 780, endMinute: 1080 }] }],
    ["part of the class only", { availability: [{ day: "Monday" as const, startMinute: 870, endMinute: 1080 }] }],
    ["a booked clash", { bookings: [booking(870, 930)] }],
  ])("excludes an instructor with %s", (_label, overrides) => {
    expect(count(overrides)).toBe(0);
  });

  it("accepts a window that exactly equals the class", () => {
    expect(count({ availability: [{ day: "Monday", startMinute: 840, endMinute: 900 }] })).toBe(1);
  });

  it("does not treat back-to-back bookings as a clash", () => {
    expect(count({ bookings: [booking(780, 840), booking(900, 960)] })).toBe(1);
  });

  it("ignores a booking that ended before the class starts", () => {
    const later = { ...search, startDate: "2027-07-01", endDate: "2027-12-01" };
    expect(count({ bookings: [booking(840, 900)] }, later)).toBe(1);
  });

  it("orders by same ZIP, then same city, then distance", () => {
    const results = matchInstructors(
      [
        instructor({ name: "Fresno", city: "Fresno", zip: "93721" }),
        instructor({ name: "Oakland", city: "Oakland", zip: "94612" }),
        instructor({ name: "City", zip: "95816" }),
        instructor({ name: "Zip" }),
      ],
      search,
    );
    expect(results.map((r) => r.instructor.name)).toEqual(["Zip", "City", "Oakland", "Fresno"]);
  });
});
