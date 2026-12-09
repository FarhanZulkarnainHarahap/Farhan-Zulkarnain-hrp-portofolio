# Animation guidelines

Rules for adding or changing motion on the public site. How the system works: `MOTION_SYSTEM.md`.
What exists today: `SECTION_ANIMATION_MAP.md` and `src/lib/motion/registry.ts`.

## 1. Before writing an animation

1. Say what it is for: orientation (where am I, what changed), feedback (my input landed),
   hierarchy (read this first), or atmosphere (the place is alive). If it is none of these, leave
   it out.
2. Check the section's intensity budget (`INTENSITY` in `src/lib/motion/config.ts`, table in
   `SECTION_ANIMATION_MAP.md` §2). A footer link does not get what a project card gets.
3. Look for a primitive that already does it (§3). New one-offs are the exception.
4. Add or update its entry in `src/lib/motion/registry.ts` (trigger, target, timing, owner,
   interruption, cleanup, reduced). An animation without an entry is a bug.

## 2. Choosing the engine

| Need | Engine | Why |
|---|---|---|
| Anything tied to scroll position (scrub, pin, progress, one-shot reveal on entering) | GSAP + ScrollTrigger | one clock with Lenis; reversible; cleaned up by `useGSAP` |
| Timelines, split text, Flip, pointer planes (`quickTo`) | GSAP | sequencing and precise control |
| Hover, press, drag-like pointer response, shared-layout indicators, mount/unmount of menus | Motion for React (`m.*` inside the existing `LazyMotion`) | springs are interruptible and retarget mid-flight |
| Ambient loops; simple colour/underline/opacity hover states | CSS | no JavaScript, no main-thread cost at rest |

Never animate the same property of the same element from two engines. If a component needs a
GSAP reveal and a Motion hover, put them on different layers (an outer wrapper and an inner
body), as `InteractiveCard` and `RevealImage` do.

## 3. Primitives

| Primitive | Use for |
|---|---|
| `<Reveal variant="rise \| fade \| slide \| tilt \| draw" stagger delay>` | a block (or its direct children, with `stagger`) entering the viewport |
| `<RevealText variant="lines \| words \| chars \| cross \| scrub">` | headings and lead paragraphs (accessible SplitText; the original text stays the accessible name) |
| `<RevealImage variant="curtain \| frame \| scrub" parallax={n}>` | screenshots and photos: clip-path mask plus inner depth |
| `<Entrance>` with `data-intro="eyebrow \| lead \| cta \| status \| visual"` | the opening block of a standalone page |
| `<SectionTransition label from>` | the hand-off at the top of a home section |
| `<InteractiveCard bleed tilt lift>` | pointer-aware cards (static hit area + spring body; CSS inner layers read `--card-px/--card-py/--gx/--gy`) |
| `<MagneticButton strength>` | primary actions and important links |
| `<AmbientMotion variant="pulse \| beam">` + `useMotionVisibility` | small ambient accents that pause off screen |
| `scrollToTarget(target, { offset })` | any programmatic scroll (never `window.scrollTo` with smooth behaviour, never `scrollIntoView({ behavior: "smooth" })`) |

## 4. Numbers

Use the tokens, not literals: `DURATION`, `EASE`, `STAGGER`, `SPRING`, `AMPLITUDE`, `TRIGGER` in
`config.ts`, and the `--duration-*` / `--ease-*` custom properties in `globals.css`.

| | Range (brief) | Tokens |
|---|---|---|
| Micro feedback (press, toggle) | 120–200 ms | `DURATION.micro` 160 ms, `SPRING.press` |
| Hover | 200–400 ms | `DURATION.hover` / `--duration-hover` 320 ms, `SPRING.hover` |
| Reveal | 400–800 ms | `DURATION.reveal` 700 ms |
| Editorial text | 600–1000 ms | `DURATION.editorial` 950 ms |
| Section transitions | 600–1200 ms | `DURATION.section` 1.1 s |
| Ambient loops | 6–20 s | per element, out of phase (negative delays) |
| Floating | 3–12 px | content layers; × `--ambient-amp` |
| Rotation | 0.5–3° | idle ≤ 0.8°, card tilt ≤ 2.5° |
| Breathing scale | 1.00–1.025 | content layers; light pools may reach 1.06 |
| Card lift / media scale / pointer shift | 4–8 px / 1.03–1.07 / 3–10 px | `AMPLITUDE.cardLift` 6, `cardMediaScale` 1.05, `cardMedia` 8 |
| Hero pointer planes | 2–5 / 4–8 / 6–12 px | `AMPLITUDE.hero*` 4 / 7 / 11 |

## 5. Hard rules

- Transform and opacity only for anything that loops or follows the pointer or the scroll.
  One-shot `clip-path` reveals are allowed. No animated `filter`, `box-shadow`, `width/height`,
  `top/left` or `background-position`; put a glow on a pseudo-element and animate its opacity or
  scale instead.
- Nothing important animates forever. Text never loops; loops live on decoration.
- Every GSAP animation is created inside `useGSAP` (scoped, reverted on unmount). Lists that
  change pass `dependencies` and `revertOnUpdate: true`. Breakpoint-specific work goes through
  `gsap.matchMedia()`.
