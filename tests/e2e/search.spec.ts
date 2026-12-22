import { expect, test } from "@playwright/test";
import { resultNames, search, searchForm } from "./helpers";

test("the brief's example returns matches ordered by location", async ({ page }) => {
  await search(page);
  await expect(resultNames(page)).toHaveText(["Ava Martinez", "Lucas Kim", "Mia Johnson"]);
});

test("a result shows the details the brief asks for", async ({ page }) => {
  await search(page);
  const card = page.locator("article").filter({ hasText: "Ava Martinez" });
  for (const text of ["Engineering, Robotics", "3-5, 6-8", "4827 Willow Creek Avenue", "Same ZIP code", "Monday"]) {
    await expect(card).toContainText(text);
  }
});

test("a booked class removes the instructor from that slot", async ({ page }) => {
  // Ava's sample booking is Monday 4-5 PM.
  await search(page, { start: "16:00", end: "17:00" });
  await expect(resultNames(page).first()).toBeVisible();
  await expect(resultNames(page).filter({ hasText: "Ava Martinez" })).toHaveCount(0);
});

test("results can be sorted and filtered", async ({ page }) => {
  await search(page);
  await page.getByLabel("Sort by").selectOption({ label: "Name (A-Z)" });
  await expect(resultNames(page)).toHaveText(["Ava Martinez", "Lucas Kim", "Mia Johnson"]);
  await page.getByLabel("City").last().selectOption("Oakland");
  await expect(resultNames(page)).toHaveText(["Mia Johnson"]);
  await expect(page.getByText("Showing 1 of 3")).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(resultNames(page)).toHaveCount(3);
});

test("a misspelt description fills the form", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Describe the class").fill("robtics 10th grade mondy 2pm in sacremento");
  await page.getByRole("button", { name: "Fill form from description" }).click();
  const form = searchForm(page);
  await expect(form.getByLabel("Subject")).toHaveValue("Robotics");
  await expect(form.getByLabel("Grade")).toHaveValue("10");
  await expect(form.getByLabel("Weekday")).toHaveValue("Monday");
  await expect(form.getByLabel("Start time")).toHaveValue("14:00");
  await expect(form.getByLabel("School city")).toHaveValue("Sacramento");
});

test("invalid times are reported", async ({ page }) => {
  await search(page, { start: "15:00", end: "14:00" });
  await expect(page.getByText("End time must be after start time")).toBeVisible();
});

test("the search page fits a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await search(page);
  await expect(resultNames(page)).toHaveCount(3);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
