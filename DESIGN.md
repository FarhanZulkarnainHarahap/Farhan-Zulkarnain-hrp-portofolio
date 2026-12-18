# DESIGN.md: Midnight Ocean

Source of truth for the public site's visual and motion language. Tokens live in
`src/app/globals.css` (primitives → semantic `--ui-*` / `@theme` → component). The admin dashboard
uses the same primitives through its own scoped stylesheet, `src/app/dashboard/admin.css` (calmer,
denser UI: no motion system, amber only on the main save/publish action of a view).

## 1. Identity

**Who:** Farhan Zulkarnain Harahap, Full Stack Web Developer (primary); Data Entry (secondary, shown
only through real work: the Nexxus Data Entry project and the 2023 Tokio Marine internship).

**Mood:** a cozy, lo-fi, modern corporate office after hours. Wood, glass, plants, warm amber desk
light against blue evening city light. Premium and calm, never neon, never a pirate or sci-fi theme.

**Visual fingerprint (what makes it this site):**
1. One pinned, scroll-scrubbed first-person tilt from a desk to an empty office cafeteria (the only
   cinematic moment; the peak is the wide reveal at the end of the tilt).
2. The desk is the index: laptop → development projects, printed report → data projects, notebook →
   About, envelope → Contact. Real HTML buttons tracked to the render.
3. Editorial asymmetry after the hero: split columns, large project media, a thin blue timeline, and
   amber used only where light or a single call to action lives.
4. No people, hands, silhouettes or avatars in the hero.

## 2. Color

| Role | Token | Value | Notes |
|---|---|---|---|
| Background | `--ui-canvas` | `#0B111B` | page |
| Surface | `--ui-surface` | `#141F2E` | cards, fields, footer |
| Elevated | `--ui-elevated` | `#233447` | tooltips, raised panels |
| Primary text | `--ui-ink` | `#E5EDF5` | headings, key copy |
| Secondary text | `--ui-body` | `#9CAFC1` | body copy |
| Muted text | `--ui-muted` | `#7E92A6` | meta; **never on Elevated** (3.96:1) |
| Border | `--ui-hairline` | `#2C4055` | decorative lines |
| Control outline | `--ui-field` | `#62809B` | inputs, chips that act as controls (≥ 3:1) |
| Interactive blue | `--ui-accent` / hover | `#78A6C8` / `#9BC4E0` | links, focus, nav, primary buttons |
| Lamp amber | `--ui-amber` / hover | `#E4B87D` / `#F0CEA0` | one CTA per view, light effects |
| Success / error | `--ui-success` / `--ui-danger` | `#86B6A0` / `#E58B8B` | form feedback |

Rules: blue means "you can act here"; amber means "light" or "the one thing to do next" (Hire Me,
Explore Projects, Send). No gradients as decoration, no gradient text, no coloured glow halos. Scrims
appear only behind text that sits on imagery.

Contrast is measured, not assumed: `node design/contrast.mjs` (evidence in
`docs/PORTFOLIO_REDESIGN_PROGRESS.md`). Every text pairing above passes WCAG AA 4.5:1; outlines and
the focus ring pass 3:1.

## 3. Type

| Token | Family | Size (360 → 1440 px) | Use |
|---|---|---|---|
| `text-display-xl` | Space Grotesk 500 | 42 → 84 px, lh 1.02, −0.035em | hero headline |
| `text-display-lg` | Space Grotesk 500 | 36 → 60 px | page H1 |
| `text-headline` | Space Grotesk 500 | 28 → 44 px | section H2 |
| `text-title` | Space Grotesk 500 | 19 → 24 px | card titles |
| `text-copy-lg` / `text-copy` | Manrope | 17 → 19 / 16 px, lh 1.65–1.7 | prose |
| `text-small`, `text-meta` | Manrope | 14 / 13 px | UI, meta |
| `text-label` | system mono, uppercase, +0.12em | 12 px | labels, at most one eyebrow per three sections |

Fonts are self-hosted OFL variable subsets (`src/app/fonts/`). Code uses the system mono stack.

## 4. Space, layout, radius, depth

- Gutter `clamp(20px … 48px)`, section rhythm `clamp(80px … 144px)` (`py-section`), compact
  `clamp(56px … 96px)`.
