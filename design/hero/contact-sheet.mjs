// Build a labelled contact sheet from rendered frames, for visual review.
// Usage: node design/hero/contact-sheet.mjs <framesDir> <out.png> [cols=3] [thumbWidth=480] [f1,f2,...]
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const [dir, out, colsArg = "3", widthArg = "480", pick] = process.argv.slice(2);
const cols = Number(colsArg);
const tw = Number(widthArg);
let files = fs.readdirSync(dir).filter((f) => /^f_\d{4}\.(png|webp|jpg)$/.test(f)).sort();
if (pick) {
  const want = new Set(pick.split(",").map((n) => `f_${String(n).padStart(4, "0")}`));
  files = files.filter((f) => want.has(f.slice(0, 6)));
}
const meta = await sharp(path.join(dir, files[0])).metadata();
const th = Math.round((tw * meta.height) / meta.width);
const label = 26;
const rows = Math.ceil(files.length / cols);
const tiles = await Promise.all(
  files.map(async (f, i) => {
    const img = await sharp(path.join(dir, f)).resize(tw, th).png().toBuffer();
    const svg = Buffer.from(
      `<svg width="${tw}" height="${label}"><rect width="100%" height="100%" fill="#0B111B"/><text x="8" y="18" font-family="monospace" font-size="15" fill="#E5EDF5">${f}</text></svg>`,
    );
    const x = (i % cols) * tw;
    const y = Math.floor(i / cols) * (th + label);
    return [
      { input: svg, left: x, top: y },
      { input: img, left: x, top: y + label },
    ];
  }),
);
await sharp({ create: { width: cols * tw, height: rows * (th + label), channels: 3, background: "#0B111B" } })
  .composite(tiles.flat())
  .png()
  .toFile(out);
console.log(out, files.length, "frames");