- Reduced motion is the site's own "Reduce motion" choice (⌘K), not the OS setting
  (`MOTION_SYSTEM.md` §3). Under it nothing is hidden, split, smoothed or looped; state changes are
  instant. Use `motionAllowed()` in scripts and `:where(html:not([data-motion-tier="reduced"]))` around CSS
  loops (never `@media (prefers-reduced-motion)`; `motion-safe:` / `motion-reduce:` are fine, they
  are redefined). Test it (`tests/motion.spec.ts` has a reduced case and a site-switch case; the
  suite's default quiet state comes from `tests/motion-pref.ts`).
- Text effects are combinations built on GSAP (`presets.ts` → `textReveal`,
  `text-effects.ts`): movement plus a short blur that clears as the text lands, stretched letters
  in masked lines, decrypting labels, counting numbers. No second animation library (no anime.js,
  no copied React Bits packages): React Bits' text components are GSAP- or Motion-based, so their
  patterns live here on the engines the site already has. Rules: once only; blur is removed at the
  end (`clearProps: "filter"`); no per-frame blur in scrubs; labels and numbers keep their width
  (monospace, reserved `ch`); never on body copy that is being read.
- Pointer effects only on the desktop tier (`usePointerEffects()`); touch gets press states.
- Pre-hiding is reserved for entrance elements (`[data-intro]`) above the fold. Everything below
  the fold is hidden by the primitives only after hydration, and never when already on screen.
- Do not create scroll-triggered once-only tweens up front. Use the presets (`blockReveal`,
  `splitReveal`, `imageReveal`): they mark the targets `[data-reveal="pending"]` and build the
  tween when the trigger is reached. Every tween created at load reads styles and layout right
  after the previous one wrote them.
- New `useGSAP` setups for content below the fold go through `afterPlacement(contextSafe, setup,
  element)`: with the element given, the setup runs in idle time when the element is off screen.
- Reveals fade with `opacity`, never `autoAlpha`/`visibility`: content that is pending or mid-reveal
  must stay focusable, clickable and in the accessibility tree (a focused link hidden by
  `visibility` loses focus; a click on it falls through to what is underneath).
- Phones (mobile tier) get no per-frame scroll work beyond what a section needs: no text splits,
  no word scrubs, no image depth. Measure before adding any.
- Anything that depends on where the page is (is it on screen yet? which milestones are already
  passed?) is decided inside `afterPlacement(contextSafe, …)`, not directly in the `useGSAP`
  body: after a client navigation the router scrolls in the same commit, after your layout
  effect has run.
- One engine per element and property. A staggered `Reveal` moves the direct children of its
  group, so a child that owns a transform with Motion (MagneticButton, InteractiveCard) renders
  a plain wrapper first and puts its `m.*` element inside it.
- No CSS `scroll-behavior: smooth`. Anchor landing comes from the root `scroll-padding-top`; do
  not add `scroll-margin-top` to sections. Scroll in code through `scrollToTarget` only: it lets
  the visitor's key, click, touch or wheel stop a glide, and resolves `false` when that happens
  (do not move focus then).
- A box that crops a larger, moving scene uses `overflow: clip`, not `hidden` (`.hero__stage`):
  a hidden box is still scrollable by `scrollIntoView` (find in page, screen readers, focus),
  which shifts the scene with no way back.
- Ambient loops pause off screen (`[data-ambient]` + `useMotionVisibility`) and in a hidden tab.
- Measure layout outside the frame loop. Per-frame callbacks do arithmetic and writes only; read
  sizes on mount and on resize, and use layout sizes (`offsetWidth`) rather than
  `getBoundingClientRect()` when the element may be inside a scaled layer.
- No new dependencies without a reason written in `MOTION_SYSTEM.md` §10.

## 6. Avoid (from the brief)

Generic fade-up everywhere; parallax in every section; neon glow; particle backgrounds;
unjustified 3D; continuously animated important text; visual noise; heavy scroll inertia or
hijacked native scrolling; anything that breaks mobile navigation, routing, the API data or the
contact form.

## 7. Checking your work

- `npx tsc --noEmit -p .`, `npm run lint` (0 errors), `npm run build`. (`next-env.d.ts` imports
  the route types of whichever Next process wrote it last; while a dev server runs it points at
  `.next/dev/types`.)
- `npx playwright test tests/motion.spec.ts tests/hero.spec.ts --project=app` (motion enabled in
  those specs), then `npm run test:fast`.
- `node tests/tools/motion-audit.mjs <url> <outDir> [width] [height]`: idle pixel change,
  running animations, running GSAP tweens at rest (should be 0), hover probes.
- `node tests/tools/perf.mjs`: LCP, CLS, interaction latency, hero frame intervals.
- After changing `globals.css`: `npx playwright test tests/admin-visual.spec.ts` (dashboard
  baselines must not change) and `node design/contrast.mjs`.
- `/dev/motion` (development only) shows the live counters and every primitive.
