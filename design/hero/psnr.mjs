// PSNR / mean absolute error between two images of equal size (proof that extracted frames
// match true per-frame renders). Usage: node design/hero/psnr.mjs <a> <b>
import sharp from "sharp";

const [a, b] = process.argv.slice(2);
const load = (p) => sharp(p).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const [A, B] = await Promise.all([load(a), load(b)]);
if (A.info.width !== B.info.width || A.info.height !== B.info.height) throw new Error("size mismatch");
let se = 0;
let ae = 0;
for (let i = 0; i < A.data.length; i++) {
  const d = A.data[i] - B.data[i];
  se += d * d;
  ae += Math.abs(d);
}
const mse = se / A.data.length;
const psnr = 10 * Math.log10((255 * 255) / mse);
console.log(JSON.stringify({ a, b, psnr: Number(psnr.toFixed(2)), mae: Number((ae / A.data.length).toFixed(3)) }));
