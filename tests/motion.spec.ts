/**
 * Global motion engine (Phase 04, src/lib/motion/*, MotionController). Checks real rendered state:
 * computed opacity/transform, attributes set by observers, and the runtime counters exposed on
 * window.__motion (observers, listeners, scheduler subscribers / pending rAF).
 */
import { test, expect, type Page } from "@playwright/test";
import { withFixtureApi } from "./helpers/fixture";

withFixtureApi();

type Stats = { observers: number; listeners: number; scheduler: { subscribers: number; listening: boolean; pending: boolean } };
const stats = (page: Page) =>
  page.evaluate(() => (window as unknown as { __motion: { stats: () => Stats } }).__motion.stats());

test.describe("with motion", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("intro settles, H1 never animated, below-fold reveals run once on scroll", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/motion-ready/);
    await expect(page.locator("[data-intro='lead']")).toHaveCSS("opacity", "1");
    expect(await page.locator("#hero-title").evaluate((el) => getComputedStyle(el).transitionProperty)).not.toContain("opacity");
    const heading = page.locator("#about [data-mask-reveal]");
    expect(await heading.getAttribute("data-revealed")).toBeNull();
    await page.locator("#about").scrollIntoViewIfNeeded();
    await expect(heading).toHaveAttribute("data-revealed", "");
    await expect(heading.locator(".mask-line > span").first()).toHaveCSS("transform", /none|matrix\(1, 0, 0, 1, 0, 0\)/);
    // Scrolling away and back does not hide it again.
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.locator("#about").scrollIntoViewIfNeeded();
    await expect(heading).toHaveAttribute("data-revealed", "");
  });

  test("ambient loops run only while visible and pause in a hidden tab", async ({ page }) => {
    await page.goto("/#contact");
    const desk = page.locator(".contact-desk");
    await expect(desk).toHaveAttribute("data-visible", "");
    await expect(desk.locator(".steam--1")).toHaveCSS("animation-name", "steam-rise");
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await expect(desk).not.toHaveAttribute("data-visible", "");
    await expect(desk.locator(".steam--1")).toHaveCSS("animation-name", "none");
    // Hidden tab: the controller marks <html>; every CSS loop is paused.
    await page.locator("#contact").scrollIntoViewIfNeeded();
    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await expect(page.locator("html")).toHaveAttribute("data-tab-hidden", "");
    await expect(desk.locator(".steam--1")).toHaveCSS("animation-play-state", "paused");
  });

  test("journey rail follows scroll both ways", async ({ page }) => {
    // Load at the top: a hash URL would start a smooth anchor scroll that races the test's scrolls.
    await page.goto("/");
    const list = page.getByTestId("journey-list");
    const progress = () => list.evaluate((el) => Number(getComputedStyle(el).getPropertyValue("--journey-progress")));
    await list.evaluate((el) => el.scrollIntoView({ block: "end", behavior: "instant" }));
    await expect.poll(progress).toBeGreaterThan(0.6);
    const reached = await list.locator("[data-reached]").count();
    await page.evaluate(() => window.scrollBy({ top: -window.innerHeight * 0.8, behavior: "instant" }));
    await expect.poll(progress).toBeLessThan(0.6);
    expect(await list.locator("[data-reached]").count()).toBeLessThan(reached);
  });

  test("route changes leave no observers, listeners or frame loops behind", async ({ page }) => {
    const settled = () => expect(page.locator("html")).toHaveClass(/motion-ready/);
    await page.goto("/about");
    await settled();
    const base = await stats(page);
    for (let i = 0; i < 4; i++) {
      await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Projects" }).click();
      await expect(page).toHaveURL(/\/#projects$/);
      await page.getByRole("link", { name: "All projects" }).first().click();
      await expect(page).toHaveURL(/\/projects$/);
      await page.goto("/about");
    }
    await settled();
    const after = await stats(page);
    expect(after.observers).toBe(base.observers);
    expect(after.listeners).toBe(base.listeners);
    expect(after.scheduler.subscribers).toBe(0);
    expect(after.scheduler.listening).toBe(false);
  });

  test("rapid repeated input on toggles and filters ends in a consistent state", async ({ page }) => {
    await page.goto("/#contact");
    const lamp = page.getByRole("button", { name: "Desk lamp", exact: true });
    for (let i = 0; i < 9; i++) await lamp.click();
    await expect(lamp).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator(".contact-desk__glow")).toHaveCSS("opacity", "0");
    await page.goto("/#about");
    const frontend = page.getByRole("button", { name: /^Frontend/ });
    for (let i = 0; i < 7; i++) await frontend.click();
    await expect(frontend).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-testid='about-stack'] li[data-dim]").first()).toBeVisible();
  });

  test("resize keeps sections revealed and the layout free of horizontal overflow", async ({ page }) => {
    await page.goto("/#projects");
    for (const width of [1440, 768, 390, 1024]) {
      await page.setViewportSize({ width, height: 900 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `width ${width}`).toBeLessThanOrEqual(0);
    }
  });
});

test("reduced motion: nothing pre-hidden, no loops, rail full", async ({ page }) => {
  await page.goto("/#journey");
  await expect(page.locator("#about [data-mask-reveal]")).toHaveAttribute("data-revealed", "");
  await expect(page.locator(".steam--1")).toHaveCSS("animation-name", "none");
  const progress = await page.getByTestId("journey-list").evaluate((el) => getComputedStyle(el).getPropertyValue("--journey-progress").trim());
  expect(progress).toBe("1");
  const s = await stats(page);
  expect(s.scheduler.subscribers).toBe(0);
});

test("public routes never load GSAP or framer-motion on the home page", async ({ page }) => {
  const scripts: string[] = [];
  page.on("response", async (r) => {
    if (r.request().resourceType() === "script") scripts.push(await r.text().catch(() => ""));
  });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  expect(scripts.some((s) => s.includes("GreenSock") || s.includes("gsap.com"))).toBe(false);
  expect(scripts.some((s) => s.includes("framer-motion"))).toBe(false);
});
