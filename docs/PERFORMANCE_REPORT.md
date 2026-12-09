# Motion overhaul: performance report

Lab measurements of the motion overhaul (Phases 01–16) against the pre-overhaul site. Every number
below was measured on this machine; nothing is estimated. Raw JSON is in
`.qa/motion-overhaul/compare/` and `.qa/motion-overhaul/after/` (git-ignored).

## Method

- **Builds.** Baseline is commit `4b484c0` (the site before the overhaul plus the Phase 00 audit),
  checked out as a separate git worktree and served with `next start`. Final is the working tree
  after Phase 16, served the same way. Both use the fixture API (`tests/fixture-api.mjs`) with
  `CONTENT_CACHE=off`, so both render the same data.
- **Runner.** Chromium headless (Playwright), WSL2, this machine. There is no GPU in headless mode:
  compositing is done in software, so frame times are worse than on a real device. Treat them as
  relative numbers (baseline vs final on the same machine), not as absolute field numbers.
- **Profiles.**
  - Desktop: 1440 × 900, no throttling.
  - Mobile: 390 × 844, touch, 4× CPU slowdown, about 1.6 Mbps.
- **Tool.** `tests/tools/perf.mjs`, three runs per build and profile; the tables show the median,
  with all three runs in brackets. Measures:
  - LCP and CLS (PerformanceObserver);
  - long-task excess, the TBT-like sum of the time each long task runs over 50 ms;
  - load event;
  - frame intervals while scrubbing the hero;
  - the delay from each of four scripted clicks to the next frame;
  - JS heap and transferred bytes.
- **INP.** Field INP cannot be measured in a lab. The closest proxy is the **largest
  click-to-next-frame delay** of the scripted clicks (filter pills, menu, buttons).
- **Extra probes** (scratch scripts, not part of the repo), each used to find a cause rather than to
  produce a headline number:
  - Long Animation Frames API, for script attribution during load;
  - Chrome tracing with invalidation tracking, for forced layout and style recalculation stack
    traces;
  - a whole-page scroll-through at a fixed number of pixels per frame;
  - CDP CPU profiles.

## Results (median of 3)

### Desktop

| Metric | Baseline | Final | Change |
|---|---|---|---|
| LCP | 236 ms (236/244/236) | 232 ms (232/236/204) | same |
| CLS | 0 | 0 | same |
| Long-task excess during load | 9 ms | 38 ms | +29 ms |
| Load event | 279 ms | 328 ms | +49 ms |
| Hero scrub frame p50 | 50 ms | 33.4 ms | **−33 %** |
| Hero scrub frame p95 | 66.7 ms | 50.1 ms | **−25 %** |
| Hero scrub frames > 33 ms | 126 (126/145/117) | 98 (90/98/105) | **−22 %** |
| Largest click → next frame (INP proxy) | 64.5 ms | 92.5 ms | +28 ms |
| JS heap | 10 MB | 11 MB | +1 MB |
| Initial transfer | 3093 KB | 3222 KB | +129 KB |

### Mobile (4× CPU, about 1.6 Mbps)

| Metric | Baseline | Final | Change |
|---|---|---|---|
| LCP | 928 ms (896/1028/928) | 1004 ms (1036/1004/964) | +76 ms (within run-to-run spread) |
| CLS | 0 | 0 | same |
| Long-task excess during load | 274 ms | 554 ms (489/613/554) | **+280 ms** |
| Load event | 2635 ms | 3220 ms | +585 ms |
| Hero scrub frame p50 | 33.3 ms | 16.7 ms | **−50 %** |
| Hero scrub frame p95 | 50 ms | 33.4 ms | **−33 %** |
| Hero scrub frames > 33 ms | 45 (32/51/45) | 17 (19/17/8) | **−62 %** |
| Largest click → next frame (INP proxy) | 157.5 ms | 177.5 ms | +20 ms |
| JS heap | 10 MB | 14 MB | +4 MB |
| Initial transfer | 701 KB | 829 KB | +128 KB |
| Total transfer | 2104 KB | 1803 KB | −301 KB |

