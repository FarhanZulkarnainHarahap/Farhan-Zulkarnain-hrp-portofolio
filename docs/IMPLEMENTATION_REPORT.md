# Motion overhaul: implementation report

What the "Complete Creative Motion Overhaul" changed, why, and how it was checked. This report
summarises; the details live in:

- `MOTION_SYSTEM.md`: architecture and runtime rules;
- `ANIMATION_GUIDELINES.md`: how to add an animation;
- `SECTION_ANIMATION_MAP.md`: what moves where;
- `PERFORMANCE_REPORT.md`: measurements;
- `MOTION_AUDIT.md`: the Phase 00 starting point.

Commits: `4b484c0` (audit) → `23185ab` (motion system) → `ace6fb3` (tests) → `24da266` (docs) →
the Phase 14–17 commits that follow them (performance, accessibility, loop timing, reports).
Nothing has been pushed or deployed.

## 1. Original problems

Measured in Phase 00 (`MOTION_AUDIT.md`):

- **Lifeless when idle.** No pixel changed in 2 s of idling in About, Projects, Journey or the
  Footer.
- **Mechanical.** Every block used the same 720 ms opacity + 16 px rise, and every heading used
  the same mask.
- **Weak hover feedback.** Skill tags did not react; cards only lifted 6 px.
- **Disconnected sections.** Each section was a flat slab behind a 1 px border.
- **Little depth.** There was no depth below the hero.
- **A hero scroll regression.** The scrub ran at 33 ms frames: dust animated
  `background-position` under a blend mode, and the hotspots forced a synchronous layout.

## 2. Root causes

- **Four uncoordinated motion mechanisms:**
  - CSS reveals toggled by an IntersectionObserver controller;
  - a hand-written rAF scheduler;
  - CSS-variable pointer parallax;
  - a separate scroll listener with React state in the header.
- **Native scroll with no easing**, so nothing could be choreographed against it.
- **No ambient layer** outside the hero, and **no shared interaction primitives** (springs,
  magnetic, pointer-aware cards).

## 3. Architecture

One system, one clock (`MOTION_SYSTEM.md` §1):

- **GSAP** (`src/lib/gsap.ts` is the only import path) owns:
  - entrances and reveals;
  - every scroll-linked effect (ScrollTrigger);
  - editorial type (SplitText, accessible: the original text stays in the accessibility tree);
  - the hero frame settle, the pointer planes and the /projects Flip.
- **Lenis** smooths the wheel only. It is driven by `gsap.ticker` and calls `ScrollTrigger.update`
  on every scroll, so there is no second rAF loop. It is not created under the site's "Reduce motion" choice or on
  devices without a mouse or trackpad.
- **Motion for React** (`m` inside `<LazyMotion strict>`, features loaded asynchronously) owns:
  - springs: magnetic actions, card lift and tilt, press feedback;
  - shared-layout indicators: nav, filters, project index, stack pills;
  - the mobile menu stagger.
- **CSS** owns the ambient loops (transform and opacity only) and the physics-free hovers.
- **One owner per property per element.** Where two engines touch one element they animate
  different layers. Every animation is declared in `src/lib/motion/registry.ts`, and
  `tests/motion.spec.ts` checks the runtime against it.
- **Device tiers** (`desktop`, `tablet`, `mobile`, `reduced`) are set before first paint by an
  inline script. Pointer effects, split text, image depth and ambient amplitude scale with the
  tier.
- **Reveal pipeline** (`src/lib/motion/presets.ts`):
  - setups are batched per commit and measured in one pass;
  - reveals already on screen are built at once;
  - the rest are built in idle time, or only when they are reached;
  - content waiting for a reveal is `opacity: 0` only. It stays laid out, focusable and in the
    accessibility tree, and focusing it shows it at once, in place;
  - without JavaScript, or if hydration fails, a 2.5 s failsafe shows everything.

## 4. Dependencies

