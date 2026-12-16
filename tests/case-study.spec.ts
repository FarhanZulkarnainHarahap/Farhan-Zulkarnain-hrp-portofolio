/** /projects/[slug] (Fase 6.4): case study rendered on the server from the fixture API. */
import { test, expect } from "@playwright/test";
import projectsFixture from "./fixtures/projects.json";
import { initialHtml, setScenario, withFixtureApi } from "./helpers/fixture";

withFixtureApi();

const projects = projectsFixture.data;
const slug = (title: string) =>
  title
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
const kasirku = projects[0];

test("initial HTML has the H1, chapters, features and the generated OG image", async ({
  request,
}) => {
  const html = await initialHtml(request, `/projects/${slug(kasirku.title)}`);
  expect(html).toContain(`${kasirku.title}</h1>`);
  for (const heading of ["Problem", "Solution", "Features", "Tech stack", "Result"])
    expect(html).toContain(`>${heading}</h2>`);
  // Every feature is in the HTML (no "show all"); emoji group headings become group titles.
  expect(html).toContain(kasirku.features[1].trim());
  expect(html).toContain(kasirku.features.at(-1)!.trim());
  expect(html).not.toContain(">Show all");
  // Fase 9.3: generated case-study OG image (title, case type, project image).
  expect(html).toMatch(
    new RegExp(
      `property="og:image" content="[^"]*/projects/${slug(kasirku.title)}/opengraph-image`,
    ),
  );
  expect(html).toContain(
    `rel="canonical" href="https://farhanzulkarnainhrp.com/projects/${slug(kasirku.title)}"`,
  );
});

