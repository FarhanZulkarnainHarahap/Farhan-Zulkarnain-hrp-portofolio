// Motion audit (before/after evidence, not a pass/fail test).
// Usage: node tests/tools/motion-audit.mjs <baseUrl> <outDir> [width=1440] [height=900]
// For each home section, with motion allowed and no input at all:
//   - idleChange: share of pixels that change between two screenshots taken 2 s apart
//     (threshold: any channel differs by > 6/255) → "is anything alive when idle?"
//   - running: CSS/WAAPI animations currently running inside the section
// Plus hover probes: does a button / project card / skill tag visibly respond to a hover?
import { chromium } from "@playwright/test";
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const [base = "http://localhost:3105", out = ".qa/motion-overhaul/audit", w = "1440", h = "900"] = process.argv.slice(2);
const width = Number(w);
const height = Number(h);
fs.mkdirSync(out, { recursive: true });

async function diff(a, b) {
  const [A, B] = await Promise.all([a, b].map((buf) => sharp(buf).removeAlpha().raw().toBuffer()));
  let changed = 0;
  for (let i = 0; i < A.length; i += 3)
    if (Math.abs(A[i] - B[i]) > 6 || Math.abs(A[i + 1] - B[i + 1]) > 6 || Math.abs(A[i + 2] - B[i + 2]) > 6) changed++;
  return +((changed / (A.length / 3)) * 100).toFixed(3);
}

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width, height }, reducedMotion: "no-preference" });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
await page.goto(base + "/", { waitUntil: "networkidle" });
await page.waitForTimeout(1500);

const result = { base, width, height, measured: new Date().toISOString(), sections: {}, hover: {}, errors };
for (const id of ["home", "about", "projects", "journey", "contact", "footer"]) {
  const sel = id === "footer" ? "footer" : `#${id}`;
  // Park the section in the middle of the viewport (the hero: at the very top, the desk view).
  await page.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) return;
    if (s === "#home") window.scrollTo({ top: 0, behavior: "instant" });
    else el.scrollIntoView({ block: s === "footer" ? "end" : "start", behavior: "instant" });
  }, sel);
  await page.mouse.move(2, height - 2); // pointer parked in a corner, no hover
  await page.waitForTimeout(2200); // let reveals and scroll smoothing settle
  const clip = { x: 0, y: 0, width, height };
  const a = await page.screenshot({ clip });
  await page.waitForTimeout(2000);
  const b = await page.screenshot({ clip });
  fs.writeFileSync(path.join(out, `${id}-${width}.png`), b);
  const running = await page.evaluate((s) => {
    const root = document.querySelector(s);
    return document
      .getAnimations()
      .filter((anim) => anim.playState === "running" && root?.contains(anim.effect?.target ?? null)).length;
  }, sel);
  const gsapActive = await page.evaluate(() => {
    const g = window.gsap;
    return g ? g.globalTimeline.getChildren(true, true, false).filter((t) => t.isActive()).length : null;
  });
  result.sections[id] = { idleChange: await diff(a, b), running, gsapActive };
}

// Hover probes: transform/box-shadow/background before vs during hover, after a short settle.
async function probe(name, selector) {
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  const el = page.locator(selector).first();
  if (!(await el.count())) return (result.hover[name] = "not found");
  if (!(await el.isVisible())) return (result.hover[name] = "not visible at this width");
  await el.scrollIntoViewIfNeeded();
  await page.mouse.move(2, height - 2);
  await page.waitForTimeout(600);
  const read = () =>
    el.evaluate((node) => {
      const pick = (n) => {
        const s = getComputedStyle(n);
        return [s.transform, s.boxShadow, s.backgroundColor, s.borderColor, s.color].join(" | ");
      };
      return [pick(node), ...[...node.querySelectorAll("*")].slice(0, 12).map(pick)].join(" || ");
    });
  const before = await read();
  const box = await el.boundingBox();
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.4, { steps: 6 });
  await page.waitForTimeout(500);
  const during = await read();
  result.hover[name] = { responds: before !== during };
}
await probe("hero-cta", "#home a:has-text('Explore Projects')");
await probe("nav-link", "header nav a:has-text('About')");
await probe("project-card", "#projects [data-project], #projects article");
await probe("skill-tag", "[data-testid='about-stack'] li");
await probe("footer-link", "footer a:has-text('GitHub')");

fs.writeFileSync(path.join(out, `audit-${width}.json`), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
await browser.close();