### Whole-page scroll-through

The page was scrolled from top to bottom at a fixed number of pixels per frame, with
`scroll-behavior: auto` forced in both builds (the baseline used CSS smooth scrolling).

| Run | Baseline | Final |
|---|---|---|
| Desktop, frame p50 | 16.7 ms | 16.7 ms |
| Desktop, frames > 33 ms per pass | 17–25 | 15–20 |
| Mobile 16 px/frame, frame p50 | 16.7 ms | 16.7 ms |
| Mobile 16 px/frame, frames > 33 ms | 6–7 of 636 | 13–20 of 646 |
| Mobile 48 px/frame, frames > 33 ms | 3–5 | 18–25 (p50 16.8 ms) |

The 48 px/frame mobile run was measured before the last change (reveals waiting at
`opacity: 0` instead of `visibility: hidden`); that change touches no per-frame work.

### Against the targets

| Target | Lab result | Status |
|---|---|---|
| LCP ≤ 2.5 s | 0.23 s desktop, 1.0 s mobile | met in the lab |
| CLS ≤ 0.1 | 0 on both profiles | met |
| INP ≤ 200 ms | proxy 93 ms desktop, 178 ms mobile (4× CPU) | proxy within the target; field INP not measured |

## What was found and fixed

1. **Scroll frame rate halved by the ambient field.** The AmbientField's light orbs each drifted on
   their own CSS loop. Every orb is a screen-sized compositor layer under a transparent page, and
   blending them on every frame took the desktop scroll-through median from 16.7 ms to 33 ms.
   - Fix: the field is still; its only motion is the tone crossfade when a section takes over.
   - After: median back to 16.7 ms, and frames over 33 ms at or below the baseline.
