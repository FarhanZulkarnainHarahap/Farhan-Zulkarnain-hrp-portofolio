// Rasterize the hero prop textures (HTML → PNG) with Playwright Chromium.
// Usage (from web/): node design/hero/textures/rasterize.mjs
// Output: design/hero/textures/*.png (committed: small, needed to reproduce the Blender scene).
import { chromium } from "@playwright/test";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const dir = path.dirname(fileURLToPath(import.meta.url));
const jobs = [
  ["vscode", 1680, 1050],
  ["report-sheet", 1240, 1754],
  ["chart-sheet", 1240, 1754],
  ["notebook", 1600, 1100],
];

const browser = await chromium.launch();
for (const [name, width, height] of jobs) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(path.join(dir, `${name}.html`)).href);
  await page.screenshot({ path: path.join(dir, `${name}.png`) });
  await page.close();
  console.log(`${name}.png ${width}x${height}`);
}
await browser.close();
