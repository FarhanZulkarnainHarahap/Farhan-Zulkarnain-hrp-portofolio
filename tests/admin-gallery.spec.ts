/**
 * Admin project gallery (components/admin/ProjectGallery.tsx): edit and create flows against a
 * mocked API. New files go one per request to POST /api/portofolios/:id/images, then one PUT
 * writes the final order, alt texts and captions. Nothing reaches the real backend.
 */
import { test, expect, type BrowserContext, type Request } from "@playwright/test";
import { createHmac } from "node:crypto";
import projectsFixture from "./fixtures/projects.json";

const testSecret = "kinetic-local-qa-only-not-a-production-secret";
const token = () => {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(
    JSON.stringify({ id: "qa-local-user", role: "ADMIN", exp: Math.floor(Date.now() / 1000) + 3600 }),
  ).toString("base64url");
  return `${header}.${payload}.${createHmac("sha256", testSecret).update(`${header}.${payload}`).digest("base64url")}`;
};

const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);
const field = (request: Request, name: string) =>
  (request.postDataBuffer()?.toString("utf8") ?? "").match(new RegExp(`name="${name}"\\r\\n\\r\\n([^\\r]*)`))?.[1];

type Call = { method: string; path: string; images?: unknown; alt?: string };

async function setup(context: BrowserContext) {
  await context.addCookies([
    { name: "accessToken", value: token(), domain: "localhost", path: "/", httpOnly: true, sameSite: "Lax" },
  ]);
  const calls: Call[] = [];
  let uploads = 0;
  await context.route("**/api/**", (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace("/api/public/", "/api/");
    const headers = { "access-control-allow-origin": "http://localhost:3101", "access-control-allow-credentials": "true" };
    const json = (status: number, body: unknown) =>
      route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body), headers });
    if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
    if (path === "/api/users/profile") return json(200, { success: true, data: { name: "QA Administrator", role: "ADMIN" } });
    if (request.method() === "GET") return json(200, { success: true, data: path.startsWith("/api/portofolios") ? projectsFixture.data : [] });
    const imagesField = field(request, "images");
    const call: Call = { method: request.method(), path, images: imagesField ? JSON.parse(imagesField) : undefined };
    if (path.endsWith("/images")) {
      uploads += 1;
      call.alt = field(request, "alt");
      calls.push(call);
      const image = { url: `https://res.cloudinary.com/demo/image/upload/new-${uploads}.png`, alt: call.alt ?? "", caption: null, width: 1600, height: 1000 };
      return json(201, { success: true, data: {}, image });
    }
    calls.push(call);
    if (request.method() === "POST")
      return json(201, { success: true, data: { ...projectsFixture.data[0], id: "qa-new-project", images: [] } });
    return json(200, { success: true, data: { ...projectsFixture.data[0], images: call.images ?? [] } });
  });
  return calls;
}

test("edit: reorder, caption and add images; files upload one by one, then one PUT saves the order", async ({ page, context }) => {
  const calls = await setup(context);
  const kasirku = projectsFixture.data[0] as { title: string; images: { url: string }[] };
  await page.goto("/admin/portofolio", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Edit" }).first().click();
  const gallery = page.getByRole("region", { name: "Gallery" });
  await expect(gallery.getByRole("listitem")).toHaveCount(2);
  await expect(gallery).toContainText("2 / 12");

  await gallery.getByRole("button", { name: "Move image 2 up" }).click();
  await gallery.getByLabel("Caption for image 1").fill("Phone view");
  await gallery.getByLabel("Add gallery images").setInputFiles({ name: "grid.png", mimeType: "image/png", buffer: png });
  await expect(gallery.getByRole("listitem")).toHaveCount(3);
  await gallery.getByLabel("Alt text for image 3").fill("Editable data grid");
  await page.getByRole("button", { name: "Save Changes" }).click();
  await expect(page.getByRole("heading", { name: "Update Complete" })).toBeVisible();

  expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
    "PUT /api/portofolios/fx-kasirku",
    "POST /api/portofolios/fx-kasirku/images",
    "PUT /api/portofolios/fx-kasirku",
  ].map((s) => s.replace("fx-kasirku", projectsFixture.data[0].id)));
  const [first, upload, last] = calls;
  // First PUT: existing images only, already reordered, with the new caption.
  expect((first.images as { url: string; caption: string | null }[]).map((i) => i.url)).toEqual([kasirku.images[1].url, kasirku.images[0].url]);
  expect((first.images as { caption: string | null }[])[0].caption).toBe("Phone view");
  expect(upload.alt).toBe("Editable data grid");
  // Final PUT: the full list in editor order, the uploaded image last.
  expect((last.images as { url: string }[]).map((i) => i.url)).toEqual([
    kasirku.images[1].url,
    kasirku.images[0].url,
    "https://res.cloudinary.com/demo/image/upload/new-1.png",
  ]);
});

test("edit without gallery changes sends the current list once (no uploads)", async ({ page, context }) => {
  const calls = await setup(context);
  await page.goto("/admin/portofolio", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Edit" }).first().click();
  await page.getByRole("region", { name: "Gallery" }).getByRole("button", { name: "Remove image 1" }).click();
  await page.getByRole("button", { name: "Save Changes" }).click();
  await expect(page.getByRole("heading", { name: "Update Complete" })).toBeVisible();
  expect(calls).toHaveLength(1);
  expect((calls[0].images as unknown[]).length).toBe(1);
});

test("create: the project is created first, then each gallery file is uploaded, then the order is saved", async ({ page, context }) => {
  const calls = await setup(context);
  await page.goto("/admin/portofolio/upload", { waitUntil: "networkidle" });
  await page.getByLabel("title").fill("QA gallery project");
  await page.getByLabel("description").fill("Fixture description");
  await page.locator('input[type="file"]').first().setInputFiles({ name: "cover.png", mimeType: "image/png", buffer: png });
  const gallery = page.getByRole("region", { name: "Gallery" });
  await gallery.getByLabel("Add gallery images").setInputFiles([
    { name: "one.png", mimeType: "image/png", buffer: png },
    { name: "two.png", mimeType: "image/png", buffer: png },
  ]);
  await expect(gallery.getByRole("listitem")).toHaveCount(2);
  await gallery.getByLabel("Alt text for image 1").fill("First screen");
  // Too large or wrong type: skipped with a message.
  page.once("dialog", (dialog) => dialog.accept());
  await gallery.getByLabel("Add gallery images").setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("x") });
  await expect(gallery.getByRole("listitem")).toHaveCount(2);

  await page.getByRole("button", { name: "Publish Project" }).click();
  await expect(page.getByRole("heading", { name: "Project Created" })).toBeVisible();
  expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
    "POST /api/portofolios",
    "POST /api/portofolios/qa-new-project/images",
    "POST /api/portofolios/qa-new-project/images",
    "PUT /api/portofolios/qa-new-project",
  ]);
  expect(calls[1].alt).toBe("First screen");
  expect((calls[3].images as { url: string }[]).map((i) => i.url)).toEqual([
    "https://res.cloudinary.com/demo/image/upload/new-1.png",
    "https://res.cloudinary.com/demo/image/upload/new-2.png",
  ]);
});