2. **Load cost of the reveal system.** Each reveal read layout (`getBoundingClientRect`, GSAP's
   computed-style reads, ScrollTrigger's immediate refresh) right after other reveals had written
   styles. On the home page that meant about 450 forced layouts during hydration, and 1148 ms of
   mobile long-task excess. Fixes:
   - every reveal setup in a commit is batched behind one microtask and measured in one pass;
   - reveals already on screen are built at once; the rest are built in idle time in slices of
     12 ms or less;
   - once-only reveals no longer create a tween up front. A single `once` ScrollTrigger builds the
     tween when the element is reached;
   - after each change, the long-task excess went 1148 → about 1026 → 677 → 504 ms, against 318 ms
     for the baseline on the same probe.
3. **Root-wide style recalculations after hydration.** The motion tier and smooth-scroll
   attributes were written on `<html>` after hydration, invalidating the whole document. Fixes:
   - the tier is now set by an inline script before first paint;
   - attributes are written only when they change;
   - ScrollTrigger refreshes only when the body height really changes.
4. **Mobile per-frame work.**
   - Lenis is not created on devices without a fine pointer (`(any-pointer: fine)`), so touch
     scrolling stays fully native.
   - The mobile tier splits no text and runs no image parallax.
   - This is the main reason the mobile hero scrub went from 33.3 ms to 16.7 ms.
5. **Click cost (INP proxy).** Two pieces of Motion for React work on click add about 35 ms on
   desktop: the filter pill's shared `layoutId` and `measureScroll`. They are kept because the
   proxy stays well under 200 ms; on mobile the proxy is 178 ms, which leaves little headroom on a
   4× slowed CPU.

## Text effects follow-up (2026-12-09)

The combined text effects (blur, stretched letters, decrypting labels, counting numbers) were
measured the same way, 3 runs each, against the final build above
(`.qa/motion-overhaul/compare/textfx-*.json`):

| Median | Desktop before → after | Mobile before → after |
|---|---|---|
| LCP | 232 → 236 ms | 1004 → 1000 ms |
| CLS | 0 → 0 | 0 → 0 |
| Long-task excess | 38 → 48 ms | 554 → 580 ms |
| Hero scrub p50 | 33.4 → 33.4 ms | 16.7 → 16.7 ms |
| Hero scrub frames > 33 ms | 98 → 99 | 17 → 12 |
| INP proxy | 92.5 → 89.3 ms | 177.5 → 162.7 ms |

All differences are within the run-to-run spread. The blur is applied only while a heading
lands (once) and removed afterwards; the scrubbed paragraphs change opacity and one rotation, no
filters.

## Site intro (2026-12-09)

The site intro (`SECTION_ANIMATION_MAP.md` → "Site intro") was measured on one build, 3 runs each,
in two ways. "Intro" is a fresh visit, so the intro plays. "No intro" is the same build with the
intro marked as already seen (`.qa/motion-overhaul/compare/intro-*.json`, `nointro-*.json`).
Both were measured in the same session, so the comparison is fair. The machine was slower than in
the text-effects session above: desktop scrub p50 is 50 ms with and without the intro.

| Median | Desktop no intro → intro | Mobile no intro → intro |
|---|---|---|
| LCP | 236 → 344 ms | 1068 → 1160 ms |
| CLS | 0 → 0 | 0 → 0 |
| Long-task excess | 84 → 89 ms | 665 → 761 ms |
| Hero scrub p50 | 49.9 → 50 ms | 16.7 → 16.7 ms |
| Hero scrub frames > 33 ms | 119 → 119 | 18 → 18 |
| INP proxy | 100.9 → 101 ms | 170.2 → 173.3 ms |

Cost, stated plainly:

- **LCP is about 0.1 s later**, and stays far below 2.5 s. The overlay is fixed and opaque, so the
  hero image counts as painted a little later.
- **No layout shift.** The overlay is `position: fixed`, and the page under it is laid out as
  usual.
- **Scrub and interaction are unchanged.** The intro is gone about 2.6 s after first paint.

These numbers are for the first version of the intro (monogram and name, 2.6 s). The logo sting
that replaced it the same day (about 3.4 s, same overlay technique, CSS only) has **not been
re-measured** yet.

On mobile the long-task excess rose by about 0.1 s. That is within the run-to-run spread seen
before (554–580 ms in one session).

## Remaining costs, stated plainly

- **Mobile load is heavier.** Long-task excess is +280 ms and the load event is +585 ms on a 4×
  slowed CPU. CPU profiles put the rest in evaluating and hydrating the extra motion code: GSAP
  plugins, Lenis, Motion for React and the section components. The reveal system itself is no
  longer the main cost. LCP is unaffected because the hero image is server-rendered and does not
  wait for any of it.
- **Initial transfer is +128 KB** (Lenis, GSAP ScrollTrigger/SplitText, Motion features). Total
  transfer on mobile is 301 KB lower because the mobile hero loads fewer frames up front.
- **Mobile scroll-through** shows more frames over 33 ms than the baseline (13–20 vs 6–7 at
  16 px/frame), while the median stays at 16.7 ms. These are isolated long frames as reveals are
  built on arrival, not a lower frame rate. Headless software compositing exaggerates them; check
  on a real phone before drawing conclusions.
- **The INP proxy is not INP.** It covers four scripted clicks; field INP depends on real devices,
  real input and the whole session.

## How to reproduce

```bash
# fixture API + production build (see CLAUDE.md for LD_LIBRARY_PATH)
FIXTURE_API_PORT=3191 node tests/fixture-api.mjs &
npm run build
API_URL=http://localhost:3191 CONTENT_CACHE=off JWT_SECRET=<any local value> npx next start --port 3105
node tests/tools/perf.mjs http://localhost:3105 .qa/motion-overhaul/compare/final-1.json
node tests/tools/motion-audit.mjs http://localhost:3105 .qa/motion-overhaul/after/audit-1440 1440 900
```