test("hero, spec sheet, grouped features and the next-project teaser follow API order", async ({
  page,
}) => {
  await page.goto(`/projects/${slug(kasirku.title)}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    kasirku.title,
  );
  const crumbs = page.getByRole("navigation", { name: "Breadcrumb" });
  await expect(crumbs.getByRole("link", { name: "Projects" })).toHaveAttribute(
    "href",
    "/projects",
  );
  await expect(
    page.getByRole("link", { name: /Visit live site/ }),
  ).toHaveAttribute("href", kasirku.demoUrl!);
  await expect(page.getByRole("link", { name: /View source/ })).toHaveAttribute(
    "href",
    kasirku.repoUrl!,
  );
  const aside = page.getByRole("complementary", { name: "Project details" });
  await expect(aside).toContainText("Stack");
  await expect(aside).toContainText("2026");
  await expect(aside).toContainText("Live");
  // Grouped features: "🛒 Point of Sale" is a group title without the emoji, items all visible.
  const features = page.getByRole("region", { name: "Features" });
  const firstGroup = kasirku.features[0].replace(/^[^A-Za-z0-9]+/, "").trim();
  await expect(features.getByRole("heading", { level: 3, name: firstGroup })).toBeVisible();
  await expect(features.getByText(kasirku.features.at(-1)!.trim(), { exact: true })).toBeVisible();
  // Stack as a categorised spec table (the API's own "Frontend"/"Backend" headings).
  const stack = page.getByRole("region", { name: "Tech stack" });
  await expect(stack.getByText("Frontend", { exact: true })).toBeVisible();
  await expect(stack.getByText("Backend", { exact: true })).toBeVisible();
  // First project: no previous; the teaser leads to the second one.
  const more = page.getByRole("navigation", { name: "More projects" });
  await expect(more.getByText("Previous project")).toHaveCount(0);
  await more
    .getByRole("link", { name: new RegExp(projects[1].title.trim()) })
    .click();
  await expect(page).toHaveURL(
    new RegExp(`/projects/${slug(projects[1].title)}$`),
  );
  await expect(
    page
      .getByRole("navigation", { name: "More projects" })
      .getByText("Previous project"),
  ).toBeVisible();
});

test("chapters without content are hidden; the last case study leads back to the first", async ({ page }) => {
  const plain = projects[projects.length - 1]; // no problem/solution/result, no features
  await page.goto(`/projects/${slug(plain.title)}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(plain.title);
  for (const heading of ["Problem", "Solution", "Result", "Features", "Tech stack", "Screens"])
    await expect(
      page.getByRole("heading", { level: 2, name: heading }),
    ).toHaveCount(0);
  await expect(
    page.getByRole("navigation", { name: "More projects" }).getByRole("link", { name: new RegExp(projects[0].title) }),
  ).toHaveAttribute("href", `/projects/${slug(projects[0].title)}`);
});

test("extreme data: long title, 32 tags, 94 features, broken image", async ({
  page,
  request,
}) => {
  await setScenario(request, { scenario: "extreme" });
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto(
    "/projects/an-extremely-long-project-title-that-keeps-going-well-past-two-lines-on-any-card-width",
  );
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText("Image unavailable").first()).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: "Solution" }),
  ).toHaveCount(0);
  await expect(page.getByText("Feature 94", { exact: true })).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("gallery: several images from the API, ratio-locked frames, lightbox with keyboard and buttons", async ({
  page,
}) => {
  // The fixture's first project carries an optional `images` list (the future API field).
  await page.goto(`/projects/${slug(kasirku.title)}`);
  const screens = page.getByRole("region", { name: "Screens" });
  await expect(screens).toContainText("3 images");
  const figures = screens.locator("figure");
  await expect(figures).toHaveCount(2);
  // Both images in the justified row share one height (columns follow the ratios).
  await figures.first().scrollIntoViewIfNeeded();
  const [a, b] = await Promise.all([0, 1].map((i) => figures.nth(i).locator("button").boundingBox()));
  expect(Math.abs(a!.height - b!.height)).toBeLessThan(1.5);
  expect(Math.abs(a!.height - (a!.width * 1200) / 1600)).toBeLessThan(2);

  await figures.first().getByRole("button").click();
  const dialog = page.getByRole("dialog", { name: "Project images" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("02 / 03");
  await expect(dialog.getByRole("button", { name: "Close" })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(dialog).toContainText("03 / 03");
  await page.keyboard.press("ArrowRight");
  await expect(dialog).toContainText("01 / 03");
  await dialog.getByRole("button", { name: "Previous image" }).click();
  await expect(dialog).toContainText("03 / 03");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  // Focus goes back to the image that opened the viewer.
  await expect(figures.first().getByRole("button")).toBeFocused();
});

test("lead image: framed at its own ratio, no CLS, no device assets", async ({
  browser,
}) => {
  for (const width of [390, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await context.newPage();
    const assets: string[] = [];
    page.on("request", (r) => {
      const path = new URL(r.url()).pathname;
      if (path.startsWith("/3d/")) assets.push(path);
    });
    await page.addInitScript(() => {
      (window as unknown as { __cls: number }).__cls = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[])
          if (!entry.hadRecentInput) (window as unknown as { __cls: number }).__cls += entry.value;
      }).observe({ type: "layout-shift", buffered: true });
    });
    await page.goto(`/projects/${slug(kasirku.title)}`);
    const media = page.locator("[data-case-media]");
    await media.scrollIntoViewIfNeeded();
    await page.waitForLoadState("networkidle");

    const frame = media.locator("button").first();
    // Hairline frame: an inset 1px outline over the image (no border, so no extra size).
    await expect(frame).toHaveCSS("outline-width", "1px");
    expect(Number.parseFloat(await frame.evaluate((el) => getComputedStyle(el).borderTopLeftRadius))).toBeGreaterThan(0);
    const shot = media.getByRole("img", { name: `${kasirku.title} screenshot` });
    await expect(shot).toBeVisible();
    await expect(shot).toHaveCSS("object-fit", "cover");
    // The frame has the screenshot's own ratio (measured on the server), or 16:10 when unknown.
    const box = (await frame.boundingBox())!;
    const natural = await shot.evaluate((img: HTMLImageElement) => img.naturalWidth / img.naturalHeight);
    const ratio = box.width / box.height;
    expect(Math.abs(ratio - natural) < 0.03 || Math.abs(ratio - 1.6) < 0.03).toBe(true);

    expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBeLessThan(0.01);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(page.locator("[data-device-mockup], .device-shadow, [data-device-screen]")).toHaveCount(0);
    expect(assets).toEqual([]);
    await context.close();
  }
});

test("unknown slug renders the shared 404 inside the site frame", async ({
  page,
}) => {
  const response = await page.goto("/projects/this-project-does-not-exist");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "This page doesn't exist.",
  );
  await expect(page.getByRole("banner")).toHaveCount(1);
  await expect(page.getByRole("contentinfo")).toHaveCount(1);
});

test("sitemap lists every case study", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const project of projects)
    expect(xml).toContain(`/projects/${slug(project.title)}</loc>`);
});
