# Section animation map

What moves where, and why, on the public site after the creative motion overhaul (December 2026).
The per-animation contract (trigger, owner, interruption, cleanup, reduced motion) is
`src/lib/motion/registry.ts`; this document is the narrative view of the same table. System rules:
`MOTION_SYSTEM.md`. Rules for new work: `ANIMATION_GUIDELINES.md`.

## 1. The story the page tells

One evening at the desk. The hero is the desk at night, seen through the frame sequence; each
section below it borrows a light from that scene, so the page reads as one continuous place rather
than a stack of slabs:

| Section | Tone (`data-tone`) | Light it borrows | Beat |
|---|---|---|---|
| Hero `#home` | none (the scene itself) | the whole desk | arrival, the camera tilts over the desk |
| About `#about` | warm | the lamp on the person | who is working here |
| Projects `#projects` | cool | the laptop screens | what has been built |
| Journey `#journey` | neutral | the room | how it got here, in time |
| Contact `#contact` | lamp | the lamp again, closer | back at the desk: talk |
| Footer | (inherits) | a single travelling light | the end of the evening |

Continuity devices:

- `AmbientField` (fixed, behind everything): soft light pools and grain, still (see the idle
  inventory); its warm/cool groups cross-fade (1.4 s) when a section's `data-tone` crosses 55 %
  of the viewport.
- `SectionTransition` at the top of every home section after the hero: a hairline drawn with
  the scroll (scrub), a small caption that glides in from the side the section's content leans
  to (`from="left" | "right" | "center"`), and a breathing marker.
- The hero's bottom edge dissolves into the page (84–100 % of the track), so the first section
  grows out of the scene instead of cutting to it.

## 2. Intensity

The brief's intensity map, and what carries it:

| Section | Target | Carried by |
|---|---|---|
| Hero | 90 % | frame-sequence scrub, layered entrance, three pointer planes, idle breathing, desk hotspots |
| Navbar | 35 % | state change on scroll, sliding active indicator, reading progress, menu stagger |
| About | 45 % | word-by-word heading, lead that brightens with the scroll, portrait curtain + depth, floating frame, stack pills |
| Projects | 85 % | scrubbed screenshot masks with depth, sticky index with a travelling marker, pointer-aware cards, filter fill + list swap |
| Project details | 65 % | page entrance, framed lead image with depth, chapter headings, key features |
| Journey | 50 % | rail drawn by the scroll with a moving tip, milestones lighting up and dimming back |
| Contact | 60 % | headline lines gliding toward each other, desk tilt-in, lamp pool breathing, magnetic links, form feedback |
| Footer | 25 % | drawn hairline, one travelling light, column stagger, link underlines |

## 3. Sections

Every block below is visible without JavaScript and under the site's "Reduce motion" choice (nothing pre-hidden; see
`MOTION_SYSTEM.md` §4). "Mobile" = the mobile tier (no pointer effects, smaller ambient
amplitude, native touch scrolling, no Lenis). On that tier every text reveal below plays as a
whole-block rise (nothing is split, the About and Journey word scrubs included) and images open
their mask without scroll depth: measured on a 4× CPU phone profile, per-frame scrubs and splits
inside scroll frames halved the frame rate (`PERFORMANCE_REPORT.md`).

### Site intro (`SiteIntro`, `BrandMark`, `lib/motion/intro.ts`, globals.css → "Site intro")

The first public page of a visit opens on the owner's logo, built like the opening of an ad
(about 3.4 s, flat, no 3D):

1. A warm glow comes up on the dark screen.
2. The cream swoosh, then the gold one, sweep in from the left (a moving window over still art).
3. The star pops in with a quarter turn and a sparkle.
4. "Farhan Zulkarnain Harahap" tracks in towards its centre, middle letters first.
5. The gold tagline rules extend outwards, the dot pops, and the two roles rise.
6. A soft light sweep crosses the logo and the star glints again.
7. The logo lifts away (slight zoom, fade), a hairline seam draws across the middle, and the
   screen splits open onto the page.

The mark is a vector traced from the supplied artwork (`components/site/BrandMark.tsx`, colours
`--brand-*` in globals.css); the same mark is the header logo and the favicon set
(`design/brand/build-icons.mjs`). On phones the name wraps to two lines and the roles stack.

