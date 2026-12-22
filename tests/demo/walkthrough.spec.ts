import { expect, test, type Page } from "@playwright/test";
import { EXAMPLE, resultNames, search, searchForm } from "../e2e/helpers";

const STEP_PAUSE_MS = 2_500;

// The banner lives in sessionStorage so it survives the full-page navigations
// that the search and instructor pages trigger.
const CAPTION_SETUP = `
(() => {
  const render = () => {
    const text = sessionStorage.getItem("demoCaption");
    if (!text || !document.body) return;
    let el = document.getElementById("demo-caption");
    if (!el) {
      el = document.createElement("div");
      el.id = "demo-caption";
      Object.assign(el.style, {
        position: "fixed",
        top: "12px",
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: "2147483647",
        background: "rgba(15, 23, 42, 0.92)",
        color: "#ffffff",
        padding: "12px 22px",
        borderRadius: "12px",
        font: "600 18px system-ui, sans-serif",
        maxWidth: "90%",
        textAlign: "center",
        pointerEvents: "none",
        boxShadow: "0 8px 24px rgba(0, 0, 0, 0.25)",
      });
      document.body.appendChild(el);
    }
    el.textContent = text;
  };
  window.addEventListener("demo-caption", render);
  document.addEventListener("DOMContentLoaded", render);
  render();
})();
`;

async function caption(page: Page, text: string) {
  await page.evaluate((message: string) => {
    sessionStorage.setItem("demoCaption", message);
    window.dispatchEvent(new Event("demo-caption"));
  }, text);
  await page.waitForTimeout(STEP_PAUSE_MS);
}

async function pause(page: Page, ms = STEP_PAUSE_MS) {
  await page.waitForTimeout(ms);
}

test("walkthrough of the instructor search app", async ({ page }) => {
  await page.addInitScript({ content: CAPTION_SETUP });
  await page.goto("/");

  await caption(
    page,
    `1. Search: ${EXAMPLE.subject}, grade ${EXAMPLE.grade}, ${EXAMPLE.day} ${EXAMPLE.start}-${EXAMPLE.end}, Sacramento 95814`,
  );
  await search(page);
  await expect(resultNames(page).first()).toBeVisible();
  await pause(page);

  await caption(page, "2. Results are ordered by location. Scrolling through the list.");
  await expect(resultNames(page)).toHaveCount(3);
  await resultNames(page).last().scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 300);
  await pause(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await pause(page, 1_000);

  await caption(page, "3. Sort the results by name (A-Z).");
  await page.locator("#sort").selectOption("name");
  await expect(resultNames(page)).toHaveText(["Ava Martinez", "Lucas Kim", "Mia Johnson"]);
  await pause(page);

  await caption(page, "4. Filter by city: Oakland.");
  await page.locator("#filter-city").selectOption("Oakland");
  await expect(resultNames(page)).toHaveText(["Mia Johnson"]);
  await expect(page.getByText("Showing 1 of 3")).toBeVisible();
  await pause(page);

  await caption(page, "5. Clear the filters. All three instructors are back.");
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(resultNames(page)).toHaveCount(3);
  await pause(page);

  await caption(page, "6. Booked classes: Monday 16:00-17:00 is taken, so Ava Martinez is excluded.");
  await search(page, { start: "16:00", end: "17:00" });
  await expect(resultNames(page).first()).toBeVisible();
  await expect(resultNames(page).filter({ hasText: "Ava Martinez" })).toHaveCount(0);
  await pause(page);

  await page.goto("/");
  await caption(page, "7. Describe the class in plain text, with typos. The form fills itself.");
  const description = page.getByLabel("Describe the class");
  await description.pressSequentially("robtics 5th grade mondy 2pm in sacremento", { delay: 60 });
  await pause(page, 1_000);
  await page.getByRole("button", { name: "Fill form from description" }).click();

  const form = searchForm(page);
  await expect(form.getByLabel("Subject")).toHaveValue("Robotics");
  await expect(form.getByLabel("Grade")).toHaveValue("5");
  await expect(form.getByLabel("Weekday")).toHaveValue("Monday");
  await expect(form.getByLabel("Start time")).toHaveValue("14:00");
  await expect(form.getByLabel("School city")).toHaveValue("Sacramento");
  await pause(page);

  await caption(page, "8. Instructors page: open an instructor's edit form, then cancel. Nothing is saved.");
  await page.goto("/instructors");
  await expect(page.getByRole("button", { name: "Add instructor", exact: true })).toBeEnabled();
  await pause(page, 1_500);
  await page.getByRole("button", { name: "Edit", exact: true }).first().click();
  await expect(page.getByRole("button", { name: "Save instructor" })).toBeVisible();
  await pause(page);
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.getByRole("button", { name: "Save instructor" })).toBeHidden();

  await caption(page, "Walkthrough complete.");
  await pause(page, 2_000);
});