- **Added:** `lenis` ^1.3.30, the only new package.
- **Kept:** `gsap` 3.15.1 with `@gsap/react` (now the primary engine), and `framer-motion`
  12.42.2 (Motion for React, now on public routes through LazyMotion).
- **Removed** (internal modules, not packages):
  - `MotionController.tsx`;
  - `lib/motion/scheduler.ts`;
  - `HeroParallax.tsx`;
  - the CSS `[data-reveal]` and `[data-mask-reveal]` systems.

## 5. Modified components

| Area | Files |
|---|---|
| Motion core (new) | `src/lib/motion/{config,easing,presets,registry,scroll,timelines}.ts`, `src/components/motion/{MotionProvider,SmoothScrollProvider,AmbientField,AmbientMotion,Entrance,Reveal,RevealText,RevealImage,SectionTransition,ScrollProgress,InteractiveCard,MagneticButton,motion-features}`, `src/hooks/{useMotionTier,useMotionVisibility,useMouseParallax,useJourneyRail}.ts` |
| Hero | `HeroSection`, `hero/HeroMotion` (new), `hero/hero-player.ts` (ScrollTrigger + ticker), `hero/HeroHotspots` |
| Home sections | `AboutSection`, `about/AboutStack`, `about/CodeCard`, `ProjectsSection`, `projects/BrowserFrame`, `projects/DataDemo`, `JourneySection`, `ContactSection`, `contact/ContactDesk` |
| Site frame | `SiteHeader`, `MobileMenu`, `SiteFooter`, `BackToTop`, `SiteChrome`, `PageHeader`, `NextSteps`, `ThemeProvider` (theme-color fallback) |
| Pages | `about/*`, `projects/{ProjectsExplorer,ProjectTile,ProjectImage,flip}`, `case-study/CaseStudy`, `journey/Timeline`, `contact/ContactForm`, `app/layout.tsx` (pre-paint tier script) |
| Styles | `src/app/globals.css` (motion tokens, ambient loops, hover states; no Tailwind namespace reset) |
| Dev / tests | `app/dev/motion` (registry harness, development only), `tests/motion.spec.ts`, `tests/hero*.spec.ts`, `tests/*-browsers.spec.ts` |

Not touched:

- the data layer listed in `CLAUDE.md`;
- the API routes and `proxy.ts`;
- the auth and dashboard logic;
- the admin styles;
- `next.config.ts`;
- the backend.

## 6. Section behaviour

`SECTION_ANIMATION_MAP.md` §1–3 describes each section in full: the evening-at-the-desk story and
the tone each section borrows, the intensity map, and every effect per section and per tier.

| Section (target) | Carried by |
|---|---|
| Hero (90 %) | frame-sequence scrub, layered entrance, three pointer planes, idle breathing, tracked hotspots |
| Navbar (35 %) | state change on scroll, sliding active indicator, reading progress, menu stagger |
| About (45 %) | word-by-word heading, lead brightening with the scroll, portrait curtain and depth, floating frame, stack pills |
| Projects (85 %) | scrubbed screenshot masks with depth, sticky index with a travelling marker, pointer-aware cards, filter fill and list swap |
| Project details (65 %) | page entrance, framed lead image with depth, chapter headings, key features |
| Journey (50 %) | rail drawn by the scroll with a moving tip, milestones lighting up and dimming back |
| Contact (60 %) | headline lines gliding toward each other, desk tilt-in, lamp pool breathing, magnetic links, form feedback |
| Footer (25 %) | drawn hairline, one travelling light, column stagger, link underlines |

## 7. Idle inventory

`SECTION_ANIMATION_MAP.md` §4 has the full table (keyframes, durations, amplitudes). Rules:

- **Placement.** Loops run only on decoration (light, dust, halos, frames, steam, carets), never
  on important text.