| Start | head script adds `html.intro-playing` before first paint when JS runs, the site motion choice is not "Reduce motion", the path is public (not `/dashboard`, `/auth`, `/admin`, `/dev`) and the last intro was more than 30 min ago (`localStorage["site-intro"]`, a timestamp) |
| Engine | CSS keyframes only (transform/opacity plus one SVG stroke), so it runs on the compositor from the first paint while the page hydrates |
| Hand-off | the hero (`HeroMotion`) and page (`Entrance`) entrances are built paused and played by `onIntroOpen` when the panels start to open (2.6 s), at once on a skip, or at the latest after 3.8 s |
| Skip | any key, pointer press, wheel or touch: 0.3 s fade, then the overlay is gone |
| Accessibility | `aria-hidden`, nothing focusable; the page underneath is the content and is in the accessibility tree throughout |
| Cost | lab LCP/CLS: `PERFORMANCE_REPORT.md` → "Site intro" |

### Text effects (combinations, once only)

Patterns from React Bits, rebuilt on GSAP (`presets.ts` → `textReveal`, `text-effects.ts`), so the
site keeps one timeline engine. Each section gets a different combination; blur always clears
as the text lands and is removed afterwards.

| Where | Effect | React Bits pattern |
|---|---|---|
| Hero eyebrow, page eyebrows (`pageEntrance`), section captions (`SectionTransition`), section-header and contact eyebrows | decrypts left to right (letters and digits only; monospace, so no shift) | DecryptedText |
| Hero H1, standalone page H1s (desktop) | masked lines rise out of a 6–8 px blur | SplitText + BlurText |
| Hero lead (desktop, tablet) | words rise and come into focus, 22 ms apart | BlurText |
| Hero proof line | project and technology counts count up (width reserved in `ch`) | CountUp |
| About heading, "How I work", next-steps line | words rise with a slight turn out of a 10 px blur | BlurText |
| About and Journey leads | words brighten with the scroll while the paragraph straightens from 1.5° (no per-word blur) | ScrollReveal |
| Projects heading | letters spring up stretched (scaleY 2.3) inside masked lines | ScrollFloat |
| Journey heading | letters flip up (rotateX −80°), rise and sharpen | SplitText chars |
| Contact headline | lines glide in from opposite sides out of a blur | SplitText lines + BlurText |
| Section headers on standalone pages, case-study chapters | masked lines rise out of a blur | SplitText + BlurText |

Mobile tier: decrypt and count-up still play (no layout work); split effects become one block rise.

### Hero (`HeroSection`, `HeroMotion`, `hero-player.ts`, `HeroHotspots`)

- Entrance (one ~1.8 s timeline): the scene fades up from a veil while settling from a slight
  scale; light and dust follow; eyebrow, heading lines (desktop), lead, CTAs, status and the skip
  link arrive in an overlapping cascade; then `[data-alive]` starts the idle loops.
- Scroll (pinned track, `html.hero-scrub` only): scroll progress → frame index (600 desktop /
  360 mobile frames), with an exponential settle on `gsap.ticker` that detaches once the frame is
  drawn. The copy fades and lifts away between 18 % and 38 % of the track; dust drifts upward;
  the bottom dissolves into About at the end.
- Pointer (desktop): three planes at 4 / 7 / 11 px (scene, light, dust); the copy never moves.
- Idle: scene breathing (scale 1.012, 19 s), light drift (17 s, 13 s), dust float (26 s), skip
  arrow nudge.
- Hotspots: tracked desk objects (laptop, printed report, notebook, envelope, lamp, coffee) are
  real links and buttons placed through the same cover transform as the canvas. A hotspot is
  withheld while its object is off frame, occluded, under the header, or behind the readable copy
  (until the copy has faded), and all of them retire after 62 % of the track. On a 1280 × 720
  viewport: notebook and envelope from the start, coffee from ~20 %, laptop and report from ~34 %,
  lamp from ~52 %.
- Mobile: portrait sequence, no pointer planes, same scrub. Reduced / Save-Data / < 2 GB memory:
  poster and copy, no track, no player.

### Navigation (`SiteHeader`, `ScrollProgress`, `MobileMenu`)

