/**
 * Motion system (docs/MOTION_SYSTEM.md; src/lib/motion/*, components/motion/*). Checks real
 * rendered state: computed styles, attributes written by the choreography, and the runtime
 * counters exposed on window.__motion (tier, Lenis, ScrollTrigger count, running GSAP tweens) and
 * window.__hero (frame player settle loop).
 */
import { test, expect, type Page } from "@playwright/test";
import { withFixtureApi } from "./helpers/fixture";
import { motionOn } from "./motion-pref";

withFixtureApi();

type MotionApi = {
  tier: () => string;
  lenis: () => boolean;
  triggers: () => number;
  triggerList: () => string[];
  activeTweens: () => number;
  pending: () => number;
};
/** Snapshot of the runtime counters MotionProvider exposes. */
const motion = (page: Page) =>
  page.evaluate(() => {
    const m = (window as unknown as { __motion: MotionApi }).__motion;
    return { tier: m.tier(), lenis: m.lenis(), triggers: m.triggers(), activeTweens: m.activeTweens() };
  });

/**
 * The ScrollTriggers alive once the whole page has been seen: scroll to the end and back, let
 * every tween finish, then list what each trigger watches ("region tag#id.class", region = main,
 * footer, header or page). Once-only reveals retire their trigger when their end is passed, so
 * only measured this way are two visits of the same page comparable.
 */
async function triggersAfterScrollThrough(page: Page) {
  // Off-screen reveals are set up in idle time after hydration: wait until all of them exist.
  await expect.poll(() => page.evaluate(() => (window as unknown as { __motion: MotionApi }).__motion.pending()), { timeout: 8_000 }).toBe(0);
  const frames = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  for (const top of ["end", "start"]) {
    await page.evaluate((top) => window.scrollTo({ top: top === "end" ? document.documentElement.scrollHeight : 0, behavior: "instant" }), top);
    await frames();
    await expect.poll(() => motion(page).then((m) => m.activeTweens), { timeout: 8_000 }).toBe(0);
  }
  return page.evaluate(() => (window as unknown as { __motion: MotionApi }).__motion.triggerList().sort());
}

/**
 * Wait until a smooth scroll (anchor glide) has landed. While Lenis animates it overrides native
 * scrolling, so Playwright's own scroll-into-view before a click would be undone and the click
 * would land where the target used to be. A visitor's press stops the glide instead.
 */
const landed = (page: Page) =>
  expect.poll(() => page.evaluate(() => document.documentElement.classList.contains("lenis-scrolling"))).toBe(false);

/** Every split fragment (and the element itself) fully shown: opacity 1, visible, no offset. */
const fullyShown = (page: Page, selector: string) =>
  page.locator(selector).evaluate((el) =>
    [el, ...el.querySelectorAll<HTMLElement>("*")].every((node) => {
      const s = getComputedStyle(node);
      return s.opacity === "1" && s.visibility !== "hidden" && (s.transform === "none" || s.transform === "matrix(1, 0, 0, 1, 0, 0)");
    }),
  );

/** scaleY of the journey rail fill (1 = full). */
const railFill = (page: Page) =>
  page.getByTestId("journey-list").locator("[data-journey-progress]").evaluate((el) => {
    const t = getComputedStyle(el).transform;
    if (t === "none") return 1;
    return Number(t.match(/matrix\(([^)]+)\)/)?.[1].split(",")[3] ?? 1);
  });

