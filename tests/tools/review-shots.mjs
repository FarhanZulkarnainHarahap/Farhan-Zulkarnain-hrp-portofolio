// Visual review screenshots (not a test): full pages at several widths.
// Usage: node tests/tools/review-shots.mjs <baseUrl> <outDir> [paths=/] [widths=1440,390] [--motion]
// Without --motion the context uses prefers-reduced-motion: reduce (everything shown, no pinning).
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const [base = "http://localhost:3105", out = ".qa/midnight/shots", pathsArg = "/", widthsArg = "1440,390", flag] = process.argv.slice(2);
const motion = flag === "--motion";
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
for (const width of widthsArg.split(",").map(Number)) {
  const height = width < 600 ? 844 : 900;
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: motion ? "no-preference" : "reduce" });
  const page = await context.newPage();
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  for (const p of pathsArg.split(",")) {
    await page.goto(base + p, { waitUntil: "networkidle" });
    await page.waitForTimeout(400);
    const name = `${p === "/" ? "home" : p.replace(/\W+/g, "-").replace(/^-|-$/g, "")}-${width}${motion ? "-motion" : ""}.png`;
    await page.screenshot({ path: path.join(out, name), fullPage: true });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    console.log(`${name} overflow=${overflow} errors=${errors.length}`);
  }
  if (errors.length) console.log(errors.slice(0, 5).join("\n"));
  await context.close();
}
await browser.close();
