# Motion system

How motion works on the public site after the creative motion overhaul (December 2026). Companion
documents: `ANIMATION_GUIDELINES.md` (rules for adding motion), `SECTION_ANIMATION_MAP.md` (what
each section does), `PERFORMANCE_REPORT.md` (measurements), `MOTION_AUDIT.md` (the starting point).
The machine-readable contract for every animation is `src/lib/motion/registry.ts` (listed on
`/dev/motion` in development).

## 1. Engines and their jobs

| Engine | Used for | Never used for |
|---|---|---|
| GSAP 3 (`src/lib/gsap.ts`, the only import path) | Entrances, reveals, scroll choreography (ScrollTrigger), editorial type (SplitText), the hero frame settle, pointer parallax planes, the /projects Flip | Hover springs on cards and buttons |
| Lenis (`src/lib/motion/scroll.ts`) | Wheel smoothing and smooth anchor scrolling, driven by GSAP's ticker | Touch scrolling (native momentum is kept), reduced motion |
| Motion for React (`framer-motion`, `m` components inside `<LazyMotion strict>`) | Springs: magnetic actions, card lift/tilt, press feedback, shared-layout indicators (nav, filters, project index, stack pills), mobile menu stagger | Scroll-linked effects |
| CSS (`src/app/globals.css` §5 and component blocks) | Ambient/idle loops, hover transitions that need no physics, focus lines, underlines | Anything that needs to read layout or scroll |

One clock: `gsap.ticker` drives Lenis (`lenis.raf`), every Lenis scroll event calls
`ScrollTrigger.update`, and the hero's settle loop is a ticker callback that removes itself when the
frame has settled. There is no other `requestAnimationFrame` loop on the site. Lag smoothing is off
while Lenis runs so Lenis and ScrollTrigger always see the same time.

## 2. Files

```
src/lib/gsap.ts                     plugin registration (ScrollTrigger, SplitText, CustomEase, useGSAP), eases, defaults
src/lib/motion/config.ts            DURATION, EASE, STAGGER, SPRING, AMPLITUDE, INTENSITY, tiers (single source of numbers)
src/lib/motion/easing.ts            the four shared curves, registered as CustomEase "motion.*"
src/lib/motion/scroll.ts            Lenis lifecycle, scrollToTarget, pause/resume for modals, navOffset
src/lib/motion/presets.ts           blockReveal, textReveal, imageReveal, imageParallax
src/lib/motion/timelines.ts         pageEntrance, journeyRail
src/lib/motion/registry.ts          animation contract (trigger, target, timing, owner, interruption, cleanup, reduced)

src/components/motion/
  MotionProvider.tsx                LazyMotion + MotionConfig, html[data-motion-tier], html[data-tab-hidden], html.motion-ready, window.__motion
  SmoothScrollProvider.tsx          creates/destroys Lenis, same-page anchors (history + focus), ScrollTrigger refresh on resize/fonts/route
  motion-features.ts                domMax, loaded asynchronously by LazyMotion
  Reveal.tsx / RevealText.tsx / RevealImage.tsx / Entrance.tsx    reveal primitives (GSAP)
  SectionTransition.tsx             editorial hand-off between home sections
  AmbientField.tsx                  fixed ambient light behind the site, tone per section
  AmbientMotion.tsx                 small ambient accents (pulse, beam)
  MagneticButton.tsx                magnetic wrapper (Motion springs)
  InteractiveCard.tsx               pointer-aware card (static hit area + spring body)
  ScrollProgress.tsx                reading progress under the header

src/hooks/
  useMotionTier.ts                  tier as React state (useSyncExternalStore), usePointerEffects
  useMotionVisibility.ts            [data-visible] while on screen (pauses CSS loops off screen)
  useMouseParallax.ts               GSAP quickTo pointer planes (hero)
  useJourneyRail.ts                 wires a .journey list to timelines.journeyRail
```

Removed by the overhaul: `components/motion/MotionController.tsx` (IntersectionObserver reveals),
`lib/motion/scheduler.ts` (hand-written rAF scheduler), `components/home/hero/HeroParallax.tsx`
(CSS-variable parallax), every `[data-reveal]`, `[data-mask-reveal]` and `.mask-line` rule.

## 3. Device tiers

`currentTier()` (`config.ts`) resolves, in this order:

**The operating system's `prefers-reduced-motion` is not used** (owner's decision, 2026-12-09).
Windows reports "reduce" whenever "Animation effects" is off, which silently removed the hero
track, the smooth scroll and every reveal for visitors who never asked for it. The site has its
own switch instead: "Reduce motion" / "Turn animations back on" in the command palette (⌘K),
stored in `localStorage["site-motion"]` and applied by the inline head script before first paint
(`data-motion-tier="reduced"`). Choosing it reloads the page so every layer starts clean. CSS
gates loops and motion-only states with `:where(html:not([data-motion-tier="reduced"]))` (zero
specificity, so the cascade is unchanged), and Tailwind's `motion-safe:` / `motion-reduce:` are
redefined on the same attribute (`globals.css`). The dashboard keeps following the OS setting.

