# Hero render pipeline (Midnight Ocean)

One continuous first-person tilt from a fixed seat: desk → empty modern office cafeteria at night.
Everything here is reproducible from scripts; raw renders stay outside Git in
`../hero-render-work/` (next to `web/`).

## Contract

| | Value |
|---|---|
| Camera origin | (0, 0, 1.18) m, seated eye height; never moves |
| Lens | desktop 26 mm (36 mm sensor, horizontal fit); mobile 24 mm (vertical fit) |
| Motion | pitch only, −40° → −3°, smootherstep over the sequence (zero velocity at both ends, never flat) |
| Frames | desktop 600 (16:9), mobile 360 (9:16), indexed 1…N, 60 fps source timing |
| Checkpoints | 1–90 papers and laptop dominate · 91–180 gradual tilt · 181–270 laptop and cafeteria share · 271–360 desk descends · 361–450 cafeteria dominates · 451–600 settling |
| Content | no people, hands, silhouettes, avatars or site text; steam is never baked (HTML overlay) |

## Steps

```sh
cd web
# 0. Prop textures (HTML → PNG with Playwright); committed.
node design/hero/textures/rasterize.mjs
# 1. Scene (headless Blender 5.2.1 on Windows, driven from WSL).
design/hero/blender/run.sh build                       # → design/blender/office-hero.blend
# 2. One wide rectilinear master from the seat (Cycles, CUDA; OptiX fails on the GTX 1650).
design/hero/blender/run.sh master ../hero-render-work/master/master.png --samples 384
# 3. Frames by exact rotation homography (16-bit master → 8-bit JPEG mezzanine).
node design/hero/extract-frames.mjs ../hero-render-work/master/master.png ../hero-render-work/desktop desktop --quality 95
node design/hero/extract-frames.mjs ../hero-render-work/master/master.png ../hero-render-work/mobile mobile --quality 95
# 4. Proof: true per-frame renders at checkpoints vs extracted frames (PSNR).
design/hero/blender/run.sh render desktop ../hero-render-work/truth --start 1 --end 600 --step 299 --samples 384
node design/hero/psnr.mjs ../hero-render-work/truth/f_0300.png ../hero-render-work/desktop-png/f_0300.png
# 5. Tracking anchors for the HTML hotspots (every 5 frames, with occlusion ray casts).
design/hero/blender/run.sh track desktop public/hero/v1/track-desktop.json --every 5
design/hero/blender/run.sh track mobile  public/hero/v1/track-mobile.json  --every 5
# 6. Web encodes + posters + manifest + checksums.
node design/hero/encode.mjs ../hero-render-work/desktop ../hero-render-work/mobile public/hero/v1
# Review: contact sheet of any frame folder.
node design/hero/contact-sheet.mjs ../hero-render-work/desktop ../hero-render-work/sheet.png 4 400 1,90,180,270,360,450,540,600
```

## Why frames are extracted from one master

Every hero frame is the same pinhole camera at the same origin, rotated about its own X axis.
For a static scene a rotation about the projection centre changes no ray and no view vector (even
reflections are identical), so each frame equals a rotation homography of one wider image taken from
that point. Rendering one clean, high-sample master and warping it gives 600 + 360 genuinely
distinct views with no per-frame noise flicker (which would shimmer while scrubbing and inflate
the encodes), at about one hundredth of the GPU time. The equivalence is checked, not assumed:
step 4 compares true per-frame Cycles renders with the extracted frames.

## Scrollcraft

The workflow and checks follow `nateherkai/scroll-craft` @ `75d81f74e836` (MIT): dense-GOP video
was evaluated first (`blender/encode_video.py`, Blender's FFmpeg); the measured comparison and the
final choice are in `docs/PORTFOLIO_REDESIGN_PROGRESS.md` (Phase 06). The Scrollcraft engine is
not vendored: the site keeps one scroll authority (`src/lib/motion/scheduler.ts`).
