// Encode the extracted hero frames for the web (sharp: libwebp / libaom).
//
// Usage: node design/hero/encode.mjs <desktopFramesDir> <mobileFramesDir> <outDir=public/hero/v1>
//          [--desktop-width 1440] [--quality 66] [--mobile-quality 64]
//
// Writes:
//   <out>/desktop/f_0001.webp … f_0600.webp   (scroll-scrubbed Canvas sequence)
//   <out>/mobile/f_0001.webp  … f_0360.webp   (portrait, separately framed)
//   <out>/poster-desktop-{960,1600}.{webp,avif}, poster-mobile.{webp,avif}  (final frame)
//   <out>/manifest.json   small, fetched by the player (counts, sizes, paths, encoding, totals)
//   design/hero/checksums-<version>.json   sha256 of every shipped file (not fetched by the site)
import sharp from "sharp";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const [desktopDir, mobileDir, outDir = "public/hero/v1", ...rest] = process.argv.slice(2);
const opt = (n, d) => (rest.includes(n) ? rest[rest.indexOf(n) + 1] : d);
const desktopWidth = Number(opt("--desktop-width", "1440"));
const quality = Number(opt("--quality", "66"));
const mobileQuality = Number(opt("--mobile-quality", "64"));
const version = path.basename(outDir);

const list = (dir) => fs.readdirSync(dir).filter((f) => /^f_\d{4}\.(jpg|png)$/.test(f)).sort();
const sha = (file) => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
const checksums = {};
const record = (file) => {
  checksums[path.relative(outDir, file)] = sha(file);
  return fs.statSync(file).size;
};

async function sequence(dir, variant, width, q) {
  const files = list(dir);
  const target = path.join(outDir, variant);
  fs.mkdirSync(target, { recursive: true });
  let bytes = 0;
  let w = 0;
  let h = 0;
  for (const [i, f] of files.entries()) {
    const out = path.join(target, `f_${String(i + 1).padStart(4, "0")}.webp`);
    const info = await sharp(path.join(dir, f)).resize({ width }).webp({ quality: q, effort: 6, smartSubsample: true }).toFile(out);
    w = info.width;
    h = info.height;
    bytes += record(out);
    if ((i + 1) % 100 === 0) console.log(`${variant} ${i + 1}/${files.length}`);
  }
  return { frames: files.length, width: w, height: h, bytes, path: `${variant}/f_{0000}.webp`, pad: 4, quality: q };
}

fs.mkdirSync(outDir, { recursive: true });
const desktop = await sequence(desktopDir, "desktop", desktopWidth, quality);
const mobile = await sequence(mobileDir, "mobile", 720, mobileQuality);

// Posters: the final, widest frame (the reveal) for no-JS / reduced motion / media failure.
const lastDesktop = path.join(desktopDir, list(desktopDir).at(-1));
const lastMobile = path.join(mobileDir, list(mobileDir).at(-1));
const posters = {};
for (const width of [960, 1600]) {
  for (const [fmt, enc] of [["webp", (s) => s.webp({ quality: 74, effort: 6 })], ["avif", (s) => s.avif({ quality: 52, effort: 6 })]]) {
    const out = path.join(outDir, `poster-desktop-${width}.${fmt}`);
    await enc(sharp(lastDesktop).resize({ width })).toFile(out);
    posters[path.basename(out)] = record(out);
  }
}
for (const [fmt, enc] of [["webp", (s) => s.webp({ quality: 72, effort: 6 })], ["avif", (s) => s.avif({ quality: 50, effort: 6 })]]) {
  const out = path.join(outDir, `poster-mobile.${fmt}`);
  await enc(sharp(lastMobile)).toFile(out);
  posters[path.basename(out)] = record(out);
}

const manifest = {
  version,
  generated: new Date().toISOString(),
  source: {
    scene: "design/blender/office-hero.blend (built by design/hero/blender/build_scene.py)",
    method: "single wide rectilinear master (Cycles, CUDA) from the fixed seat; each frame extracted by exact rotation homography (design/hero/extract-frames.mjs)",
    fps: 60,
    camera: { pitchStart: -40, mobilePitchStart: -30, pitchEnd: -3, curve: "smootherstep", desktopLensMm: 26, mobileLensMm: 24 },
  },
  encoding: { codec: "webp", tool: `sharp ${sharp.versions.sharp} / libwebp ${sharp.versions.webp}` },
  desktop,
  mobile,
  posters,
  totals: { desktopBytes: desktop.bytes, mobileBytes: mobile.bytes, posterBytes: Object.values(posters).reduce((a, b) => a + b, 0) },
  checksums: `design/hero/checksums-${version}.json (sha256 of every file)`,
  tracking: { desktop: "track-desktop.json", mobile: "track-mobile.json" },
};
fs.writeFileSync(path.join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2));
fs.writeFileSync(path.join("design/hero", `checksums-${version}.json`), JSON.stringify(checksums, null, 1));
console.log(JSON.stringify(manifest.totals), `desktop ${desktop.width}x${desktop.height}`, `mobile ${mobile.width}x${mobile.height}`);