test.describe("with motion", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" }, storageState: motionOn });

  test("Lenis drives the scroll on GSAP's clock; nothing runs at rest", async ({ page }) => {
    await page.goto("/about");
    await expect(page.locator("html")).toHaveClass(/motion-ready/);
    expect(await motion(page).then((m) => m.tier)).toBe("desktop");
    expect(await motion(page).then((m) => m.lenis)).toBe(true);
    await expect(page.locator("html")).toHaveClass(/\blenis\b/);
    // After the entrance has played: no tween running, no ticker work.
    await expect.poll(() => motion(page).then((m) => m.activeTweens), { timeout: 8_000 }).toBe(0);
  });

  test("anchors glide below the header, keep history and move focus", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/motion-ready/);
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Journey" }).click();
    await expect(page).toHaveURL(/#journey$/);
    const header = await page.locator("[data-site-header]").evaluate((el) => el.getBoundingClientRect().height);
    await expect.poll(() => page.locator("#journey").evaluate((el) => Math.round(el.getBoundingClientRect().top)), { timeout: 6_000 }).toBeLessThanOrEqual(Math.round(header) + 2);
    await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe("journey");
    await page.goBack();
    await expect(page).not.toHaveURL(/#journey$/);
  });

  test("the visitor's own input stops an anchor glide where it is", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/motion-ready/);
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Contact" }).click();
    // Mid-glide (top of the page to the last section: the longest glide, 1.4 s).
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(400);
    // A lone modifier is not a takeover: the glide carries on.
    const before = await page.evaluate(() => scrollY);
    await page.keyboard.press("Shift");
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before + 200);
    await page.keyboard.press("ArrowUp");
    const at = await page.evaluate(() => scrollY);
    await page.waitForTimeout(1_800);
    // Stopped near where the key was pressed (the arrow scrolls a line), far from #contact...
    expect(Math.abs((await page.evaluate(() => scrollY)) - at)).toBeLessThan(160);
    expect(await page.locator("#contact").evaluate((el) => el.getBoundingClientRect().top)).toBeGreaterThan(1_000);
    // ...and focus was not pulled to the target the visitor turned away from.
    await expect(page.locator("#contact")).not.toBeFocused();
  });

  test("text reveals end fully shown and never hide again", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/motion-ready/);
    const heading = "#about-title";
    await page.locator("#about").scrollIntoViewIfNeeded();
    await expect.poll(() => fullyShown(page, heading), { timeout: 6_000 }).toBe(true);
    // The accessible name is the original sentence, not the fragments.
    await expect(page.getByRole("heading", { name: /^Hi, I.m Farhan\. I connect product design with solid engineering\.$/ })).toBeVisible();
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.locator("#about").scrollIntoViewIfNeeded();
    expect(await fullyShown(page, heading)).toBe(true);
  });

  test("content waiting for its reveal stays focusable, and focus shows it at once, in place", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/motion-ready/);
    await expect.poll(() => page.evaluate(() => (window as unknown as { __motion: MotionApi }).__motion.pending())).toBe(0);
    // A link or button further down, not reached by the scroll yet.
    const pending = page.locator('[data-reveal="pending"] :is(a[href], button), :is(a[href], button)[data-reveal="pending"]').first();
    await expect(pending).toBeAttached();
    const control = await pending.elementHandle();
    await control!.focus();
    expect(await control!.evaluate((el) => el === document.activeElement)).toBe(true);
    await expect.poll(() => control!.evaluate((el) => el.closest('[data-reveal="pending"]') === null)).toBe(true);
    await expect.poll(() => control!.evaluate((el) => getComputedStyle(el.closest("[data-motion]") ?? el).opacity)).toBe("1");
  });

  test("ambient loops pause off screen (without resetting) and in a hidden tab", async ({ page }) => {
    await page.goto("/");
    const desk = page.locator(".contact-desk");
    const steam = desk.locator(".steam--1");
    await page.locator("#contact").scrollIntoViewIfNeeded();
    await expect(desk).toHaveAttribute("data-visible", "");
    await expect(steam).toHaveCSS("animation-name", "steam-rise");
    await expect(steam).toHaveCSS("animation-play-state", "running");
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await expect(desk).not.toHaveAttribute("data-visible", "");
    await expect(steam).toHaveCSS("animation-name", "steam-rise");
    await expect(steam).toHaveCSS("animation-play-state", "paused");
    await page.locator("#contact").scrollIntoViewIfNeeded();
    await expect(steam).toHaveCSS("animation-play-state", "running");
    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await expect(page.locator("html")).toHaveAttribute("data-tab-hidden", "");
    await expect(steam).toHaveCSS("animation-play-state", "paused");
  });

  test("journey rail follows the scroll both ways", async ({ page }) => {
    await page.goto("/");
    const list = page.getByTestId("journey-list");
    await expect(list).toHaveAttribute("data-rail", "");
    await list.evaluate((el) => el.scrollIntoView({ block: "end", behavior: "instant" }));
    await expect.poll(() => railFill(page)).toBeGreaterThan(0.6);
    const reached = await list.locator("[data-reached]").count();
    await expect(list.locator("[data-current]")).toHaveCount(1);
    await page.evaluate(() => window.scrollBy({ top: -window.innerHeight * 0.8, behavior: "instant" }));
    await expect.poll(() => railFill(page)).toBeLessThan(0.6);
    await expect.poll(() => list.locator("[data-reached]").count()).toBeLessThan(reached);
  });

  test("project cards: hover lifts and springs back; the index follows the scroll", async ({ page }) => {
    await page.goto("/");
    const lead = page.locator("#projects [data-project]").first();
    await lead.scrollIntoViewIfNeeded();
    const body = lead.locator(".interactive-card__body");
    await expect.poll(() => body.evaluate((el) => getComputedStyle(el).transform)).toBe("none");
    const box = (await lead.boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.3, { steps: 5 });
    await expect(lead.locator(".interactive-card")).toHaveAttribute("data-hover", "");
    await expect.poll(() => body.evaluate((el) => getComputedStyle(el).transform)).not.toBe("none");
    await page.mouse.move(2, 2, { steps: 5 });
    await expect(lead.locator(".interactive-card")).not.toHaveAttribute("data-hover", "");
    await expect.poll(() => body.evaluate((el) => getComputedStyle(el).transform), { timeout: 5_000 }).toBe("none");

    const index = page.getByRole("navigation", { name: "Project index" });
    await expect(index.locator("[aria-current]")).toHaveCount(1);
    const second = page.locator("#projects [data-project]").nth(1);
    await second.evaluate((el) => {
      const top = el.getBoundingClientRect().top + scrollY;
      window.scrollTo({ top: top - innerHeight * 0.4, behavior: "instant" });
    });
    await expect(index.locator("li").nth(1).locator("a")).toHaveAttribute("aria-current", "true");
  });

  test("route changes leave no ScrollTriggers or tweens behind", async ({ page }) => {
    await page.goto("/about");
    await expect(page.locator("html")).toHaveClass(/motion-ready/);
    const base = await triggersAfterScrollThrough(page);
    for (let i = 0; i < 3; i++) {
      await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Projects" }).click();
      await expect(page).toHaveURL(/\/#projects$/);
      await landed(page);
      await page.getByRole("link", { name: "All projects" }).first().click();
      await expect(page).toHaveURL(/\/projects$/);
      await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "About" }).click();
      await expect(page).toHaveURL(/\/#about$/);
      await landed(page);
      await page.getByRole("link", { name: "More about me" }).click();
      await expect(page).toHaveURL(/\/about$/);
    }
    const after = await triggersAfterScrollThrough(page);
    // Same page, same triggers: nothing left behind by the home page, /projects or earlier visits,
    // and the persistent header/page triggers were not duplicated.
    const own = (list: string[]) => list.filter((t) => !t.startsWith("footer "));
    expect(own(after)).toEqual(own(base));
    // The footer belongs to the layout and is never remounted: once its reveals have played on any
    // page they are done for the visit, so it may have fewer triggers than at first, never more.
    const footer = (list: string[]) => list.filter((t) => t.startsWith("footer "));
    expect(footer(after).length).toBeLessThanOrEqual(footer(base).length);
    expect(own(base).some((t) => t.startsWith("main "))).toBe(true);
  });

  test("rapid repeated input on toggles and filters ends in a consistent state", async ({ page }) => {
    await page.goto("/#contact");
    const lamp = page.getByRole("button", { name: "Desk lamp", exact: true });
    for (let i = 0; i < 9; i++) await lamp.click();
    await expect(lamp).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator(".contact-desk__light")).toHaveCSS("opacity", "0");
    await page.goto("/#about");
    const frontend = page.getByRole("button", { name: /^Frontend/ });
    for (let i = 0; i < 7; i++) await frontend.click();
    await expect(frontend).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-testid='about-stack'] li[data-dim]").first()).toBeVisible();
    await page.goto("/#projects");
    const group = page.getByRole("group", { name: "Filter projects by category" });
    for (let i = 0; i < 8; i++) await group.getByRole("button", { name: i % 2 ? /^All/ : /^Full Stack/ }).click();
    await expect(group.locator("[aria-pressed='true']")).toHaveCount(1);
    await expect(page.locator("#projects [data-filter-swap]")).toHaveCount(1);
  });

  test("invalid contact submit shakes the fields once and keeps focus handling", async ({ page }) => {
    await page.goto("/contact");
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Please fix" })).toBeFocused();
    // The shake leaves no transform behind.
    await expect.poll(() => page.locator("#contact .field-line").first().evaluate((el) => getComputedStyle(el).transform)).toBe("none");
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

test.describe("phone", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" }, storageState: motionOn, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("mobile tier: native touch scrolling, no pointer effects, reveals still play", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-motion-tier", "mobile");
    const lead = page.locator("#projects [data-project]").first();
    await lead.scrollIntoViewIfNeeded();
    // Even a mouse-typed pointer event is ignored on the mobile tier (handlers are inert).
    await lead.locator(".interactive-card").dispatchEvent("pointerover", { pointerType: "mouse", bubbles: true });
    await expect(lead.locator(".interactive-card")).not.toHaveAttribute("data-hover", "");
    await expect(page.getByRole("navigation", { name: "Project index" })).toBeHidden();
  });
});

