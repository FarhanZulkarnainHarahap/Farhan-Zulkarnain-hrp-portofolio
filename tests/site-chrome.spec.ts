/**
 * Site header (anchor nav + Hire Me), mobile menu, command palette and footer (Midnight Ocean).
 * All /api/* reads are answered from fixtures; nothing reaches the real backend from the browser.
 */
import { test, expect, type BrowserContext } from "@playwright/test";
import projectsFixture from "./fixtures/projects.json";
import skillsFixture from "./fixtures/skills.json";
import documentsFixture from "./fixtures/documents.json";

async function mockApi(context: BrowserContext) {
  const data: Record<string, unknown[]> = {
    portofolios: projectsFixture.data,
    skills: skillsFixture.data,
    documents: documentsFixture.data,
    experiences: [],
  };
  await context.route("**/api/**", (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.includes("/download"))
      return route.fulfill({ status: 200, body: "pdf" });
    const resource = url.pathname
      .replace("/api/public/", "")
      .replace("/api/", "")
      .split("/")[0];
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ success: true, data: data[resource] ?? [] }),
    });
  });
}

const pages = [
  { name: "Projects", path: "/projects" },
  { name: "About", path: "/about" },
  { name: "Journey", path: "/journey" },
  { name: "Contact", path: "/contact" },
];

test("header: section anchors, active page marking, Hire Me, and one header/footer", async ({
  page,
  context,
}) => {
  await mockApi(context);
  const nav = page.getByRole("navigation", { name: "Main" });
  for (const { name, path } of pages) {
    await page.goto(path);
    await expect(nav.getByRole("link", { name, exact: true })).toHaveAttribute("aria-current", "page");
    await expect(nav.getByRole("link", { name, exact: true })).toHaveAttribute("href", `/#${name.toLowerCase()}`);
    await expect(page.getByRole("banner")).toHaveCount(1);
    await expect(page.getByRole("contentinfo")).toHaveCount(1);
  }
  await expect(page.getByRole("banner").getByRole("link", { name: "Hire Me" })).toHaveAttribute("href", "/#contact");
  // Footer reaches every standalone page.
  for (const label of ["All projects", "About in depth", "Full journey", "Contact page"])
    await expect(page.getByRole("contentinfo").getByRole("link", { name: label })).toBeVisible();
  await page.getByRole("link", { name: "Farhan Zulkarnain, home" }).click();
  await expect(page).toHaveURL(/\/#home$/);
  // Skip link is the first focusable element on a fresh load and targets the page's <main>.
  await page.goto("/about");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await expect(page.locator("#main-content")).toHaveCount(1);
});

test("public pages are dark only and have no theme toggle", async ({ browser }) => {
  const context = await browser.newContext({ colorScheme: "light" });
  await mockApi(context);
  const page = await context.newPage();
  for (const path of ["/", "/about", "/auth/login"]) {
    await page.goto(path);
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toBe("dark");
    // The canvas colour the visitor sees: on public pages the body is transparent (the fixed
    // AmbientField at z-index -1 shows through it) and the root carries the colour.
    const canvas = await page.evaluate(() => {
      const body = getComputedStyle(document.body).backgroundColor;
      return body === "rgba(0, 0, 0, 0)" ? getComputedStyle(document.documentElement).backgroundColor : body;
    });
    expect(canvas).toBe("rgb(11, 17, 27)");
    await expect(page.getByRole("button", { name: /theme/i })).toHaveCount(0);
  }
  await context.close();
});

test("404 page keeps the same header and footer", async ({ page, context }) => {
  await mockApi(context);
  const response = await page.goto("/missing-page-for-frame-test");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("banner")).toHaveCount(1);
  await expect(page.getByRole("contentinfo")).toHaveCount(1);
});

test("mobile menu opens as a modal sheet, locks scroll, and closes with Esc", async ({
  page,
  context,
}) => {
  await mockApi(context);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/about");
  const trigger = page.getByRole("button", { name: "Open menu" });
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await trigger.click();
  const menu = page.getByRole("dialog", { name: "Menu" });
  await expect(menu).toBeVisible();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(menu.getByRole("link", { name: "About" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  expect(
    await page.evaluate(
      () => getComputedStyle(document.documentElement).overflow,
    ),
  ).toBe("hidden");
  // Focus stays inside the sheet: tabbing past the last control does not reach the page.
  for (let i = 0; i < 8; i++) await page.keyboard.press("Tab");
  expect(await menu.evaluate((el) => el.contains(document.activeElement))).toBe(
    true,
  );
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  expect(
    await page.evaluate(
      () => getComputedStyle(document.documentElement).overflow,
    ),
  ).not.toBe("hidden");
  // Links navigate and close the sheet.
  await trigger.click();
  await expect(menu.getByRole("link", { name: "Hire Me" })).toBeVisible();
  await menu.getByRole("link", { name: "Contact" }).click();
  await expect(page).toHaveURL(/\/#contact$/);
  await expect(menu).toBeHidden();
  await expect(page.locator("#contact-title")).toBeInViewport();
});

test("command palette searches sections, pages and API projects, and copies email", async ({
  browser,
}) => {
  const context = await browser.newContext({
    colorScheme: "light",
    permissions: ["clipboard-read", "clipboard-write"],
  });
  await mockApi(context);
  const page = await context.newPage();
  await page.goto("/");
  await page.keyboard.press("Control+k");
  const search = page.getByRole("combobox", { name: "Search" });
  await expect(search).toBeFocused();
  await search.fill("zzzz-no-match");
  await expect(
    page.getByText(/No results for .zzzz-no-match.\./),
  ).toBeVisible();
  await search.fill("copy email");
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("dialog", { name: "Search and navigate" }),
  ).toContainText("Email address copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    "@",
  );
  await search.fill("all projects");
  await expect(page.getByRole("option", { name: "All projects" })).toBeVisible();
  await search.fill("dark theme");
  await expect(page.getByText(/No results for .dark theme.\./)).toBeVisible();
  await page
    .getByRole("combobox", { name: "Search" })
    .fill(projectsFixture.data[0].title);
  await expect(
    page.getByRole("option", { name: projectsFixture.data[0].title }),
  ).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/projects\/[^/]+$/);
  await context.close();
});
