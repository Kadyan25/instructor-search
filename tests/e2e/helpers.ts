import { expect, type Page } from "@playwright/test";

export const searchForm = (page: Page) => page.getByRole("form", { name: "Class requirements" });

export const resultNames = (page: Page) => page.locator("article h3");

interface Search {
  subject: string;
  grade: string;
  day: string;
  start: string;
  end: string;
}

export const EXAMPLE: Search = {
  subject: "Robotics",
  grade: "5",
  day: "Monday",
  start: "14:00",
  end: "15:00",
};

export async function search(page: Page, values: Partial<Search> = {}) {
  const criteria = { ...EXAMPLE, ...values };
  await page.goto("/");
  const form = searchForm(page);
  // Options arrive from the database; selecting before then would fail.
  await expect(form.getByRole("option", { name: criteria.subject })).toBeAttached();
  await form.getByLabel("Subject").selectOption(criteria.subject);
  await form.getByLabel("Grade").selectOption(criteria.grade);
  await form.getByLabel("Weekday").selectOption(criteria.day);
  await form.getByLabel("Start time").fill(criteria.start);
  await form.getByLabel("End time").fill(criteria.end);
  await form.getByLabel("Start date").fill("2027-01-01");
  await form.getByLabel("End date").fill("2027-07-01");
  await form.getByLabel("School city").fill("Sacramento");
  await form.getByLabel("School ZIP").fill("95814");
  await form.getByRole("button", { name: "Search instructors" }).click();
}
