/**
 * Hero frame engine and desk hotspots (Phase 06/07). Motion is enabled in these tests (the default
 * project uses reduced motion). Assertions read the player's own state (data-hero-* attributes and
 * window.__hero), not class names alone.
 */
import { test, expect, type Page } from "@playwright/test";
import { withFixtureApi } from "./helpers/fixture";
import { motionOn, motionReduced } from "./motion-pref";

withFixtureApi();
test.use({ contextOptions: { reducedMotion: "no-preference" }, storageState: motionOn });

async function ready(page: Page) {
  await expect(page.locator("#home")).toHaveAttribute("data-hero-state", "ready", { timeout: 20_000 });
}

/** Scroll so the hero track is at `p` (0..1); returns the expected 1-based frame. */
async function scrollTo(page: Page, p: number) {
  return page.evaluate((p) => {
    const hero = document.getElementById("home")!;
    const top = hero.getBoundingClientRect().top + scrollY;
    const travel = hero.offsetHeight - innerHeight;
    window.scrollTo({ top: top + p * travel, behavior: "instant" });
    const frames = Number(hero.dataset.heroFrames);
    return Math.round(p * (frames - 1)) + 1;
  }, p);
}

async function frameNow(page: Page) {
  return Number(await page.locator("#home").getAttribute("data-hero-frame"));
}

async function settlesAt(page: Page, expected: number) {
  // Every frame in the sequence must be loadable; allow ±1 for rounding at the settle boundary.
  try {
    await expect.poll(async () => Math.abs((await frameNow(page)) - expected), { timeout: 15_000 }).toBeLessThanOrEqual(1);
  } catch (error) {
    // Evidence for a failure: where the page actually is, the frame that position maps to, and
    // what the player thinks (target, shown, settle loop).
    const state = await page.evaluate(() => {
      const hero = document.getElementById("home")!;
      const top = hero.getBoundingClientRect().top + scrollY;
      const travel = hero.offsetHeight - innerHeight;
      const live = Math.round(Math.min(1, Math.max(0, (scrollY - top) / travel)) * (Number(hero.dataset.heroFrames) - 1)) + 1;
      return { scrollY, top, travel, live, stats: (window as unknown as { __hero?: { stats: () => object } }).__hero?.stats() };
    });
    throw new Error(`${(error as Error).message}\nexpected frame ${expected}; page state: ${JSON.stringify(state)}`);
  }
}

/** Pause the hero's idle breathing: it moves the hotspots (which ride along with the scene) by a
 *  fraction of a pixel every frame, which Playwright's "stable" actionability check never accepts. */
async function freezeIdle(page: Page) {
  await page.addStyleTag({ content: ".hero__scene-idle { animation-play-state: paused !important; }" });
}

/** The entrance timeline has played out (the scene's settle from scale 1.06 has a long, sub-pixel
 *  tail). A pointer action before that meets a moving target: Playwright retries it with a forced
 *  scrollIntoView, which scrolls the page and so moves the camera. */
async function entranceDone(page: Page) {
  await expect(page.locator("#home")).toHaveAttribute("data-alive", "");
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { __motion: { activeTweens: () => number } }).__motion.activeTweens()))
    .toBe(0);
}

test("scroll maps to frames at 0/25/50/75/100% forward and reverse, and stops when settled", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  expect(await page.locator("html").getAttribute("class")).toContain("hero-scrub");
  await expect(page.locator("#home canvas")).toHaveCount(1);
  for (const p of [0, 0.25, 0.5, 0.75, 1]) await settlesAt(page, await scrollTo(page, p));
  for (const p of [0.75, 0.5, 0.25, 0]) await settlesAt(page, await scrollTo(page, p));
  // At rest: the settle loop has left gsap.ticker (no per-frame work while nothing moves).
  await expect.poll(() => page.evaluate(() => (window as unknown as { __hero: { stats: () => { ticking: boolean } } }).__hero.stats().ticking)).toBe(false);
});