- Header gains its background and border after 8 px of scroll (attribute toggled by a
  ScrollTrigger; the visual change is a CSS transition). It stays solid at the very bottom of the
  page.
- Active section indicator slides between links (`layoutId`, layout spring).
- Reading progress: a hairline under the header, scrubbed with the document scroll.
- Mobile menu: links arrive with a 50 ms spring stagger; smooth scrolling pauses while it is open;
  an anchor chosen in the menu scrolls after the dialog has closed.

### About (`AboutSection`, `AboutStack`)

- Heading reveals word by word; the lead paragraph brightens as it is read (scrubbed); facts
  slide in under a drawn rule; the CTAs rise in a stagger and are magnetic.
- Portrait: clip-path curtain once, then a 6 % depth drift with the scroll; an amber frame floats
  behind it (14 s).
- The data-role aside carries the only ambient accent in the section (a slow pulse).
- Stack: the pressed category pill's fill glides between categories (shared layout); chips lift
  on a spring and their icons turn a little; dimmed chips fade, they are never removed.
- Code card: lines type in once it is revealed, then the caret blinks.

### Projects (`ProjectsSection`, `BrowserFrame`, `InteractiveCard`, `DataDemo`)

- Heading by lines; lead and actions fade in after it.
- Lead project: its screenshot's mask opens with the scroll (scrubbed) while the image settles
  with 5 % depth; the story (number, categories, title, summary) and then the chips, CTA and
  links rise in two staggered groups. The pair below uses a curtain reveal and 3 % depth.
- Desktop: the filters and a sticky project index sit in the left column. As each project crosses
  the middle of the viewport the index marker travels to it (layout spring) and a progress hairline
  fills with the reading position. Side-by-side cards resolve to the first in reading order.
- Cards (fine pointers): static hit area, spring-lifted body (5–6 px) with ≤ 1.2–2.5° tilt toward
  the pointer, screenshot zoom 1.05 with an 8 px pointer shift, light following the pointer, edge
  highlight, title underline, CTA and arrow nudge. Leaving springs everything back; touch gets a
  pressed state instead.
- Filters: the pressed fill glides; the list swaps with a short staggered fade-in; the status line
  announces the count.
- Idle: a live dot pings in the address bar of projects with a live URL.
- Data demo (sample data, labelled as such): rises in as one block; sorting and filtering are
  instant.

### Journey (`JourneySection`, `Timeline`, `useJourneyRail`)

- Heading by characters, an amber rule drawn under it, lead brightening with the scroll.
- The rail fills with the scroll ("top 62 %" → "bottom 62 %") and a tip rides its end. Each
  milestone that crosses 62 % of the viewport is `[data-reached]`: its dot fills, its text
  brightens, its date is wiped in; the latest one is `[data-current]` with a breathing halo.
  Scrolling up un-reaches them again. Milestones above the line at load are marked at once.
- Reduced motion: every milestone reached, full rail, no tip.

### Contact (`ContactSection`, `ContactDesk`, `ContactForm`)

- Home: the two headline lines glide in from opposite sides toward each other (a closing
  statement); the lamp tone takes over the ambient light; the desk tilts in; links slide in, are
  magnetic, and their marks turn on hover; the form card rises in.
- /contact: the same block is the page entrance (eyebrow, heading, lead, desk, form).
- Idle: the desk lamp's pool of light breathes (transform only; switching the lamp off fades it),
  steam rises from the mug, the availability dot pings.
- Form: focus draws a line under the field; an invalid submit shakes the invalid fields once
  (≤ 7 px, 420 ms) while focus goes to the field or the error summary; the send icon flies off on
  hover, a spinner shows while sending, the success check draws itself, the error mark nudges.

### Footer (`SiteFooter`, `BackToTop`)

- A hairline draws across the top as the footer enters; one soft light travels along it (14 s);
  the columns fade in with a stagger.
- Links underline from the left; social marks turn on a spring curve; "Back to top" glides on the
  shared smooth scroll and moves focus to the top at once.

### Standalone pages