- **Gating.**
  - They run unless the site's "Reduce motion" choice is on (the OS setting is not used; §10).
  - They pause off screen (`[data-ambient]`) and in hidden tabs.
  - Offsets scale with `--ambient-amp`: desktop 1, tablet 0.6, mobile 0.35.
- **No sync.** Repeated details are phase-shifted by their index (`--loop-i`), so nothing pulses
  in step.
- **Seamless restarts.** Every loop either alternates or starts and ends at opacity 0.
- **The ambient field is still.** Animating its screen-sized light pools halved the scroll frame
  rate (§9).

Audit (`.qa/motion-overhaul/after/loops.json`, 3 viewports × 5 pages, a full loop period each):

- 0 errors;
- no loop on text;
- no text moved while idle;
- only compositor properties animated.

## 8. Hover and press inventory

| Element | Response | Engine |
|---|---|---|
| Primary and secondary buttons | magnetic pull (fine pointer), spring press | Motion |
| Project cards | spring lift 5–6 px, tilt ≤ 1.2–2.5° toward the pointer, screenshot zoom 1.05 with an 8 px shift, light following the pointer, edge highlight, title underline, arrow nudge | Motion + CSS |
| Project index rows | title slide, arrow, number lights up | CSS |
| Filter and category pills | pressed fill glides between pills | Motion (`layoutId`) |
| Skill chips | spring lift, icon turn; dimmed chips fade | Motion + CSS |
| Nav links | sliding active indicator, underline | Motion + CSS |
| Text links, footer links | underline drawn from the left | CSS |
| Social marks, contact links | spring-curve turn, magnetic links | CSS + Motion |
| Hero hotspots | ring grows, label appears; the halo stops breathing while hovered | CSS |
| Contact form | focus line, send icon flies off, invalid fields shake once (≤ 7 px, 420 ms) | CSS + GSAP |
| Touch devices | pressed state instead of hover; no tilt or magnetism | — |

## 9. Responsive behaviour

| Tier | Behaviour |
|---|---|
| Desktop | everything: Lenis on wheel, pointer planes, split text, image depth, sticky project index |
| Tablet | reveals and scroll choreography as on desktop; Lenis only when a mouse or trackpad is present; no pointer effects (planes, tilt, magnetism); ambient amplitude 0.6 |
| Mobile | native touch scrolling (no Lenis), portrait hero sequence, no text splits (whole-block rises), no image depth, no sticky project index, H1s never hidden (LCP), ambient amplitude 0.35 |
| Reduced (site choice in ⌘K) | no Lenis, no loops, no scrub track; hero poster; every reveal shown; milestones all reached |

The tier comes from media queries and is written before first paint, so the first frame already
matches the device. Without JavaScript the page is complete and static.

## 10. Accessibility

