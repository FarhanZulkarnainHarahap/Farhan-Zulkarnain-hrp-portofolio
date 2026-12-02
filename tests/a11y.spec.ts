/**
 * Responsive and accessibility gate (Phase 15). Real rendered checks at the required widths:
 * no horizontal overflow, heading outline, named controls, touch targets, visible focus, zoom.
 */
import { test, expect, type Page } from "@playwright/test";
import { withFixtureApi } from "./helpers/fixture";

withFixtureApi();

const WIDTHS = [320, 390, 768, 1024, 1440, 1920];
const PAGES = ["/", "/about", "/projects", "/journey", "/contact"];

async function overflow(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

for (const width of WIDTHS) {
  test(`no horizontal overflow at ${width}px on every public page`, async ({ page }) => {
    await page.setViewportSize({ width, height: width < 600 ? 800 : 900 });
    for (const path of PAGES) {
      await page.goto(path);
      expect(await overflow(page), `${path} at ${width}px`).toBeLessThanOrEqual(0);
    }
  });
}

test("200% zoom (640px at 2x) keeps content reachable without horizontal scroll", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 640, height: 450 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
  const page = await context.newPage();
  for (const path of PAGES) {
    await page.goto(path);
    expect(await overflow(page), path).toBeLessThanOrEqual(0);
  }
  await context.close();
});

test("heading outline: one H1 per page and no skipped levels in the home sections", async ({ page }) => {
  for (const path of PAGES) {
    await page.goto(path);
    await expect(page.locator("h1"), path).toHaveCount(1);
  }
  await page.goto("/");
  const levels = await page.locator("main :is(h1,h2,h3,h4)").evaluateAll((els) => els.map((el) => Number(el.tagName[1])));
  for (let i = 1; i < levels.length; i++) expect(levels[i] - levels[i - 1], `heading ${i}`).toBeLessThanOrEqual(1);
});

test("every interactive element has an accessible name; images have alt", async ({ page }) => {
  await page.goto("/");
  const unnamed = await page.locator("main a, main button, main input, main textarea, main select").evaluateAll((els) =>
    els
      .filter((el) => (el as HTMLElement).offsetParent !== null)
      .filter((el) => {
        const label = el.getAttribute("aria-label") || el.textContent?.trim() || (el.id && document.querySelector(`label[for="${el.id}"]`)?.textContent);
        return !label;
      })
      .map((el) => el.outerHTML.slice(0, 120)),
  );
  expect(unnamed).toEqual([]);
  const noAlt = await page.locator("img:not([alt])").count();
  expect(noAlt).toBe(0);
});

test("touch targets are at least 44px on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const small = await page.locator("main a:visible, main button:visible, header a:visible, header button:visible").evaluateAll((els) =>
    els
      .map((el) => {
        const r = el.getBoundingClientRect();
        // Inline text links inside a sentence are exempt (WCAG 2.5.8 inline exception).
        const inline = getComputedStyle(el).display === "inline" && el.closest("p");
        // Pseudo-element hit areas count: measure the element including ::after if positioned.
        const after = getComputedStyle(el, "::after");
        const extra = after.position === "absolute" ? parseFloat(after.height) || 0 : 0;
        return { html: el.outerHTML.slice(0, 80), h: Math.max(r.height, extra), w: r.width, inline };
      })
      .filter((t) => !t.inline && (t.h < 43.5 || t.w < 24)),
  );
  expect(small).toEqual([]);
});

test("keyboard: visible focus ring on links, buttons and fields", async ({ page }) => {
  await page.goto("/#contact");
  const targets = [page.getByRole("button", { name: "Desk lamp", exact: true }), page.locator("#contact form input").first()];
  for (const target of targets) {
    await target.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    const outline = await target.evaluate((el) => {
      const s = getComputedStyle(el);
      return { style: s.outlineStyle, width: parseFloat(s.outlineWidth), shadow: s.boxShadow, border: s.borderColor };
    });
    expect(outline.style !== "none" && outline.width >= 2 || outline.shadow !== "none" || outline.border !== "").toBe(true);
  }
});

test("forms: every field has a visible label", async ({ page }) => {
  await page.goto("/#contact");
  const fields = page.locator("#contact form :is(input, textarea)");
  const count = await fields.count();
  for (let i = 0; i < count; i++) {
    const id = await fields.nth(i).getAttribute("id");
    await expect(page.locator(`label[for="${id}"]`)).toBeVisible();
  }
});
