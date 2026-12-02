// Extract the hero tilt frames from the wide master by exact rotation homography.
//
// Camera contract (must match design/hero/blender/build_scene.py and render_master.py):
//   fixed origin, pitch(frame) = START + (END - START) * smootherstep((frame-1)/(frames-1)),
//   START = -40 deg, END = -3 deg; master pitched at -21.5 deg, horizontal half-tan 0.88.
//   desktop: 26 mm lens, 36 mm sensor, horizontal fit, 1600x900, 600 frames
//   mobile:  24 mm lens, 36 mm sensor, vertical fit,   720x1280, 360 frames, START = -30 deg
//
// Usage: node design/hero/extract-frames.mjs <master.png> <outDir> <desktop|mobile>
//          [--format jpg|png|webp] [--quality 92] [--frames 1,300,600] [--ss 2]
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const [masterPath, outDir, variant = "desktop", ...rest] = process.argv.slice(2);
const opt = (name, def) => {
  const i = rest.indexOf(name);
  return i >= 0 ? rest[i + 1] : def;
};
const format = opt("--format", "jpg");
const quality = Number(opt("--quality", "92"));
const ss = Number(opt("--ss", "2"));
const only = opt("--frames", "");

export const CONTRACT = {
  pitchStart: -40,
  pitchEnd: -3,
  masterPitch: -21.5,
  masterHalfTanX: 0.88,
  desktop: { frames: 600, width: 1600, height: 900, lens: 26, fit: "horizontal" },
  mobile: { frames: 360, width: 720, height: 1280, lens: 24, fit: "vertical", pitchStart: -30 },
};
const smootherstep = (t) => t * t * t * (t * (t * 6 - 15) + 10);
export const pitchAt = (frame, frames, start = CONTRACT.pitchStart) =>
  start + (CONTRACT.pitchEnd - start) * smootherstep((frame - 1) / (frames - 1));

const v = CONTRACT[variant];
if (!v) throw new Error(`unknown variant ${variant}`);
const W = v.width;
const H = v.height;
const sensorSpan = v.fit === "horizontal" ? W : H;
const f = sensorSpan / 2 / (18 / v.lens);

const { data: M, info } = await sharp(masterPath)
  .toColourspace("rgb16")
  .raw({ depth: "ushort" })
  .toBuffer({ resolveWithObject: true });
const Wm = info.width;
const Hm = info.height;
const C = info.channels;
const src = new Uint16Array(M.buffer, M.byteOffset, M.length / 2);
const fm = Wm / 2 / CONTRACT.masterHalfTanX;
console.log(`master ${Wm}x${Hm}x${C} fm=${fm.toFixed(1)}; ${variant} ${W}x${H} f=${f.toFixed(1)}`);

fs.mkdirSync(outDir, { recursive: true });
const frames = only
  ? only.split(",").map(Number)
  : Array.from({ length: v.frames }, (_, i) => i + 1);
const out = Buffer.alloc(W * H * 3);
const deg = Math.PI / 180;
let outside = 0;

function sample(um, vm, acc) {
  // Bilinear in 16-bit space; clamp at the border (counted, should stay 0).
  if (um < 0 || vm < 0 || um > Wm - 1 || vm > Hm - 1) {
    outside++;
    um = Math.min(Math.max(um, 0), Wm - 1);
    vm = Math.min(Math.max(vm, 0), Hm - 1);
  }
  const x0 = Math.floor(um);
  const y0 = Math.floor(vm);
  const x1 = Math.min(x0 + 1, Wm - 1);
  const y1 = Math.min(y0 + 1, Hm - 1);
  const fx = um - x0;
  const fy = vm - y0;
  const i00 = (y0 * Wm + x0) * C;
  const i10 = (y0 * Wm + x1) * C;
  const i01 = (y1 * Wm + x0) * C;
  const i11 = (y1 * Wm + x1) * C;
  for (let c = 0; c < 3; c++) {
    const top = src[i00 + c] * (1 - fx) + src[i10 + c] * fx;
    const bot = src[i01 + c] * (1 - fx) + src[i11 + c] * fx;
    acc[c] += top * (1 - fy) + bot * fy;
  }
}

const acc = [0, 0, 0];
for (const frame of frames) {
  const a = (pitchAt(frame, v.frames, v.pitchStart) - CONTRACT.masterPitch) * deg;
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  outside = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      acc[0] = acc[1] = acc[2] = 0;
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const dx = (x + (sx + 0.5) / ss - W / 2) / f;
          const dy = -(y + (sy + 0.5) / ss - H / 2) / f;
          // Rotate (dx, dy, -1) about X by a: into the master camera frame.
          const ry = dy * ca + sa;
          const rz = dy * sa - ca;
          const um = Wm / 2 + (fm * dx) / -rz - 0.5;
          const vm = Hm / 2 - (fm * ry) / -rz - 0.5;
          sample(um, vm, acc);
        }
      }
      const o = (y * W + x) * 3;
      const n = ss * ss * 257;
      out[o] = Math.round(acc[0] / n);
      out[o + 1] = Math.round(acc[1] / n);
      out[o + 2] = Math.round(acc[2] / n);
    }
  }
  if (outside) console.warn(`frame ${frame}: ${outside} samples outside the master`);
  const file = path.join(outDir, `f_${String(frame).padStart(4, "0")}.${format}`);
  let img = sharp(out, { raw: { width: W, height: H, channels: 3 } });
  if (format === "jpg") img = img.jpeg({ quality, mozjpeg: true, chromaSubsampling: "4:4:4" });
  else if (format === "webp") img = img.webp({ quality, effort: 5 });
  else img = img.png({ compressionLevel: 6 });
  await img.toFile(file);
  if (frame % 50 === 0 || frames.length < 20) console.log(`frame ${frame} pitch ${pitchAt(frame, v.frames, v.pitchStart).toFixed(2)}`);
}
console.log(`done ${frames.length} frames -> ${outDir}`);