test("rapid scrolling settles on the final position; the stage stays pinned", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  // Rapid back-and-forth wheel input that stays inside the hero track (≈ +200 px per 3 steps).
  for (let i = 0; i < 25; i++) await page.mouse.wheel(0, i % 3 === 2 ? -300 : 250);
  // Compare against the live scroll position (wheel scrolling may still be landing).
  const gap = () =>
    page.evaluate(() => {
      const hero = document.getElementById("home")!;
      const top = hero.getBoundingClientRect().top + scrollY;
      const p = Math.min(1, Math.max(0, (scrollY - top) / (hero.offsetHeight - innerHeight)));
      const expected = Math.round(p * (Number(hero.dataset.heroFrames) - 1)) + 1;
      return Math.abs(Number(hero.dataset.heroFrame) - expected);
    });
  await expect.poll(gap, { timeout: 15_000 }).toBeLessThanOrEqual(1);
  const expected = Number(await page.locator("#home").getAttribute("data-hero-frame"));
  const stageTop = await page.locator("[data-hero-stage]").evaluate((el) => el.getBoundingClientRect().top);
  if (expected < Number(await page.locator("#home").getAttribute("data-hero-frames"))) expect(Math.abs(stageTop)).toBeLessThan(2);
});

test("off screen the player suspends (no subscription, decoded cache released) and resumes", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await page.locator("#journey").scrollIntoViewIfNeeded();
  type HeroStats = { active: boolean; decoded: number };
  const heroStats = () => page.evaluate(() => (window as unknown as { __hero: { stats: () => HeroStats } }).__hero.stats());
  await expect.poll(async () => (await heroStats()).active).toBe(false);
  expect((await heroStats()).decoded).toBe(0);
  await settlesAt(page, await scrollTo(page, 0.4));
  expect((await heroStats()).active).toBe(true);
});

test("text overlay fades for the reveal and returns on the way back", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await scrollTo(page, 0.6);
  await expect.poll(() => page.locator(".hero__content").evaluate((el) => getComputedStyle(el).opacity)).toBe("0");
  await scrollTo(page, 0);
  await expect.poll(() => page.locator(".hero__content").evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("resize to a portrait viewport switches to the mobile sequence", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await expect(page.locator("#home")).toHaveAttribute("data-hero-variant", "desktop");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator("#home")).toHaveAttribute("data-hero-variant", "mobile");
  await ready(page);
  await settlesAt(page, await scrollTo(page, 0.5));
});

test("slow network: poster and text first, frames later", async ({ page }) => {
  await page.route("**/hero/v1/desktop/**", async (route) => {
    await new Promise((r) => setTimeout(r, 600));
    await route.continue();
  });
  await page.goto("/");
  await expect(page.locator("[data-hero-poster] img")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await ready(page);
});

test("missing media: static hero with poster and every control, no pin", async ({ page }) => {
  await page.route("**/hero/v1/manifest.json", (route) => route.fulfill({ status: 404, body: "" }));
  await page.goto("/");
  await expect(page.locator("#home")).toHaveAttribute("data-hero-state", "error");
  await expect(page.locator("html")).not.toHaveClass(/hero-scrub/);
  await expect(page.locator("#home canvas")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Explore Projects" })).toBeVisible();
  await page.getByRole("link", { name: "Skip intro" }).click();
  await expect(page.locator("#about-title")).toBeInViewport();
});

test("anchors work through the pinned hero; leaving the page tears the player down", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Journey" }).click();
  await expect(page.locator("#journey-title")).toBeInViewport();
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Home" }).click();
  await expect(page.locator("#hero-title")).toBeInViewport();
  await page.getByRole("link", { name: "All projects" }).first().click();
  await expect(page).toHaveURL(/\/projects$/);
  const after = await page.evaluate(() => ({
    hero: "__hero" in window,
    scrub: document.documentElement.classList.contains("hero-scrub"),
  }));
  expect(after).toEqual({ hero: false, scrub: false });
});

test("reduced motion: no player, no pin, no frame requests", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ reducedMotion: "reduce", storageState: motionReduced(baseURL) });
  const page = await context.newPage();
  const frames: string[] = [];
  page.on("request", (r) => /\/hero\/v1\/(desktop|mobile)\//.test(r.url()) && frames.push(r.url()));
  await page.goto("/");
  await page.waitForTimeout(800);
  await expect(page.locator("#home canvas")).toHaveCount(0);
  await expect(page.locator("html")).not.toHaveClass(/hero-scrub/);
  expect(frames).toEqual([]);
  await context.close();
});

