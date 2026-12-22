import { describe, expect, it } from "vitest";
import type { BookingDTO, InstructorDTO } from "../../lib/types";
import { chatSearch } from "../../services/chat-search";
import { cityForZip, distanceMiles, isCaliforniaZip } from "../../services/locations";
import { matchInstructors } from "../../services/matching";
import { parseQuery } from "../../services/parse-query";

const SUBJECTS = ["Robotics", "Coding", "AI", "Media Art", "Game Development", "Engineering"];
const ask = (text: string) => chatSearch(INSTRUCTORS, parseQuery(text, SUBJECTS));
const names = (text: string) => ask(text).results.map((r) => r.instructor.name);

const base: InstructorDTO = {
  id: "",
  name: "",
  email: "x@example.com",
  street: "1 Main St",
  city: "Sacramento",
  state: "CA",
  zip: "95814",
  subjects: [],
  gradeBands: [],
  availability: [],
  bookings: [],
};

const mondayBooking: BookingDTO = {
  title: "Booked",
  day: "Monday",
  startMinute: 840,
  endMinute: 900,
  startDate: "2027-01-04",
  endDate: "2027-06-30",
};

const INSTRUCTORS: InstructorDTO[] = [
  {
    ...base,
    id: "ava",
    name: "Ava",
    zip: "95814",
    subjects: ["Robotics"],
    gradeBands: [{ minGrade: 3, maxGrade: 5 }],
    availability: [
      { day: "Monday", startMinute: 780, endMinute: 1080 },
      { day: "Tuesday", startMinute: 540, endMinute: 720 },
    ],
  },
  {
    ...base,
    id: "ben",
    name: "Ben",
    city: "Oakland",
    zip: "94612",
    subjects: ["Coding"],
    gradeBands: [{ minGrade: 6, maxGrade: 8 }],
    availability: [{ day: "Wednesday", startMinute: 840, endMinute: 960 }],
  },
  {
    ...base,
    id: "cara",
    name: "Cara",
    city: "Fresno",
    zip: "93721",
    subjects: ["Robotics"],
    gradeBands: [{ minGrade: 1, maxGrade: 5 }],
    availability: [{ day: "Monday", startMinute: 900, endMinute: 1020 }],
  },
  {
    ...base,
    id: "dana",
    name: "Dana",
    zip: "95816",
    subjects: ["Robotics"],
    gradeBands: [{ minGrade: 3, maxGrade: 5 }],
    availability: [{ day: "Monday", startMinute: 780, endMinute: 1080 }],
    bookings: [mondayBooking],
  },
];

describe("chatSearch: what is recognised", () => {
  it("returns nobody and asks for detail when nothing is recognised", () => {
    const response = ask("a class at my school");
    expect(response.results).toEqual([]);
    expect(response.missing).toEqual(["subject", "grade", "day", "time", "location"]);
    expect(response.notes).toHaveLength(1);
  });

  it("treats a date alone as not enough to search", () => {
    const response = ask("Jan 1, 2027");
    expect(response.results).toEqual([]);
    expect(response.notes).toHaveLength(1);
  });

  it("lists missing fields in plain words", () => {
    expect(ask("robotics on monday").missing).toEqual(["grade", "time", "location"]);
  });

  it("filters on subject alone and leaves other criteria open", () => {
    const response = ask("robotics");
    expect(names("robotics")).toEqual(["Ava", "Cara", "Dana"]);
    expect(response.results.every((r) => r.tier === "any" && r.distanceMiles === null)).toBe(true);
    expect(response.notes).toEqual([]);
  });

  it("filters on grade alone", () => {
    expect(names("grade 1 robotics")).toEqual(["Cara"]);
  });

  it("keeps every instructor whose band covers the grade", () => {
    expect(names("robotics for grade 4")).toEqual(["Ava", "Cara", "Dana"]);
  });
});