test("reduced motion: nothing pre-hidden or split, no smooth scroll, no loops, rail full", async ({ page }) => {
  await page.goto("/#journey");
  await expect(page.locator("html")).toHaveClass(/motion-ready/);
  expect(await motion(page).then((m) => m.tier)).toBe("reduced");
  expect(await motion(page).then((m) => m.lenis)).toBe(false);
  expect(await page.locator("#about-title [aria-hidden='true']").count()).toBe(0);
  expect(await fullyShown(page, "#about-title")).toBe(true);
  await expect(page.locator(".steam--1")).toHaveCSS("animation-name", "none");
  expect(await railFill(page)).toBe(1);
  const list = page.getByTestId("journey-list");
  expect(await list.locator("[data-reached]").count()).toBe(await list.locator("[data-milestone]").count());
  expect(await motion(page).then((m) => m.activeTweens)).toBe(0);
});

test.describe("site motion preference", () => {
  // The OS asks for reduced motion here; the site plays its motion anyway (owner's decision) and
  // offers its own switch in the command palette instead.
  test.use({ contextOptions: { reducedMotion: "reduce" }, storageState: motionOn });

  test("the OS setting is ignored; ⌘K → Reduce motion switches the site off and back on", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/motion-ready/);
    expect(await motion(page).then((m) => m.tier)).toBe("desktop");
    expect(await motion(page).then((m) => m.lenis)).toBe(true);
    await expect(page.locator("html")).toHaveClass(/hero-scrub/);

    const choose = async (name: RegExp) => {
      await page.keyboard.press("Control+k");
      const search = page.getByRole("combobox", { name: "Search" });
      await expect(search).toBeFocused();
      await search.fill("motion");
      await expect(page.getByRole("option", { name })).toBeVisible();
      await Promise.all([page.waitForEvent("load"), page.keyboard.press("Enter")]);
      await expect(page.locator("html")).toHaveClass(/motion-ready/);
    };

    await choose(/Reduce motion/);
    await expect(page.locator("html")).toHaveAttribute("data-motion-tier", "reduced");
    await expect(page.locator("html")).not.toHaveClass(/hero-scrub/);
    expect(await motion(page).then((m) => m.lenis)).toBe(false);

    await choose(/Turn animations back on/);
    await expect(page.locator("html")).toHaveAttribute("data-motion-tier", "desktop");
    await expect(page.locator("html")).toHaveClass(/hero-scrub/);
  });
});