| Tier | Media query | Scale (`TIER_SCALE`) | What runs |
|---|---|---|---|
| reduced | site choice "Reduce motion" (`localStorage["site-motion"] = "reduce"`) | 0 | Nothing moves. No Lenis, no reveals, no splits, no loops, no pointer effects. All content visible; state changes (pressed, open, current) are instant. |
| desktop | `min-width: 1024px` and `hover: hover` and `pointer: fine` | 1 | Everything: Lenis, reveals, scroll choreography, pointer parallax, magnetic actions, card tilt, sticky project index, heading line splits on page entrances. |
| tablet | `min-width: 640px` | 0.6 | Lenis (wheel only, and only with a mouse or trackpad present), reveals, scroll choreography, ambient at 60 % amplitude. No pointer effects (no fine pointer assumed). |
| mobile | otherwise | 0.35 | Lightweight: once-only reveals without text splitting (text blocks rise whole; the word scrub becomes a single reveal), image masks without scroll depth, ambient at 35 % amplitude, two ambient light pools hidden, native touch momentum, no pointer effects, no sticky index, H1s are never hidden (LCP). Measured reason: per-frame scrubs and splits inside scroll frames halved the frame rate at 4× CPU (`PERFORMANCE_REPORT.md`). |

The tier is written to `<html data-motion-tier>` by the inline head script before first paint (same
queries, `TIER_QUERY`, interpolated into the script) and kept up to date by MotionProvider, which
writes it only when it actually changes. Written after hydration instead, the root attribute
changed an inherited custom property and restyled the whole page during the busiest task of the
load. CSS reads it through `--ambient-amp` (1 / 0.6 / 0.35), which scales every ambient keyframe
offset. The server render and hydration use "reduced" (the fully visible markup), so there is never
a hydration mismatch.

## 4. First paint and hydration

1. An inline head script (`app/layout.tsx`) adds `html.js-motion` when motion is allowed, and
   `html.hero-scrub` under the same conditions the hero player uses (no Save-Data, ≥ 2 GB memory).
2. CSS pre-hides only entrance elements while `html.js-motion:not(.motion-ready)`: `[data-intro]`,
   `[data-intro-line]`, the hero veil, the header on its first load, and H1s inside an entrance on
   desktop only.
3. GSAP writes the same start states inline in `useGSAP` (layout effect, before paint), then
   MotionProvider adds `.motion-ready` one frame later, so the CSS pre-hide hands over to GSAP
   without a flash.
4. Failsafe: if `.motion-ready` has not appeared after 2.5 s, the head script removes `js-motion`
   and everything shows. On a slow phone hydration can finish after that (measured: about 3.8 s
   on the 4× CPU, 1.6 Mbps profile); HeroMotion then skips the entrance (it would hide the shown
   hero and bring it back) and only switches the idle loops on.
5. Below-the-fold reveals hide their targets only after hydration (they are off screen then);
   anything already on screen at mount (deep links, back navigation) is never hidden
   (`alreadyVisible`).
6. That "on screen" check runs after placement (`afterPlacement` in `lib/motion/presets.ts`, a
   microtask queued from `useGSAP`): after the whole React commit, including the router's scroll
   for a client navigation (top of the new page, or the `#hash` target), and before the browser
   paints. Measured inside the layout effect itself, a page reached by a client navigation would
   still see the previous page's scroll position: most reveals were judged "already visible" and
   never armed (2 of 15 triggers on `/about`).
7. All setups of one commit share that microtask and are measured in one read pass. Setups whose
   element is on screen run at once; the rest wait for idle time (`requestIdleCallback`, timeout
   600 ms; a 32 ms timeout where it is missing), a few at a time, and measure their element
   again first: content that reached the screen meanwhile stays as rendered.
