// Lab performance measurements (Phase 16). Not a pass/fail test: prints JSON for the ledger.
// Usage: node tests/tools/perf.mjs <baseUrl> [out.json]
// Lab proxies only (Chromium, this machine): LCP and CLS via PerformanceObserver, TBT-like long-task
// total, frame intervals while scrubbing the hero, JS heap, transferred bytes. Field INP is NOT
// measured here; the closest lab proxy is the max event-to-next-frame delay of scripted clicks.
import { chromium } from "@playwright/test";
import fs from "node:fs";

const [base = "http://localhost:3105", out] = process.argv.slice(2);
const browser = await chromium.launch();

const profiles = [
  { name: "desktop", viewport: { width: 1440, height: 900 }, cpu: 1, net: null, dpr: 1 },
  // Roughly Lighthouse mobile: 4x CPU slowdown, ~1.6 Mbps / 150 ms RTT.
  { name: "mobile-throttled", viewport: { width: 390, height: 844 }, cpu: 4, net: { latency: 150, down: 1.6e6 / 8, up: 0.75e6 / 8 }, dpr: 2 },
];

const results = {};
for (const profile of profiles) {
  const context = await browser.newContext({ viewport: profile.viewport, deviceScaleFactor: profile.dpr, isMobile: profile.name !== "desktop", hasTouch: profile.name !== "desktop" });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  if (profile.net) await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: profile.net.latency, downloadThroughput: profile.net.down, uploadThroughput: profile.net.up });
  if (profile.cpu > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: profile.cpu });
  let bytes = 0;
  cdp.on("Network.loadingFinished", (e) => (bytes += e.encodedDataLength));
  await page.addInitScript(() => {
    window.__perf = { lcp: 0, lcpEl: "", cls: 0, longTasks: 0 };
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) {
        window.__perf.lcp = e.startTime;
        window.__perf.lcpEl = e.element ? e.element.tagName + "." + (e.element.className || "").toString().slice(0, 40) : e.url || "";
      }
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (!e.hadRecentInput) window.__perf.cls += e.value;
    }).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) window.__perf.longTasks += Math.max(0, e.duration - 50);
    }).observe({ type: "longtask", buffered: true });
  });
  const t0 = Date.now();
  await page.goto(base + "/", { waitUntil: "load" });
  const loadMs = Date.now() - t0;
  await page.waitForTimeout(3000);
  const initialBytes = bytes;
  const load = await page.evaluate(() => ({ ...window.__perf }));

  // Hero ready time and scrub frame intervals (rAF deltas while scrolling through the track).
  const ready = await page.waitForSelector("#home[data-hero-state=ready]", { timeout: 60000 }).then(() => true).catch(() => false);
  const scrub = await page.evaluate(async () => {
    const hero = document.getElementById("home");
    const top = hero.getBoundingClientRect().top + scrollY;
    const travel = hero.offsetHeight - innerHeight;
    const deltas = [];
    let last = performance.now();
    let running = true;
    const loop = (t) => {
      deltas.push(t - last);
      last = t;
      if (running) requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    for (let i = 0; i <= 180; i++) {
      window.scrollTo({ top: top + (travel * i) / 180, behavior: "instant" });
      await new Promise((r) => requestAnimationFrame(r));
    }
    await new Promise((r) => setTimeout(r, 500));
    running = false;
    deltas.shift();
    const sorted = [...deltas].sort((a, b) => a - b);
    const pct = (p) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))];
    return { frames: deltas.length, p50: +pct(0.5).toFixed(1), p95: +pct(0.95).toFixed(1), max: +sorted.at(-1).toFixed(1), over33ms: deltas.filter((d) => d > 33.4).length, hero: window.__hero?.stats() };
  });

  // Interaction proxy: click → next frame delay for a few controls.
  await page.evaluate(() => document.getElementById("about")?.scrollIntoView({ behavior: "instant" }));
  const interaction = await page.evaluate(async () => {
    const delays = [];
    for (const el of [...document.querySelectorAll("#about [aria-pressed]")].slice(0, 4)) {
      const t = performance.now();
      el.click();
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      delays.push(performance.now() - t);
    }
    return { clicks: delays.length, maxNextFrameMs: delays.length ? +Math.max(...delays).toFixed(1) : null };
  });
  const heap = await page.evaluate(() => (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null));
  results[profile.name] = {
    loadEventMs: loadMs,
    lcpMs: Math.round(load.lcp),
    lcpElement: load.lcpEl,
    cls: +load.cls.toFixed(4),
    longTaskExcessMs: Math.round(load.longTasks),
    initialTransferKB: Math.round(initialBytes / 1024),
    heroReady: ready,
    scrub,
    interaction,
    jsHeapMB: heap,
    totalTransferKB: Math.round(bytes / 1024),
  };
  await context.close();
}
await browser.close();
const json = JSON.stringify({ base, measured: new Date().toISOString(), note: "lab, Chromium headless, this WSL2 machine", results }, null, 2);
if (out) fs.writeFileSync(out, json);
console.log(json);