- Containers: page 74rem, wide 84rem, reading 40rem.
- Radius: controls 8px, cards 14px, media 12px, pills for buttons and chips.
- Depth: `--shadow-raised`, `--shadow-overlay`, `--shadow-media` (offset + blur, canvas-tinted).
- Layout grammar: asymmetric editorial splits (5/7, 7/5) on desktop, single column on phones,
  no repeated identical card grids (projects alternate a lead feature, a pair and a list).

## 5. Information architecture

One home page with anchors, in this order: **Hero `#home` → About `#about` → Projects `#projects` →
Journey `#journey` → Contact `#contact` → Footer**. Navbar: Home, About, Projects, Journey, Contact,
and an amber **Hire Me** (→ `#contact`). The deeper standalone pages stay at their URLs (`/about`,
`/projects`, `/projects/[slug]` case studies, `/journey`, `/contact`) and each home section links to
its page. Former URLs keep their 308 redirects.

## 6. Hero (the pinned frame sequence)

- One continuous first-person tilt from a fixed seat: desk (VS Code laptop, printed spreadsheet and
  chart reports, folders, notebook and pen, coffee, lamp, plant, envelope) up to an empty modern
  office cafeteria with glass partitions, a coffee bar, seating, ceiling lights and floor-to-ceiling
  windows over the evening city. Fixed origin and lens; pitch only (−40° → −3°, smootherstep).
- 600 frames desktop (16:9), 360 frames mobile (9:16, separately framed). Scroll scrubs, never
  autoplays; reverse works; skip control is the first focusable element inside the hero.
- Live HTML text only (headline, lead, CTAs) over a left-side scrim (bottom scrim on phones).
- Reduced motion, no JS, or media failure: the poster frame plus all text and controls, unpinned.
- Pipeline, manifest and verification: `design/hero/README.md`.

## 7. Motion

Durations (CSS): fast 150 ms, base 240 ms, hover 320 ms, slow 420 ms, reveal 720 ms, ambient 6 s.
Durations (GSAP, `src/lib/motion/config.ts`): micro 160 ms, hover 320 ms, reveal 700 ms, editorial
950 ms, section 1.1 s, entrance 1.6 s; springs for press, hover, magnetic, tilt and layout. Easing:
standard, enter, exit, editorial, drift (sine in-out for idle loops), and a spring-like CSS curve.
Reduced motion collapses durations and removes loops.

| Section | Primary | Supporting |
|---|---|---|
| Hero | scroll-scrubbed frame sequence | idle steam, lamp glow, cursor blink, paper lift, plant sway, notebook lift |
| About | text mask reveal | skill hover, stagger, code typing |
| Projects | project reveal | image hover, subtle tilt, filter transition |
| Journey | line drawing with scroll position | milestone reveal |
| Contact | desk illustration (lamp, envelope, steam) | field focus, send states |
| Footer | subtle entrance | icon hover, back to top |
| Navbar | active section tracking | underline, mobile menu |

Ownership rules (updated by the creative motion overhaul, December 2026; full system in
`docs/MOTION_SYSTEM.md`, per-section narrative in `docs/SECTION_ANIMATION_MAP.md`): one clock,
`gsap.ticker`, drives Lenis (wheel smoothing only; touch, keyboard and scrollbar stay native; never
created under reduced motion), ScrollTrigger and the hero player. GSAP owns scroll choreography,
timelines and split text; Motion for React (`m` inside `LazyMotion`) owns springs for hover, press and
shared-layout indicators; CSS owns ambient loops. Pinning is selective: the hero track and the
desktop project index. The hero camera is owned by the frame player only; decorations are separate
layers with their own clocks; hover, focus and click never write the camera. Each animation declares
trigger, target, duration/easing, owner, interruption, cleanup and reduced-motion fallback in
`src/lib/motion/registry.ts`. Loops and pointer/scroll-linked motion use transform and opacity only;
nothing loops while off screen or while the tab is hidden.

## 8. Accessibility floor

WCAG AA contrast; visible focus (2px `#9BC4E0`, 3px offset); 44px hit areas; semantic headings
(one H1 per page); every interactive element reachable by keyboard; hover effects only on
`(hover: hover) and (pointer: fine)`; no content baked into canvas; no horizontal overflow at 320px;
200% zoom works.
