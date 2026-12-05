# Motion audit (Phase 00, 2026-12-05)

Scope: the public site as deployed (`main` @ `22c56d3`), measured locally against the production
build with the fixture API. Evidence: `.qa/motion-overhaul/baseline/` (git-ignored), produced by
`tests/tools/motion-audit.mjs` and `tests/tools/perf.mjs`.

## Stack

Next 16.2.4 (App Router, React 19.2.4, React Compiler off), Tailwind 4, GSAP 3.15.1 (ScrollTrigger,
SplitText, CustomEase, Flip all bundled), @gsap/react 2.1.2, framer-motion 12.42.2 (= Motion for
React; used only by the dashboard), no smooth-scroll library. Backend: separate Express API, not
touched by this work.

## Measured problems

| Problem from the brief | Evidence | Verdict |
|---|---|---|
| Lifeless when idle | Pixels changing in 2 s with no input: About **0 %**, Projects **0 %**, Journey **0 %**, Footer **0 %**, Hero 0.048 % (dust), Contact 0.044 % (steam). Running animations: 0 in four of six sections. | Confirmed |
| Mechanical animation | Every block reveal is the same CSS opacity + 16 px translateY (`[data-reveal]`), the same easing, the same 720 ms. Headings use one mask pattern everywhere. | Confirmed |
| Weak hover feedback | Skill tags: **no hover response**. Buttons: colour swap + 0.97 press. Cards: a 6 px lift. No springs, no pointer-aware response. | Confirmed |
| Disconnected sections | Every section is a flat `--ocean-950` slab separated by a 1 px border-top; nothing carries from one section to the next. | Confirmed |
| No visual depth | Depth only inside the hero (three parallax planes). Nothing below it. | Confirmed |
| Performance regression | Hero scrub frame interval p50 **33.4 ms** (was 16.7 ms before the parallax planes). Root causes: `.hero__dust` animates `background-position` (repaint every frame) on a stage-sized layer with `mix-blend-mode`; HeroHotspots reads text rectangles after the player wrote styles in the same frame (forced synchronous layout). | Confirmed, mine |

## Root causes (architecture)

1. Four uncoordinated motion mechanisms: CSS reveals toggled by `MotionController`
   (IntersectionObserver), a hand-written rAF `scheduler.ts` (hero, journey rail), CSS-variable
   pointer parallax (`HeroParallax`), and a separate scroll listener with React state in
   `SiteHeader`. GSAP is loaded only for the /projects Flip.
2. Native scroll with no easing; every scroll-linked effect is either a one-shot toggle or a raw
   scroll read, so nothing is choreographed against scroll.
3. No ambient layer outside the hero; the page has nothing that lives on its own.
4. No interaction primitives (magnetic, spring, pointer-aware); hover states are per-component CSS.

## Refactor / replace

| Item | Action |
|---|---|
| `components/motion/MotionController.tsx`, `lib/motion/scheduler.ts`, CSS `[data-reveal]` / `[data-mask-reveal]` rules | Replace with a GSAP + ScrollTrigger motion system (one ticker shared with Lenis) |
| `components/home/hero/HeroParallax.tsx` (CSS vars) | Replace with GSAP `quickTo` layers; the heading must not move with the pointer |
| `hero-player.ts` scheduler subscription | Move onto ScrollTrigger progress + `gsap.ticker` |
| `SiteHeader` scroll listener | Replace with ScrollTrigger |
| `.hero__dust` background-position animation, blend mode | Replace with transform-only drift |
| `lib/gsap.ts` | Keep as the single GSAP registry (add ScrollTrigger) |
| framer-motion | Keep (it is Motion for React); load through `LazyMotion` + `m` on public routes |
| Add | `lenis` (smooth scroll, synced with GSAP's ticker) |

## Must be preserved

Hero frame sequence (Canvas, 600/360 frames, tracked hotspots, static fallback); every route and
308 redirect; server-rendered API data with error/empty/retry; the contact form (real POST, honest
states); case-study pages and metadata/OG/sitemap/robots; ⌘K palette; skip link; reduced-motion
and no-JS content visibility; admin dashboard pixel baselines; data-layer files listed in
CLAUDE.md; WCAG AA contrast.

## Baseline numbers (lab, Chromium headless, this machine)

| | Desktop | Mobile (4× CPU, ~1.6 Mbps) |
|---|---|---|
| LCP | 248 ms | 920 ms |
| CLS | 0 | 0 |
| Hero scrub frame p50 / p95 | 33.4 / 66.6 ms | 33.3 / 50 ms |
| Click → next frame | 54 ms | 126 ms |
| JS heap | 10 MB | 11 MB |
| Console errors (9 pages × 2 viewports) | 0 | 0 |