8. Once-only reveals (block, text, image, section caption) are built when their trigger is
   reached, not up front: until then their targets carry `[data-reveal="pending"]`
   (`opacity: 0`: layout untouched, still focusable and in the accessibility tree; focus shows
   it at once, in place, so a press on it is never lost to the reveal's offset) and a plain ScrollTrigger watches the trigger. The
   tween (and the SplitText split) is created in `onEnter`, inside the component's GSAP context,
   in the same frame as the attribute is removed. Creating a scroll-triggered tween reads computed
   styles and layout and renders its start state on the spot, so creating them all at load made a
   chain of forced style and layout passes (about 450 on the home page, about 0.9 s at 4× CPU;
   `PERFORMANCE_REPORT.md`). Scrubbed effects (text scrub, image scrub, depth, the journey rail,
   transition lines) follow the scroll from the start and are still created during setup.
9. Site intro (`SECTION_ANIMATION_MAP.md` → "Site intro"): on the first public page of a visit the
   same head script also adds `html.intro-playing`. The overlay is pure CSS and starts with the
   first paint; the hero and page entrances are created paused in `useGSAP` as usual (their start
   states still hide the targets under the overlay) and are played through `onIntroOpen`
   (`lib/motion/intro.ts`) when the overlay opens, so the visitor sees the entrance instead of a
   page that already played it.

## 5. Ownership: one owner per property per element

When two engines animate the same component they use different layers. Examples:

| Component | Layer → owner |
|---|---|
| Hero | section entrance timeline (GSAP) · `.hero__scene` x/y pointer plane + entrance scale (GSAP) · `.hero__scene-idle` breathing (CSS) · canvas frames (hero-player) · hotspot wrappers position (HeroHotspots) · hotspot inner layers (CSS) |
| Project card | `[data-project]` wrapper filter swap (CSS) · `.interactive-card` static hit area (no transform) · `.interactive-card__body` lift + tilt (Motion) · `RevealImage` root clip-path (GSAP) · `.reveal-image__inner` scale/yPercent depth (GSAP) · `.card-media` hover zoom + pointer shift (CSS, from `--card-px/--card-py`) |
| Magnetic action | outer span: layout, and the reveal/entrance offset when it sits in a staggered group (GSAP) · inner `.magnetic` x/y + press scale (Motion) · the button/link inside: colours, sweep (CSS) · its label/icon `translate` from `--magnetic-x/-y` (CSS) |
| Journey | rail fill scaleY + tip y (GSAP) · milestone attributes `[data-reached]`/`[data-current]` (GSAP ScrollTrigger callbacks) · everything visual keyed on those attributes (CSS transitions) |

A staggered `Reveal` (and the hero entrance) animates the direct children of its group, so a
component that owns its own transform with Motion must not be that direct child: it renders a
plain wrapper first (MagneticButton, InteractiveCard). Before MagneticButton had one, GSAP's start
offset and Motion's springs wrote the same `transform`, and the result depended on which loaded
last (on a first visit Motion's async features reset the reveal offset; after a client navigation
they did not).

Transform and opacity only, except one-shot clip-path reveals (image masks, date wipes, typing) and
stroke-dashoffset on the success check. No animated `filter`, `box-shadow`, `background-position`
or layout properties on anything that loops.

## 6. Smooth scroll

- Created only when motion is allowed and a mouse-like pointer exists (`(any-pointer: fine)`):
  on touch-only devices there is no wheel to smooth, and Lenis would still read the scroll
  position on every native scroll event (a forced layout per frame on a phone).
- Options: `lerp 0.12`, `wheelMultiplier 1`, `smoothWheel true`, `syncTouch false` (touch stays
  native), `autoRaf false` (driven by `gsap.ticker`), `anchors false` (handled below),
  `stopInertiaOnNavigate true`. Dialogs and `[data-lenis-prevent]` scroll natively.
- Same-page anchors (`#id`, `/#id` on the current path) are intercepted in the capture phase by
  SmoothScrollProvider: `pushState` (Back/Forward keep working), Lenis glides there in 0.6–1.4 s
  depending on distance, then focus moves to the target (`tabindex="-1"`, `data-anchor-target`
  hides the outline). The skip link jumps instantly. Links inside an open dialog (mobile menu)
  scroll after the dialog has closed. Links marked `data-scroll="manual"` (back to top) handle
  themselves.
- The visitor always wins over a glide: a key (other than a lone modifier), a pointer press, a
  touch or the wheel during the glide stops it where it is (`lenis.reset()`), and focus then
  stays where the visitor's own input puts it (`scrollToTarget` resolves `false`). Lenis ignores
  native scrolling while its own animation runs, so without this, keyboard and scrollbar
  scrolling would be overridden until the glide landed. A script's `window.scrollTo` is not
  input: it is still ignored during a glide (tests wait for the landing).
- Where an anchor lands is defined once, in CSS: `scroll-padding-top: var(--nav-height)` on the
  root (sections carry no extra `scroll-margin-top`). Smooth anchors use the same value, so a
  glide, the browser's fragment jump on load (`/#contact`) and the router's scroll after a
  cross-page link (`/about` → `/#projects`) all put the section's top edge right under the
  header. `scrollToTarget` always resolves the position to a number before calling Lenis: given
  an element, Lenis would subtract scroll-margin and scroll-padding again on top of the offset.
- No CSS `scroll-behavior: smooth` on public pages, and `html.lenis` forces
  `scroll-behavior: auto !important`. A CSS-smoothed jump (fragment on load, router
  `scrollIntoView`) is cancelled midway by the instant scroll restore inside
  `ScrollTrigger.refresh()`, which stranded deep links near the top of the page; ScrollTrigger
  also re-applies an inline `scroll-behavior: smooth` after each refresh if it saw one when it
  first registered the window, which the `!important` rule neutralises.
- Modals (mobile menu, ⌘K palette) call `pauseSmoothScroll()` / `resumeSmoothScroll()` (counted).
- ScrollTrigger refreshes itself on the window's load event and on viewport resize. On top of
  that SmoothScrollProvider refreshes it (debounced 200 ms) only when something can have moved:
  a change of the body's height (images, retried data; the observer's first report and pure
  width changes are ignored), web fonts that finish after load, and route changes after the
  first page. Each refresh reverts and re-renders every scroll-linked animation, so redundant
  ones are a full style and layout pass each. Lenis re-measures on route change.
