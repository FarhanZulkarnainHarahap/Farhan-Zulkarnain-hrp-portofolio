/**
 * Cross-browser motion checks (creative motion overhaul, Phase 15): run with
 * `npm run test:browsers` (Chromium, Firefox, WebKit). A compact subset of tests/motion.spec.ts
 * with motion enabled: Lenis on GSAP's clock, anchors and deep links landing under the header,
 * reveals that end fully shown, a pointer-aware card that springs back, ambient loops that pause
 * off screen, and no animation running at rest.
 */
import { test, expect, type Page } from "@playwright/test";
import { motionOn } from "./motion-pref";

test.use({ contextOptions: { reducedMotion: "no-preference" }, storageState: motionOn });

type MotionApi = { tier: () => string; lenis: () => boolean; triggers: () => number; activeTweens: () => number };
const motion = (page: Page) =>
  page.evaluate(() => {
    const m = (window as unknown as { __motion: MotionApi }).__motion;
    return { tier: m.tier(), lenis: m.lenis(), activeTweens: m.activeTweens() };
  });

/** Every split fragment (and the element itself) fully shown: opacity 1, visible, no offset. */
const fullyShown = (page: Page, selector: string) =>
  page.locator(selector).evaluate((el) =>
    [el, ...el.querySelectorAll<HTMLElement>("*")].every((node) => {
      const s = getComputedStyle(node);
      return s.opacity === "1" && s.visibility !== "hidden" && (s.transform === "none" || s.transform === "matrix(1, 0, 0, 1, 0, 0)");
    }),
  );

const headerHeight = (page: Page) => page.locator("[data-site-header]").evaluate((el) => el.getBoundingClientRect().height);
const topOf = (page: Page, selector: string) => page.locator(selector).evaluate((el) => Math.round(el.getBoundingClientRect().top));

test("smooth anchors land under the header, keep history and move focus", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/motion-ready/);
  expect(await motion(page)).toMatchObject({ tier: "desktop", lenis: true });
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Journey" }).click();
  await expect(page).toHaveURL(/#journey$/);
  const header = await headerHeight(page);
  await expect.poll(() => topOf(page, "#journey"), { timeout: 10_000 }).toBeLessThanOrEqual(Math.round(header) + 2);
  expect(await topOf(page, "#journey")).toBeGreaterThanOrEqual(0);
  await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe("journey");
});

test("a deep link lands under the header with its section shown", async ({ page }) => {
  await page.goto("/#contact");
  await expect(page.locator("html")).toHaveClass(/motion-ready/);
  const header = await headerHeight(page);
  await expect.poll(() => topOf(page, "#contact"), { timeout: 10_000 }).toBeLessThanOrEqual(Math.round(header) + 2);
  await expect(page.getByRole("button", { name: "Desk lamp", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Send message" })).toBeVisible();
});

test("section headings end fully shown and nothing runs at rest", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/motion-ready/);
  for (const id of ["about", "projects", "journey", "contact"]) {
    await page.locator(`#${id}`).scrollIntoViewIfNeeded();
    await expect.poll(() => fullyShown(page, `#${id}-title`), { timeout: 10_000 }).toBe(true);
  }
  await expect.poll(() => motion(page).then((m) => m.activeTweens), { timeout: 10_000 }).toBe(0);
});

test("a project card lifts on hover and springs back", async ({ page }) => {
  await page.goto("/#projects");
  await expect(page.locator("html")).toHaveClass(/motion-ready/);
  const lead = page.locator("#projects [data-project]").first();
  await lead.scrollIntoViewIfNeeded();
  const card = lead.locator(".interactive-card");
  const body = lead.locator(".interactive-card__body");
  const box = (await lead.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.3, { steps: 5 });
  await expect(card).toHaveAttribute("data-hover", "");
  await expect.poll(() => body.evaluate((el) => getComputedStyle(el).transform)).not.toBe("none");
  await page.mouse.move(2, 2, { steps: 5 });
  await expect(card).not.toHaveAttribute("data-hover", "");
  await expect.poll(() => body.evaluate((el) => getComputedStyle(el).transform), { timeout: 8_000 }).toBe("none");
});

test("ambient loops run on screen and pause off screen", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/motion-ready/);
  const steam = page.locator(".contact-desk .steam--1");
  await page.locator("#contact").scrollIntoViewIfNeeded();
  await expect(steam).toHaveCSS("animation-play-state", "running");
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(steam).toHaveCSS("animation-play-state", "paused");
});