- **The OS `prefers-reduced-motion` setting is not followed** (owner's decision, 2026-12-09):
  Windows reports it whenever "Animation effects" is off, and it removed the whole scroll story
  for visitors who never asked for that. Visitors who need less motion choose "Reduce motion" in
  the command palette (⌘K). The choice is stored, applied before first paint, and every engine
  honours it: GSAP reveals are skipped, CSS loops are gated, Lenis is not created, and Motion
  springs are disabled (`MotionConfig reducedMotion="always"`). Trade-off: someone who relies on
  the OS setting now gets motion until they find the switch. The dashboard still follows the OS.
- **Content is never hidden from assistive technology** while it waits for a reveal: only
  `opacity` is used (not `visibility` or `autoAlpha`), and focusing it shows it at once. Covered by
  a test.
- SplitText runs with its default `aria: "auto"`: the split parent carries the original text as
  `aria-label` and the pieces are `aria-hidden`, so screen readers read whole sentences.
- Important text never loops or moves when idle (audited).
- Keyboard, touch and the scrollbar stay native. "Back to top" moves focus as well as scroll. The
  mobile menu is a modal sheet that locks scroll, closes with Esc and pauses smooth scrolling.
- Form errors move focus to the field or the summary. The motion on error is brief and decorative.
- Decorative layers are `aria-hidden`. Contrast is still checked by `node design/contrast.mjs`.
- **Site intro** (`SECTION_ANIMATION_MAP.md` → "Site intro"): a logo sting of about 3.4 s on the first public page
  of a visit, at most once per 30 minutes. Any key, press, wheel or touch skips it. It is
  `aria-hidden` with nothing focusable, so the page stays in the accessibility tree throughout.
  It is never shown under "Reduce motion", without JavaScript, or on dashboard and auth pages.
  Covered by `tests/intro.spec.ts`.

## 11. Performance

See `PERFORMANCE_REPORT.md`. In short (lab, median of 3, baseline → final):

- **LCP and CLS:** LCP stays at about 0.23 s on desktop and 1.0 s on mobile; CLS stays at 0.
- **Hero scrub:** the frame median dropped from 50 to 33.4 ms on desktop and from 33.3 to 16.7 ms
  on mobile.
- **INP proxy:** 93 ms on desktop and 178 ms on mobile at 4× CPU, both under 200 ms.
- **What still costs more:**
  - mobile load: long-task excess +280 ms, load event +585 ms;
  - initial transfer: +128 KB;
  - mobile scroll-through: more isolated long frames than the baseline.

## 12. Browser testing

| Check | Result | Evidence |
|---|---|---|
| App suite (Chromium, production build, fixture API, includes admin-visual baselines) | **112 passed** (8.9 min), 2026-12-09 | `npx playwright test --project=app` |
| Cross-browser suite (Chromium, Firefox, WebKit: hero frame sequence, deep links, headings fully shown, card hover springs, ambient loops pausing off screen) | **27 passed** (6.4 min), 2026-12-09 | `npm run test:browsers` |
| Motion audits at 1440, 834 and 390 px (reveals, idle change, hover response) | exit 0, no errors | `.qa/motion-overhaul/after/audit-*` |
| Idle loop audit, 3 viewports × 5 pages | 0 errors, no text movement, compositor-only properties | `.qa/motion-overhaul/after/loops.json` |
| Screenshots (1440, 390) | home, about, projects, journey, contact, footer | `.qa/motion-overhaul/after/*.png` |
| Recordings | hero entrance and idle, home scroll (desktop and mobile), project hover | `.qa/motion-overhaul/after/videos/*.webm` |
| Console errors | none in the audits above | audit JSON `errors: []` |

### Final verification (2026-12-09, final build)

- `npm run lint`: 0 errors. `npm run build`: OK. `node design/contrast.mjs`: exit 0.
- App suite: 112 / 112 passed. This includes:
  - the motion spec: registry, reveals, focus on pending content, route cleanup, mobile tier,
    reduced motion;
  - the hero specs;
  - the admin dashboard pixel baselines.
- Cross-browser suite: 27 / 27 passed in Chromium, Firefox and WebKit.
- The app suite ran with the `dev-quality` web server left out. The owner's own `next dev` was
  running, and Next 16 allows only one dev server per project folder, so that server was not
  stopped. As a result the dev-only hydration check (`public-quality.spec.ts`) was **not run** for
  this final build.

## 13. Known limitations

- **Headless measurements only.** All performance numbers come from headless Chromium with
  software compositing on WSL2. No real phone, Safari or Firefox device was profiled, and field
  INP is unmeasured.
- **Mobile load cost.** Mobile load is heavier than before, from evaluating and hydrating the
  motion code; LCP is unaffected.
- **Mobile scroll-through.** It shows more isolated long frames than the baseline, while the median
  stays at 16.7 ms.
- **Section-transition markers** share one loop timing. They are paused off screen and only one is
  ever visible, so they never appear in step.
- **Project gallery.** There is one image per project in the API, so case studies have no gallery
  transitions; adding one would need data the API does not provide.
