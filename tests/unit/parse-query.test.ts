import { describe, expect, it } from "vitest";
import { parseQuery } from "../../services/parse-query";

const SUBJECTS = ["Robotics", "Coding", "AI", "Media Art", "Game Development", "Engineering"];
const parse = (text: string) => parseQuery(text, SUBJECTS).criteria;

describe("parseQuery", () => {
  it("reads a full sentence", () => {
    expect(
      parse("Robotics for grade 5 on Monday 2pm to 3pm in Sacramento 95814, Jan 1, 2027 to Jul 1, 2027"),
    ).toEqual({
      subject: "Robotics",
      grade: 5,
      day: "Monday",
      startMinute: 840,
      endMinute: 900,
      city: "Sacramento",
      zip: "95814",
      startDate: "2027-01-01",
      endDate: "2027-07-01",
    });
  });

  it("tolerates spelling mistakes", () => {
    expect(parse("robtics 5th grade mondy sacremento")).toEqual({
      subject: "Robotics",
      grade: 5,
      day: "Monday",
      city: "Sacramento",
    });
  });

  it.each([
    ["2-3pm", 840, 900],
    ["11-1pm", 660, 780],
    ["9:30am to 11am", 570, 660],
    ["at 2", 840, 900],
  ])("reads the time %s", (text, startMinute, endMinute) => {
    expect(parse(text)).toEqual({ startMinute, endMinute });
  });

  it("matches two-word subjects", () => {
    expect(parse("game developmnt class").subject).toBe("Game Development");
  });

  it.each([
    ["grade 1", 1],
    ["grade 10", 10],
    ["1st grade", 1],
    ["10th grade", 10],
    ["grade 12th", 12],
  ])("keeps numbers exact in %s", (text, grade) => {
    expect(parse(text)).toEqual({ grade });
  });

  it.each(["grade 100", "grade 13", "grade 0"])("ignores the invalid %s", (text) => {
    expect(parse(text).grade).toBeUndefined();
  });

  it("does not read a grade range as a time", () => {
    expect(parse("grades 3-5 coding")).toEqual({ subject: "Coding", grade: 3 });
  });

  it("does not guess short words", () => {
    expect(parse("a class at my school")).toEqual({});
  });
});
