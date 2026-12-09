/**
 * Cross-browser hero checks (Phase 17): run with `npm run test:browsers` (Chromium, Firefox,
 * WebKit). A compact subset of tests/hero.spec.ts plus the six sections, with motion enabled.
 */
import { test, expect, type Page } from "@playwright/test";
import { motionOn, motionReduced } from "./motion-pref";

test.use({ contextOptions: { reducedMotion: "no-preference" }, storageState: motionOn });

async function scrollTo(page: Page, p: number) {
  return page.evaluate((p) => {
    const hero = document.getElementById("home")!;
    const top = hero.getBoundingClientRect().top + scrollY;
    window.scrollTo({ top: top + p * (hero.offsetHeight - innerHeight), behavior: "instant" });
    return Math.round(p * (Number(hero.dataset.heroFrames) - 1)) + 1;
  }, p);
}
async function settlesAt(page: Page, expected: number) {
  await expect
    .poll(async () => Math.abs(Number(await page.locator("#home").getAttribute("data-hero-frame")) - expected), { timeout: 30_000 })
    .toBeLessThanOrEqual(1);
}

test("scrub maps scroll to frames both ways", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#home")).toHaveAttribute("data-hero-state", "ready", { timeout: 30_000 });
  for (const p of [0, 0.5, 1, 0.25, 0]) await settlesAt(page, await scrollTo(page, p));
  await page.screenshot({ path: test.info().outputPath("hero-start.png") });
});

test("a desk hotspot works from the keyboard", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#home")).toHaveAttribute("data-hero-state", "ready", { timeout: 30_000 });
  // Hotspots hide under the header and over readable copy, so look for a point in the tilt where
  // the laptop's hotspot is shown (it is, for most of the sequence).
  const laptop = page.locator("[data-spot='laptop']");
  for (const p of [0.2, 0.3, 0.4, 0.5]) {
    await settlesAt(page, await scrollTo(page, p));
    if (await laptop.isVisible()) break;
  }
  await expect(laptop).toBeVisible();
  await laptop.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#projects$/);
});

test("every section renders and nothing overflows; leaving tears the player down", async ({ page }) => {
  await page.goto("/");
  for (const id of ["about", "projects", "journey", "contact"]) {
    await page.locator(`#${id}`).scrollIntoViewIfNeeded();
    await expect(page.locator(`#${id}-title`)).toBeVisible();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  await page.goto("/projects");
  expect(await page.evaluate(() => "__hero" in window)).toBe(false);
});

test("reduced motion: static hero, no frames requested", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ reducedMotion: "reduce", storageState: motionReduced(baseURL) });
  const page = await context.newPage();
  const frames: string[] = [];
  page.on("request", (r) => /\/hero\/v1\/(desktop|mobile)\//.test(r.url()) && frames.push(r.url()));
  await page.goto("/");
  await page.waitForTimeout(1000);
  await expect(page.locator("#home canvas")).toHaveCount(0);
  expect(frames).toEqual([]);
  await context.close();
});
