import { describe, expect, it } from "vitest";
import type { InstructorDTO, SearchCriteria } from "../../lib/types";
import { instructorSchema, searchSchema } from "../../lib/validation";
import { matchInstructors } from "../../services/matching";
import { parseQuery } from "../../services/parse-query";

const SUBJECTS = ["Robotics", "Coding", "AI", "Media Art", "Engineering"];
const parse = (text: string) => parseQuery(text, SUBJECTS).criteria;

const search: SearchCriteria = {
  subject: "Robotics",
  grade: 5,
  day: "Monday",
  startMinute: 840,
  endMinute: 960,
  startDate: "2027-01-01",
  endDate: "2027-07-01",
  city: "  sacramento ",
  zip: "95814",
};

const person: InstructorDTO = {
  id: "1",
  name: "Test",
  email: "t@example.com",
  street: "1 Main",
  city: "Sacramento",
  state: "CA",
  zip: "95816",
  subjects: ["robotics"],
  gradeBands: [{ minGrade: 3, maxGrade: 5 }],
  availability: [{ day: "Monday", startMinute: 780, endMinute: 1080 }],
  bookings: [],
};

const form = {
  name: "A",
  email: "Ava.Martinez@Example.com",
  street: "1 Main",
  city: "Davis",
  state: "CA",
  zip: "95616",
  subjects: ["Coding"],
  gradeBands: [{ minGrade: 1, maxGrade: 2 }],
  availability: [],
};

describe("hostile typed queries", () => {
  it.each([
    "what days are free",
    "a reading class",
    "we need money",
    "a sunny room",
    "'; DROP TABLE Instructor; --",
    "<script>alert(1)</script>",
    "!!! ??? ...",
  ])("invents nothing from %s", (text) => {
    expect(parse(text)).toEqual({});
  });

  it.each(["2:75pm", "25:00 to 26:00", "13pm"])("rejects the impossible time %s", (text) => {
    expect(parse(text)).toEqual({});
  });

  it("understands kindergarten written as grade K", () => {
    expect(parse("grade K coding")).toEqual({ subject: "Coding", grade: 0 });
  });

  it("understands noon", () => {
    expect(parse("noon to 1pm")).toEqual({ startMinute: 720, endMinute: 780 });
  });

  it("survives a very long input", () => {
    expect(parse("robotics ".repeat(33)).subject).toBe("Robotics");
  });
});

describe("matching edge cases", () => {
  it("ignores case and stray spaces", () => {
    expect(matchInstructors([person], search).map((r) => r.tier)).toEqual(["city"]);
  });

  it("joins back-to-back windows into one", () => {
    const split = {
      ...person,
      availability: [
        { day: "Monday" as const, startMinute: 900, endMinute: 1020 },
        { day: "Monday" as const, startMinute: 780, endMinute: 900 },
      ],
    };
    expect(matchInstructors([split], search)).toHaveLength(1);
  });

  it("does not join windows with a gap between them", () => {
    const gap = {
      ...person,
      availability: [
        { day: "Monday" as const, startMinute: 780, endMinute: 885 },
        { day: "Monday" as const, startMinute: 900, endMinute: 1020 },
      ],
    };
    expect(matchInstructors([gap], search)).toHaveLength(0);
  });
});

describe("hostile form input", () => {
  it("lowercases email so the same address cannot be added twice", () => {
    expect(instructorSchema.parse(form).email).toBe("ava.martinez@example.com");
  });

  it.each([
    ["blank name", { name: "   " }],
    ["unknown field", { role: "admin" }],
    ["backwards grade band", { gradeBands: [{ minGrade: 5, maxGrade: 1 }] }],
    ["grade 13", { gradeBands: [{ minGrade: 1, maxGrade: 13 }] }],
    ["4-digit ZIP", { zip: "9561" }],
  ])("rejects a %s", (_label, change) => {
    expect(instructorSchema.safeParse({ ...form, ...change }).success).toBe(false);
  });

  it.each([
    ["impossible date", { startDate: "2027-02-30" }],
    ["range without the weekday", { startDate: "2027-01-05", endDate: "2027-01-06" }],
    ["zero-length class", { endMinute: 840 }],
    ["text for a grade", { grade: "5" }],
  ])("rejects a search with an %s", (_label, change) => {
    expect(searchSchema.safeParse({ ...search, city: "Davis", ...change }).success).toBe(false);
  });
});