- Reduced motion: Lenis is never created; `scrollToTarget` jumps instantly.

## 7. Idle (ambient) engine

All idle motion is CSS keyframes on transform/opacity with `alternate` direction (never a snap
back) or a loop whose restart is invisible (pings that fade out). Durations differ per element
(3.2–26 s) and start with negative delays, so nothing pulses in sync. Amplitudes stay within the
brief: drift 3–14 px, rotation ≤ 0.8°, breathing scale ≤ 1.06 for light pools (1.025 for content
layers).

Pausing (paused, never removed, so a loop resumes where it stopped):

- `[data-ambient]:not([data-visible])` → `animation-play-state: paused` for the block and its
  descendants; `useMotionVisibility` sets `[data-visible]` with an IntersectionObserver (15 %
  margin).
- `html[data-tab-hidden]` (set by MotionProvider) pauses every loop on the page.
- Reduced motion (the site's choice): loops are declared only inside
  `:where(html:not([data-motion-tier="reduced"]))`.

Inventory: see `SECTION_ANIMATION_MAP.md` → "Idle inventory".

## 8. Lifecycle and cleanup

- Every GSAP animation is created inside `useGSAP` (a `gsap.context`): tweens, timelines,
  ScrollTriggers and SplitText instances are reverted on unmount. Lists that change (filters,
  retried data) use `dependencies` + `revertOnUpdate: true`.
- Breakpoint-dependent work uses `gsap.matchMedia()` inside `useGSAP` (the project index).
- The hero's scroll choreography sits in its own context and is reverted immediately if the frame
  player gives up (`html.hero-scrub` removed), so the static hero keeps its copy.
- Motion for React components hold no global listeners; springs are per component.
- Reveals that depend on where the page is (`alreadyVisible`, the journey rail's starting state)
  are set up through `afterPlacement`, after the router has scrolled (§4). A deferred setup is
  dropped if its component unmounts first; a pending reveal's attribute is removed when its
  context reverts, so content is never left hidden.
- Route changes: AmbientField rebuilds its tone triggers for the new page; SmoothScrollProvider
  refreshes ScrollTrigger. `tests/motion.spec.ts` visits `/about`, goes round home → `/projects`
  → home → `/about` three times, and compares the list of live triggers on both visits after a
  scroll through the whole page: the page's own triggers and the persistent header/page ones
  must match exactly. Once-only reveals retire their trigger when their end is passed, and the
  footer, part of the layout, is never remounted, so whether its reveals have retired depends on
  the pages visited before: the footer may only have fewer triggers, never more.

## 9. Diagnostics

- `window.__motion` (MotionProvider): `tier()`, `lenis()`, `triggers()` (ScrollTrigger count),
  `triggerList()` (what each trigger watches: `region tag#id.class`, region = main, footer,
  header or page), `activeTweens()` (running GSAP tweens), `pending()` (off-screen setups still
  waiting for idle time; tests that count triggers wait for 0).
- `window.__hero` (hero-player): `stats()` → frames, decoded cache size, `active`, `ticking`.
- `/dev/motion` (development only, 404 in production): live counters, one sample of each
  primitive, and the registry table.
- `tests/tools/motion-audit.mjs <url> <outDir> [width] [height]`: idle pixel change per section,
  running animations, running GSAP tweens, hover probes.

## 10. Dependencies

| Package | Status |
|---|---|
| `lenis` ^1.3.30 | Added (the only new dependency). |
| `gsap` 3.15.1, `@gsap/react` | Kept; now the primary engine on every public page. SplitText and CustomEase ship with `gsap`. |
| `framer-motion` 12.42.2 | Kept (it is Motion for React); now used on public pages through `LazyMotion` + `m` (features loaded asynchronously). The dashboard's existing use is unchanged. |
| Removed | No package removed; three internal modules removed (see §2). |
