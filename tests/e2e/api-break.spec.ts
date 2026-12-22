import { expect, test } from "@playwright/test";

const base = {
  name: "E2E Break Instructor",
  email: "break@example.com",
  street: "1 Test St",
  city: "Davis",
  state: "CA",
  zip: "95616",
  subjects: ["Coding"],
  gradeBands: [{ minGrade: 1, maxGrade: 2 }],
  availability: [],
};

test.afterEach(async ({ request }) => {
  const response = await request.get("/api/instructors");
  const { instructors } = (await response.json()) as { instructors: { id: string; name: string }[] };
  for (const item of instructors.filter((i) => i.name === base.name)) {
    await request.delete(`/api/instructors/${item.id}`);
  }
});

const subjects = async (request: import("@playwright/test").APIRequestContext) =>
  ((await (await request.get("/api/options")).json()) as { subjects: string[] }).subjects;

test("bad requests get a 4xx and no internal detail", async ({ request }) => {
  const calls = [
    request.post("/api/search", { data: "{not json", headers: { "content-type": "application/json" } }),
    request.post("/api/search", { data: {} }),
    request.post("/api/parse-query", { data: { text: "x".repeat(5000) } }),
    request.post("/api/instructors", { data: { ...base, role: "admin" } }),
    request.put("/api/instructors/does-not-exist", { data: base }),
    request.delete("/api/instructors/does-not-exist"),
  ];
  for (const response of await Promise.all(calls)) {
    expect(response.status(), response.url()).toBeGreaterThanOrEqual(400);
    expect(response.status(), response.url()).toBeLessThan(500);
    expect(await response.text()).not.toMatch(/prisma|stack|node_modules/i);
  }
});

test("a duplicate email in different case is refused", async ({ request }) => {
  const response = await request.post("/api/instructors", {
    data: { ...base, email: "AVA.MARTINEZ@example.com" },
  });
  expect(response.status()).toBe(409);
});

test("subjects differing only by case do not multiply", async ({ request }) => {
  await request.post("/api/instructors", { data: { ...base, subjects: ["coding", "CODING"] } });
  expect((await subjects(request)).filter((s) => s.toLowerCase() === "coding")).toEqual(["Coding"]);
});

test("a rejected save leaves no new subject behind", async ({ request }) => {
  await request.put("/api/instructors/does-not-exist", { data: { ...base, subjects: ["Ghost"] } });
  expect(await subjects(request)).not.toContain("Ghost");
});
