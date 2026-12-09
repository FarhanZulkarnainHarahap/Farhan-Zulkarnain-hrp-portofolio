/**
 * Site intro (components/site/SiteIntro.tsx, lib/motion/intro.ts): first public page of a visit,
 * CSS from first paint, hands off to the page entrance, skippable, never on a return visit within
 * 30 minutes, under the site's "Reduce motion" choice, or on auth pages.
 */
import { test, expect, type Page } from "@playwright/test";
import { withFixtureApi } from "./helpers/fixture";
import { motionReduced } from "./motion-pref";

withFixtureApi();

const fresh = { cookies: [], origins: [] };
const overlay = (page: Page) => page.locator(".site-intro");

test.describe("first visit", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" }, storageState: fresh });

  test("plays once, holds the hero entrance until it opens, then leaves the page usable", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/intro-playing/);
    await expect(overlay(page)).toBeVisible();
    await expect(overlay(page)).toHaveAttribute("aria-hidden", "true");
    // The hero entrance waits under the overlay (its eyebrow is still at its starting state).
    await expect(page.locator('[data-hero] [data-intro="eyebrow"]')).toHaveCSS("opacity", "0");
    // Opens by itself (~2.4 s) and removes itself.
    await expect(page.locator("html")).not.toHaveClass(/intro-playing/, { timeout: 6_000 });
    await expect(overlay(page)).toBeHidden();
    await expect(page.locator('[data-hero] [data-intro="eyebrow"]')).toHaveCSS("opacity", "1", { timeout: 4_000 });
    await expect(page.getByRole("link", { name: "Explore Projects" })).toBeVisible();
    expect(Number(await page.evaluate(() => localStorage.getItem("site-intro")))).toBeGreaterThan(0);

    // A return within the visit: no intro.
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/motion-ready/);
    await expect(page.locator("html")).not.toHaveClass(/intro-playing/);
    await expect(overlay(page)).toBeHidden();
  });

  test("any key skips it at once", async ({ page }) => {
    await page.goto("/about");
    await expect(overlay(page)).toBeVisible();
    await expect(page.locator("html")).toHaveClass(/motion-ready/);
    await page.keyboard.press("Space");
    await expect(page.locator("html")).not.toHaveClass(/intro-playing/, { timeout: 1_500 });
    await expect(overlay(page)).toBeHidden();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("not on auth pages", async ({ page }) => {
    await page.goto("/auth/login");
    await expect(page.locator("html")).not.toHaveClass(/intro-playing/);
  });
});

test.describe("reduce motion chosen", () => {
  test("no intro", async ({ browser, baseURL }) => {
    const state = motionReduced(baseURL);
    state.origins[0].localStorage = state.origins[0].localStorage.filter((item) => item.name !== "site-intro");
    const context = await browser.newContext({ storageState: state });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/motion-ready/);
    await expect(page.locator("html")).not.toHaveClass(/intro-playing/);
    await expect(overlay(page)).toBeHidden();
    await context.close();
  });
});
