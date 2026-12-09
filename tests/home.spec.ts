/**
 * Home (Midnight Ocean, Phase 03/08–12): one page, six parts in order, server-rendered from the
 * fixture API (tests/fixture-api.mjs). Runs with reduced motion (playwright.config.ts) unless a
 * test opts in. A guard fails a test whose browser contacts the production API.
 */
import { test, expect } from "@playwright/test";
import { withFixtureApi, setScenario } from "./helpers/fixture";
import { motionOn } from "./motion-pref";
import projectsFixture from "./fixtures/projects.json";
import experiencesFixture from "./fixtures/experiences.json";

withFixtureApi();

const ORDER = ["home", "about", "projects", "journey", "contact"];

test("initial HTML (no JavaScript) has every section in order with API data", async ({ request }) => {
  const html = await (await request.get("/")).text();
  expect(html).toContain("Building digital experiences. Bringing order to data.</h1>");
  const positions = ORDER.map((id) => html.indexOf(`id="${id}"`));
  for (const p of positions) expect(p).toBeGreaterThan(-1);
  expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  expect(html.indexOf("<footer")).toBeGreaterThan(positions.at(-1)!);
  for (const project of projectsFixture.data.slice(0, 5)) expect(html).toContain(project.title.trim());
  for (const name of ["PostgreSQL", "Tailwind CSS", "Next.js"]) expect(html).toContain(name);
  for (const role of experiencesFixture.data) expect(html).toContain(role.title);
  expect(html).toContain("Skip intro");
  expect(html).toContain("Send a message");
});

test("without JavaScript every section is readable and nothing is hidden", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, reducedMotion: "no-preference", storageState: motionOn });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  for (const id of ORDER.slice(1)) {
    const heading = page.locator(`#${id} h2`).first();
    await heading.scrollIntoViewIfNeeded();
    await expect(heading).toBeVisible();
    expect(await heading.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  }
  await expect(page.locator("#hero-title")).toBeVisible();
  await context.close();
});

test("hero: one H1, proof from the API, CTAs and skip link reach their sections", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByTestId("hero-proof")).toContainText(`${projectsFixture.data.length} projects`);
  await page.getByRole("link", { name: "Explore Projects" }).click();
  await expect(page).toHaveURL(/#projects$/);
  await expect(page.locator("#projects-title")).toBeInViewport();
  await page.goBack();
  await expect(page).toHaveURL(/\/$|#home$/);
  // Skip intro is the first focusable element inside the hero.
  const first = await page.locator("#home").evaluate((el) => (el.querySelector("a, button") as HTMLElement).textContent?.trim());
  expect(first).toBe("Skip intro");
  await page.getByRole("link", { name: "Skip intro" }).click();
  await expect(page).toHaveURL(/#about$/);
  await expect(page.locator("#about-title")).toBeInViewport();
});

test("navigation anchors, deep links and browser history", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Main" });
  for (const [label, id] of [["About", "about"], ["Projects", "projects"], ["Journey", "journey"], ["Contact", "contact"]]) {
    await nav.getByRole("link", { name: label }).click();
    await expect(page).toHaveURL(new RegExp(`#${id}$`));
    await expect(page.locator(`#${id}-title`)).toBeInViewport();
  }
  await page.goBack();
  await expect(page).toHaveURL(/#journey$/);
  await page.goto("/#journey");
  await expect(page.locator("#journey-title")).toBeInViewport();
  // Hire Me is the amber CTA to the contact section.
  await page.getByRole("banner").getByRole("link", { name: "Hire Me" }).click();
  await expect(page).toHaveURL(/#contact$/);
  // From a standalone page the anchors return to the home sections.
  await page.goto("/journey");
  await nav.getByRole("link", { name: "Projects" }).click();
  await expect(page).toHaveURL(/\/#projects$/);
  await expect(page.locator("#projects-title")).toBeInViewport();
});

test("projects: category filters with counts, live status, demo labelled as sample data", async ({ page }) => {
  await page.goto("/#projects");
  const group = page.getByRole("group", { name: "Filter projects by category" });
  const all = group.getByRole("button", { name: /^All/ });
  await expect(all).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("projects-status")).toContainText(`of ${projectsFixture.data.length}`);
  await group.getByRole("button", { name: /^Full Stack/ }).click();
  await expect(group.getByRole("button", { name: /^Full Stack/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#projects [data-project]").first()).toBeVisible();
  // The fixture has no data-entry project: honest empty state, and the demo says it is sample data.
  await group.getByRole("button", { name: /^Data Entry/ }).click();
  await expect(page.getByText("No Data Entry projects yet.")).toBeVisible();
  const demo = page.getByTestId("data-demo");
  await expect(demo).toContainText("sample data, not client data");
  await demo.getByRole("button", { name: "Amount" }).click();
  await expect(demo.locator("th[aria-sort='ascending']")).toHaveCount(1);
  // Rapid toggling leaves exactly one list, no stale items.
  for (let i = 0; i < 6; i++) await group.getByRole("button", { name: i % 2 ? /^All/ : /^Full Stack/ }).click();
  await expect(page.locator("#projects [data-filter-swap]")).toHaveCount(1);
});

test("a failed collection stays inside its section and recovers with retry", async ({ page, request }) => {
  await setScenario(request, { scenario: "normal", fail: ["portofolios"] });
  await page.goto("/#projects");
  const section = page.locator("#projects");
  await expect(section.getByText("Projects couldn't be loaded.")).toBeVisible();
  await expect(page.locator("#about-title")).toBeVisible();
  await setScenario(request, { scenario: "normal" });
  await section.getByRole("button", { name: "Try again" }).click();
  await expect(section.getByText(projectsFixture.data[0].title.trim()).first()).toBeVisible();
});

test("journey lists experience with its real dates and projects as 'added to portfolio'", async ({ page }) => {
  await page.goto("/#journey");
  const list = page.getByTestId("journey-list");
  await expect(list.locator("[data-kind='experience']")).toHaveCount(experiencesFixture.data.length);
  await expect(list).toContainText("Added to portfolio");
  // Oldest first.
  await expect(list.locator("[data-milestone]").first()).toContainText("Oldest Role");
});

test("contact desk: lamp toggles, envelope focuses the form, decorative clicks send nothing", async ({ page }) => {
  const posts: string[] = [];
  page.on("request", (r) => r.method() === "POST" && posts.push(r.url()));
  await page.goto("/#contact");
  const lamp = page.getByRole("button", { name: "Desk lamp", exact: true });
  await expect(lamp).toHaveAttribute("aria-pressed", "true");
  await lamp.click();
  await expect(lamp).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: "Open the envelope" }).click();
  await expect(page.locator("#contact form input").first()).toBeFocused();
  expect(posts).toEqual([]);
});