| Page | Motion |
|---|---|
| /about | page entrance (profile), word-by-word "how I work" heading, habits tilting in, full stack and documents sections with the shared reveals |
| /projects | page header entrance, category pills with a gliding fill, GSAP Flip between filtered layouts, the same interactive cards and screenshot reveals as the home page |
| /projects/[slug] | page entrance (title block and spec sheet), cover screenshot at its own ratio with a frame reveal and 3 % depth, numbered chapters (number slides, title by lines, text rises), a gallery of 1 … n screenshots in varied rows (ratio-justified pairs/trios, wide, offset; rows rise in), workflow steps, features, stack rows, highlights and outcome tiles rising in with a stagger, screenshot hover (zoom hint, slight image scale), a full-screen lightbox (native dialog: fade in, slides fade/scale, ← → keys, swipe, Esc), next-project teaser hover (arrow, screenshot drift). Images come from `imageUrl` + an optional API `images` field + src/content/case-studies.ts. |
| /journey | page entrance on the intro column, the same rail as the home section |
| /contact | see Contact |

## 4. Idle inventory

Everything that moves without input. All loops are CSS keyframes on transform/opacity, declared
only while the site's "Reduce motion" choice is off (the OS setting is not used), paused (not reset) in a hidden tab, and paused
off screen where marked `[data-ambient]`. Offsets marked × amp scale with `--ambient-amp` (desktop
1, tablet 0.6, mobile 0.35).

| Element | Keyframes | Duration | Amplitude |
|---|---|---|---|
| Hero scene | `hero-breathe` | 19 s | scale 1.012, 3 px |
| Hero light planes | `light-drift-a/b` | 17 s, 13 s | 10–12 px, scale ≤ 1.025, opacity |
| Hero dust (atmospheric particles, not content) | `dust-float` | 26 s | 14 × 38 px over 26 s (≈ 1.5 px/s) |
| Hero skip arrow | `nudge-down` | 2.8 s | a few px |
| Hotspot halos | `halo-breathe` | 3.2 s, each spot −1.1 s × index out of phase | scale 1.3, opacity |
| Hotspot steam / paper / plant light / caret | `steam-drift`, `paper-breeze`, `leaf-light`, `caret-blink` | 6 s / 5 s / 7 s / 1.06 s | small, opacity-led |
| Section transition marker | `halo-breathe` | 4.2 s | scale 1.3, opacity |
| About pulse accent | `pulse-breathe` | 4.6–6.2 s, offset | scale 1.6 on a 1–2 px dot |
| About portrait frame | `frame-float` | 14 s, alternate | 6 × 8 px × amp, 0.8° × amp |
| Code card caret | `caret-blink` | 1.1 s | opacity steps |
| Journey current milestone | `halo-breathe` | 3.6 s | scale 1.3, opacity |
| Project live dots | `live-breathe` | 3.6 s, each card −1.3 s × index out of phase | ring scale 0.6 → 1.6, fades out |
| Contact lamp pool | `lamp-breathe` | 9 s, alternate | 4 × 3 px × amp, scale 1.06 (a light pool, not content) |
| Contact steam | `steam-rise` | 6 s, two out of phase | 6 px, opacity |
| Footer light | `beam-travel` | 14 s | travels the width, fades in/out |

Important text never loops; every loop sits on decoration (light, particles, markers, frames).

Repeated details never pulse in step: each one gets its index as `--loop-i`, and the CSS turns that
into a phase offset (`animation-delay: calc(var(--loop-i) * -1.1s)`). A negative delay starts the
loop already part-way through, so nothing waits and nothing jumps.

Loops that start and end at opacity 0 (live-dot and steam pings, the footer beam) restart while
they are invisible. The loop audit (`.qa/motion-overhaul/after/loops.json`) still lists them as
"notSeamless" because their transforms differ at 0 % and 100 %, but nobody can see the restart.
The section-transition markers share one timing, but they are paused off screen and only one is
in view at a time; the contact live dot shares the first project dot's phase, but the two are
never on screen together.

The ambient field (light pools and grain behind every page) is deliberately still. Its orbs used to
drift on their own loops; each was then a screen-sized compositor layer under the transparent
page, and blending them on every frame halved the frame rate while scrolling (16.7 → 33 ms median
frame on the desktop scroll-through, `PERFORMANCE_REPORT.md`). Its only motion is the tone
crossfade when a new section takes over.