test("desk hotspots: tracked, keyboard and touch operable, hidden when their object leaves", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  // Early in the tilt the laptop sits under the header and then behind the hero copy, where its
  // hotspot is withheld on purpose; from ~34 % of the track (copy faded) it is on show.
  await settlesAt(page, await scrollTo(page, 0.4));
  const laptop = page.locator("[data-spot='laptop']");
  await expect(laptop).toBeVisible();
  // Alignment: the hotspot sits on the laptop screen, in the middle of the frame at this point.
  const box = (await laptop.boundingBox())!;
  const vw = page.viewportSize()!.width;
  expect(Math.abs(box.x + box.width / 2 - vw / 2)).toBeLessThan(vw * 0.08);
  // Keyboard: focus shows the label, Enter follows the link and picks the Full Stack filter.
  await laptop.focus();
  await expect(laptop.locator(".hotspot__label")).toHaveCSS("opacity", "1");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#projects$/);
  await expect(page.getByRole("group", { name: "Filter projects by category" }).getByRole("button", { name: /^Full Stack/ })).toHaveAttribute("aria-pressed", "true");
  // The glide lands the section under the header (the root scroll-padding-top). Wait for it: a
  // script scroll during the glide is ignored by Lenis (only the visitor's own input interrupts).
  await expect
    .poll(() =>
      page.evaluate(() => {
        const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
        return Math.abs(document.getElementById("projects")!.getBoundingClientRect().top - pad);
      }),
    )
    .toBeLessThanOrEqual(2);
  await expect(page.locator("#projects")).toBeFocused();
  // At the end of the tilt the desk objects are out of view: their hotspots are hidden.
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await settlesAt(page, await scrollTo(page, 1));
  await expect(page.locator("[data-spot='report']")).toBeHidden();
  await expect(page.locator("[data-spot='notebook']")).toBeHidden();
});

test("lamp hotspot toggles aria-pressed without moving the camera", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await entranceDone(page);
  // Frozen well before the click: a hotspot that is still moving fails Playwright's stability
  // check, and the retry scrolls the page (scrollIntoView), which would move the camera.
  await freezeIdle(page);
  // The lamp head clears the header from ~52 % of the track; hotspots stay active until 62 %.
  await settlesAt(page, await scrollTo(page, 0.56));
  // Wait until the camera is fully at rest (settle loop asleep) before reading it.
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { __hero: { stats: () => { ticking: boolean } } }).__hero.stats().ticking))
    .toBe(false);
  await page.waitForTimeout(200);
  const lamp = page.locator("[data-spot='lamp']");
  await expect(lamp).toBeVisible();
  const before = await frameNow(page);
  // Pointer first, then keyboard (the pointer parallax is still easing toward the cursor after
  // the click, so a second pointer click would meet a moving target).
  await lamp.click();
  await expect(lamp).toHaveAttribute("aria-pressed", "true");
  await lamp.focus();
  await page.keyboard.press("Space");
  await expect(lamp).toHaveAttribute("aria-pressed", "false");
  expect(await frameNow(page)).toBe(before);
  // Nothing inside the stage scrolled (it clips instead of hiding, so it is not a scroll box).
  expect(await page.locator("[data-hero-stage]").evaluate((el) => [el.scrollLeft, el.scrollTop])).toEqual([0, 0]);
});
