import { expect, test, type Page } from "@playwright/test";
import { resultNames, search } from "./helpers";

const NAME = "E2E Test Instructor";
const SATURDAY = { day: "Saturday" };

const card = (page: Page) => page.locator("article").filter({ hasText: NAME });

async function addInstructor(page: Page) {
  await page.goto("/instructors");
  await page.getByRole("button", { name: /add instructor/i }).first().click();
  await page.getByLabel("Name", { exact: true }).fill(NAME);
  await page.getByLabel("Email", { exact: true }).fill(`e2e-${Date.now()}@example.com`);
  await page.getByLabel("Street address").fill("1 Test Street");
  // The list has its own filter box, so match the form's field exactly.
  await page.getByLabel("City", { exact: true }).fill("Sacramento");
  await page.getByLabel("ZIP code").fill("95814");
  await page.getByLabel("Robotics", { exact: true }).check();
  const addBand = page.getByRole("button", { name: "Add grade band" });
  if ((await page.getByLabel("Lowest grade").count()) === 0) await addBand.click();
  await page.getByLabel("Lowest grade").selectOption("3");
  await page.getByLabel("Highest grade").selectOption("5");
  const addWindow = page.getByRole("button", { name: "Add availability" });
  if ((await page.getByLabel("Day", { exact: true }).count()) === 0) await addWindow.click();
  await page.getByLabel("Day", { exact: true }).selectOption("Saturday");
  await page.getByLabel("Start time").fill("09:00");
  await page.getByLabel("End time").fill("17:00");
  await page.getByRole("button", { name: "Save instructor" }).click();
  await expect(card(page)).toBeVisible();
}

// Removes leftovers even when a test fails halfway, so later runs start clean.
test.afterEach(async ({ request }) => {
  const response = await request.get("/api/instructors");
  const { instructors } = (await response.json()) as { instructors: { id: string; name: string }[] };
  for (const item of instructors.filter((i) => i.name === NAME)) {
    await request.delete(`/api/instructors/${item.id}`);
  }
});

test("adding, editing and deleting an instructor changes later searches", async ({ page }) => {
  page.on("dialog", (dialog) => dialog.accept());
  await addInstructor(page);

  await search(page, SATURDAY);
  await expect(resultNames(page)).toHaveText([NAME]);

  await page.goto("/instructors");
  await card(page).getByRole("button", { name: "Edit" }).click();
  await page.getByLabel("Start time").fill("16:00");
  await page.getByRole("button", { name: "Save instructor" }).click();
  // Wait for the saved card; the button text changes while saving, so it cannot be the signal.
  await expect(card(page)).toContainText("4:00 PM");

  await search(page, SATURDAY);
  await expect(page.getByText(/no instructor matches/i)).toBeVisible();

  await page.goto("/instructors");
  await card(page).getByRole("button", { name: "Delete" }).click();
  await expect(card(page)).toHaveCount(0);
});
