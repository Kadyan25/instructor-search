import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { resultNames, searchForm } from "./helpers";

interface ChatSearchBody {
  results: { instructor: { name: string } }[];
  understood: unknown;
  missing: unknown;
  notes: unknown;
}

const ROBOTICS_FULL = "robotics grade 5 monday 2pm to 3pm sacramento 95814";
const ROBOTICS_MISSPELT = "robtics grade 5 mondy 2pm to 3pm sacremento 95814";
const ROBOTICS_ZIP_ONLY = "robotics grade 5 monday 2pm 95816";

async function chatSearch(request: APIRequestContext, text: string) {
  const response = await request.post("/api/chat-search", { data: { text } });
  const raw = await response.text();
  return { status: response.status(), raw, body: JSON.parse(raw) as ChatSearchBody };
}

async function namesFor(request: APIRequestContext, text: string): Promise<string[]> {
  const { status, body } = await chatSearch(request, text);
  expect(status, text).toBe(200);
  return body.results.map((result) => result.instructor.name);
}

async function directSearch(page: Page, text: string) {
  await page.goto("/");
  await page.getByLabel("Describe the class").fill(text);
  await page.getByRole("button", { name: "Search directly" }).click();
}

async function formValues(page: Page) {
  const form = searchForm(page);
  await expect(form.getByRole("option", { name: "Robotics" })).toBeAttached();
  return {
    subject: await form.getByLabel("Subject").inputValue(),
    grade: await form.getByLabel("Grade").inputValue(),
    weekday: await form.getByLabel("Weekday").inputValue(),
    start: await form.getByLabel("Start time").inputValue(),
    end: await form.getByLabel("End time").inputValue(),
    city: await form.getByLabel("School city").inputValue(),
    zip: await form.getByLabel("School ZIP").inputValue(),
  };
}

// Expected names come from prisma/seed.ts and data/Whizara_Instructor_Sample_Database.xlsx.
// Robotics teachers on Monday 2-3 PM with grade 3-5 bands: Ava (1-6 PM), Mia (1-6 PM), Lucas (1-6 PM).
// Sophia and Charlotte have no Monday window. Ava's and Mia's sample classes start at 4 PM.
test.describe("typed request API", () => {
  test("the Robotics example returns Ava, Lucas and Mia in that order", async ({ request }) => {
    expect(await namesFor(request, ROBOTICS_FULL)).toEqual(["Ava Martinez", "Lucas Kim", "Mia Johnson"]);
  });

  test("a misspelt Robotics example returns the same order", async ({ request }) => {
    expect(await namesFor(request, ROBOTICS_MISSPELT)).toEqual(["Ava Martinez", "Lucas Kim", "Mia Johnson"]);
  });

  test("a ZIP-only location puts Lucas (95816) first and notes the location is approximate", async ({
    request,
  }) => {
    const { status, body } = await chatSearch(request, ROBOTICS_ZIP_ONLY);
    expect(status).toBe(200);
    expect(body.results[0]?.instructor.name).toBe("Lucas Kim");
    expect(JSON.stringify(body.notes)).toMatch(/approximate/i);
  });

  test("a subject alone returns every Robotics teacher", async ({ request }) => {
    const names = await namesFor(request, "robotics");
    expect(names).toEqual(expect.arrayContaining(["Ava Martinez", "Mia Johnson", "Sophia Williams", "Lucas Kim", "Charlotte Nguyen"]));
    expect(names).toHaveLength(5);
  });

  test("gibberish returns no cards and asks for more detail", async ({ request }) => {
    const { status, body, raw } = await chatSearch(request, "zxqv blorf wumbo");
    expect(status).toBe(200);
    expect(body.results).toEqual([]);
    expect(raw).toMatch(/so I can search/i);
  });

  test("a ZIP outside California is noted", async ({ request }) => {
    const { status, raw } = await chatSearch(request, "robotics grade 5 monday 2pm 10001");
    expect(status).toBe(200);
    expect(raw).toMatch(/california/i);
  });

  test("a hostile string returns 200 with no cards and no echoed markup", async ({ request }) => {
    const hostile = `<script>alert(1)</script>'; DROP TABLE "Instructor"; -- ' OR '1'='1`;
    const { status, body, raw } = await chatSearch(request, hostile);
    expect(status).toBe(200);
    expect(body.results).toEqual([]);
    expect(raw).not.toContain("<script>");
  });

  test("grade 10 and grade 1 give different results", async ({ request }) => {
    // Grade 10 Coding on Monday 2-3 PM: Ethan (2-5 PM) and James (1-4 PM).
    // Noah starts at 9 AM, Benjamin at 3 PM, and Liam clashes with his 2-3 PM Media Art booking.
    // No Coding teacher has a K-2 band, so grade 1 matches nobody.
    expect(await namesFor(request, "coding grade 10 monday 2pm")).toEqual(["Ethan Patel", "James Wilson"]);
    expect(await namesFor(request, "coding grade 1 monday 2pm")).toEqual([]);
  });
});

test.describe("search directly in the browser", () => {
  test("the full example shows ordered cards and the accuracy caveat", async ({ page }) => {
    await directSearch(page, ROBOTICS_FULL);
    await expect(resultNames(page)).toHaveText(["Ava Martinez", "Lucas Kim", "Mia Johnson"]);
    await expect(page.getByText("Chat search is not 100% accurate")).toBeVisible();
  });

  test("a subject alone says the other fields are any", async ({ page }) => {
    await directSearch(page, "robotics");
    await expect(resultNames(page).first()).toBeVisible();
    await expect(page.getByText("Not specified, so any:")).toBeVisible();
  });

  test("a direct search leaves the class form unchanged", async ({ page }) => {
    await page.goto("/");
    const before = await formValues(page);
    await page.getByLabel("Describe the class").fill(ROBOTICS_FULL);
    await page.getByRole("button", { name: "Search directly" }).click();
    await expect(resultNames(page)).toHaveCount(3);
    expect(await formValues(page)).toEqual(before);
  });

  test("the results fit a phone screen", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await directSearch(page, ROBOTICS_FULL);
    await expect(resultNames(page)).toHaveCount(3);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