describe("chatSearch: days and times", () => {
  it("matches any window on the day when no time is given", () => {
    expect(names("robotics on Monday")).toEqual(["Ava", "Cara", "Dana"]);
  });

  it("returns nobody when no instructor is free that day", () => {
    const response = ask("coding on Monday");
    expect(response.results).toEqual([]);
    expect(response.notes).toEqual([]);
  });

  it("matches a covering window on any day when no day is given", () => {
    expect(names("2pm to 3pm")).toEqual(["Ava", "Ben", "Dana"]);
  });

  it("excludes a booked clash when both day and time are known", () => {
    expect(names("robotics on Monday 2pm to 3pm")).toEqual(["Ava"]);
  });

  it("does not exclude for a booking when the time is missing", () => {
    expect(names("robotics on Monday")).toContain("Dana");
  });

  it("treats a booking outside the search dates as no clash", () => {
    expect(names("robotics on Monday 2pm to 3pm, Jan 1, 2027 to Jan 3, 2027")).toEqual(["Ava", "Dana"]);
  });

  it("returns a full sentence match with its location tier", () => {
    const response = ask(
      "Robotics for grade 5 on Monday 2pm to 3pm in Sacramento 95814, Jan 1, 2027 to Jul 1, 2027",
    );
    expect(response.results.map((r) => [r.instructor.name, r.tier])).toEqual([["Ava", "zip"]]);
    expect(response.missing).toEqual([]);
    expect(response.notes).toEqual([]);
  });
});

describe("chatSearch: location", () => {
  it("drops a ZIP outside California and says so", () => {
    const response = ask("robotics 10001");
    expect(response.notes).toEqual(["ZIP 10001 is outside California, so it was ignored."]);
    expect(response.understood).not.toContain("ZIP: 10001");
    expect(response.missing).toContain("location");
    expect(response.results.map((r) => r.instructor.name)).toEqual(["Ava", "Cara", "Dana"]);
  });

  it("fills in an approximate city from a California ZIP", () => {
    const response = ask("robotics 95814");
    expect(response.notes).toEqual(["Location for ZIP 95814 is approximate (near Sacramento)"]);
    expect(response.results.map((r) => [r.instructor.name, r.tier])).toEqual([
      ["Ava", "zip"],
      ["Dana", "city"],
      ["Cara", "other"],
    ]);
    expect(response.results[2].distanceMiles).not.toBeNull();
  });

  it("uses a typed city over the city implied by the ZIP", () => {
    const response = ask("robotics in Fresno 95814");
    expect(response.notes).toEqual([]);
    expect(response.results[0].instructor.name).toBe("Ava");
  });

  it("ranks by ZIP area even when no city is known for the ZIP", () => {
    const response = ask("robotics 92299");
    expect(response.notes).toEqual(["No city is known near ZIP 92299, so distances are not shown."]);
    expect(response.results.map((r) => r.instructor.name)).toEqual(["Ava", "Cara", "Dana"]);
    expect(response.results.every((r) => r.distanceMiles === null)).toBe(true);
  });

  it("finds nearby instructors from a ZIP alone, nearest first", () => {
    expect(names("95814")).toEqual(["Ava", "Dana", "Ben", "Cara"]);
  });
});

describe("matchInstructors with partial criteria", () => {
  const ava = INSTRUCTORS[0];

  it("matches everyone with no criteria, with no location reason", () => {
    const [result] = matchInstructors([ava], {});
    expect(result.tier).toBe("any");
    expect(result.distanceMiles).toBeNull();
    expect(result.reasons).toEqual([]);
  });

  it("names the free window when only a day is given", () => {
    const [result] = matchInstructors([ava], { day: "Tuesday" });
    expect(result.reasons).toContain("Free Tuesday 9:00 AM to 12:00 PM");
  });
});

describe("location helpers", () => {
  it.each(["90000", "95814", "96199"])("accepts the California ZIP %s", (zip) => {
    expect(isCaliforniaZip(zip)).toBe(true);
  });

  it.each(["89999", "96200", "9581", "abcde", "958 14"])("rejects %s", (zip) => {
    expect(isCaliforniaZip(zip)).toBe(false);
  });

  it.each([
    ["95814", "Sacramento"],
    ["90001", "Los Angeles"],
    ["94107", "San Francisco"],
    ["96150", "Redding"],
  ])("maps the ZIP %s to %s", (zip, city) => {
    expect(cityForZip(zip)).toBe(city);
  });

  it.each(["92299", "10001", "96200"])("has no city for %s", (zip) => {
    expect(cityForZip(zip)).toBeNull();
  });

  it("returns null distance when a city is unknown", () => {
    expect(distanceMiles("Sacramento", "Atlantis")).toBeNull();
  });
});
