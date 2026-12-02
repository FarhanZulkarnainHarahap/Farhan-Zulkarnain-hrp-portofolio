# Midnight Ocean redesign: progress ledger

Single source of progress for `docs/PORTFOLIO_REDESIGN_MASTER_PROMPT.md`. On a context restart: read this
file and `git log checkpoint/pre-midnight-ocean..HEAD` plus `git diff` before resuming. Evidence files live
in `.qa/midnight/` (git-ignored; regenerate with the commands listed).

Statuses: PLANNED, IN_PROGRESS, TESTING, FAILED, BLOCKED, VERIFIED.

## Standing decisions

| # | Decision | Why |
|---|---|---|
| D1 | Work on local branch `redesign/midnight-ocean` (from `redesign/professional` @ `bab6c54`), annotated tag `checkpoint/pre-midnight-ocean` | Isolated, reversible. |
| D2 | No `git push`, no deploy. Local commits only. | Master prompt §3/§12 overrides the older CLAUDE.md "push after each phase" rule. |
| D3 | User's uncommitted `design/blender/portfolio-3d-interactive.blend` is never staged or reverted. | Preserve dirty user work. |
| D4 | Backend (`../api`, Express 5 + Prisma) is not modified. | No functional requirement needs an API change; contracts preserved. |
| D5 | Data layer files listed in CLAUDE.md stay unchanged (`services/api.ts`, `lib/api-*`, `lib/portfolio/**`, `app/api/**`, `proxy.ts`, `.env*`). | Binding project rule. |
| D6 | Admin dashboard UI (incl. its "KINETIC SYSTEMS" labels and `.kinetic-*` classes in `admin.css`) is out of scope and stays pixel-identical (`tests/admin-visual.spec.ts`). Tracked as debt R1. | Not public-facing; CLAUDE.md freezes it. |
| D7 | Paid generation (kie.ai, generate_3d/image/video) is not used. Hero media is rendered locally with Blender 5.2.1 (Cycles/OptiX, GTX 1650) from a scripted scene. | No spend without approval; reproducible pipeline. |
| D8 | No external ffmpeg. Encoding uses Blender's built-in FFmpeg (H.264) and `sharp` (WebP/AVIF, already in node_modules via Next). | A static ffmpeg download was refused by the permission system. |
| D10 | Public site is dark only; ThemeProvider kept at the root solely for the frozen dashboard. | Midnight Ocean palette is nocturnal by definition. |
| D11 | Hero = Canvas WebP sequence (not video). | Measured prototype, Phase 06. |
| D12 | Hero frames are extracted from ONE wide Cycles master by exact rotation homography (fixed origin, pitch-only camera). | Noise-free, ~1/100 of the GPU time of 960 renders; equivalence verified by PSNR against true renders. |
| D13 | Mobile tilt starts at −30° (desktop −40°). | The taller portrait frustum showed the dark area under the desk edge at −40°. |
| D14 | GSAP removed from the home page; reveals/intro are CSS driven by MotionController; GSAP only remains for the /projects Flip (dynamic import). | One small engine, fewer bytes, one scroll authority. |
| D9 | Data Entry is shown only from real records: the "Nexxus Data Entry" project and the 2023 Tokio Marine data-entry internship. No dummy data presented as client work. | No fabrication. |

## Phase matrix

| Phase | Name | Depends on | Status | Evidence |
|---|---|---|---|---|
| 00 | Repository audit & safety | none | VERIFIED | see §Phase 00 |
| 01 | Legacy system cleanup | 00 | PLANNED | |
| 02 | Creative direction & design system | 00 | PLANNED | |
| 03 | Core website architecture | 01, 02 | PLANNED | |
| 04 | Global animation engine | 03 | PLANNED | |
| 05 | Cinematic asset production | 02 | PLANNED | |
| 06 | Hero frame-by-frame engine | 04, 05 | PLANNED | |
| 07 | Interactive hero decorations | 06 | PLANNED | |
| 08 | About | 04 | PLANNED | |
| 09 | Projects | 04 | PLANNED | |
| 10 | Journey | 04 | PLANNED | |
| 11 | Contact | 04 | PLANNED | |
| 12 | Footer & navigation polish | 03 | PLANNED | |
| 13 | Animation integration | 06–12 | PLANNED | |
| 14 | Backend & functional verification | 03, 11 | PLANNED | |
| 15 | Responsive & accessibility | 13 | PLANNED | |
| 16 | Performance | 13 | PLANNED | |
| 17 | Browser testing & visual QA | 15, 16 | PLANNED | |
| 18 | Final audit | all | PLANNED | |

## Removal debt

| # | Item | Plan |
|---|---|---|
| R1 | Admin dashboard "KINETIC SYSTEMS" labels, `.kinetic-*` classes in `src/app/dashboard/admin.css` | Out of scope (D6). Requires an owner decision and a new admin baseline. |

## Phase 00: repository audit & safety

### Repositories
| Repo | Path | Branch | State |
|---|---|---|---|
| Frontend | `web/` | `redesign/professional` → new `redesign/midnight-ocean` | ahead of origin by 2; dirty: `design/blender/portfolio-3d-interactive.blend` (user, untouched) |
| Backend | `api/` | `main` == origin/main @ `647aa2a` | clean |
| (other) | `api2nestjs/` | NestJS rewrite, not deployed by the frontend | untouched |

### Stack
Next 16.2.4 (App Router, React 19.2.4, React Compiler), Tailwind 4, GSAP 3.15 (+@gsap/react), framer-motion (dashboard only),
Playwright 1.62. Backend: Express 5, Prisma 7 (PostgreSQL), Cloudinary, Resend/nodemailer, JWT cookies.

### Routes (frontend)
Public: `/`, `/about`, `/journey`, `/projects`, `/projects/[slug]`, `/contact` (+ OG/Twitter images each), `/robots.txt`, `/sitemap.xml`.
Redirects (next.config.ts, 308): `/about/detail|skills|docs` → `/about#profile|#stack|#documents`.
API routes: `/api/public/[resource]` (GET whitelist proxy), `/api/documents/[slug]/download`, `/api/documents/download`.
Auth: `/auth/login`, `/auth/register`. Admin: `/dashboard/**` (proxy.ts ADMIN guard, `/admin/*` aliases).

### Backend API contract (preserved)
`/api/auth`, `/api/users`, `/api/skills`, `/api/experiences`, `/api/portofolios`, `/api/documents`, `/api/contact`
(GET public; POST/PUT/DELETE behind `verifyToken` + `roleGuard('ADMIN')`; contact POST `name,email,message`).
Prisma models: User, Skill, Experience, Portfolio (case fields), Document, Contact. CORS allowlist from env.

### Live content snapshot (read-only GET, 2026-12-02)
9 projects (8 with case studies), 21 skills, 1 experience (Internship Data Entry, PT. Tokio Marine Indonesia,
2023-02 → 2023-04), 4 documents (CV, two certificates, diploma).

### Tooling
| Tool | Result |
|---|---|
| Scrollcraft | `nateherkai/scroll-craft` @ `75d81f74e836` (0.3.1, 2026-09-30), MIT. Read SKILL.md + references. Not installed as a plugin; checkout in session scratchpad. |
| `doctor.mjs` | node ok, playwright-core ok, **ffmpeg FAIL (not installed)**, Chrome warn (Playwright Chromium used), KIE key absent (not needed). Exit 1. |
| Blender | `D:\Aplication\blender.exe` 5.2.1 LTS, headless from WSL works; Cycles devices: OptiX + CUDA (GTX 1650), CPU (Ryzen 5 4600H). MCP bridge (localhost:9876) not running. |
| Encoders | Blender FFmpeg: H264/AV1/WEBM; image: WEBP/AVIF/PNG. `sharp` (libvips + aom) present. |
| Playwright browsers | chromium-1234, headless shell, firefox-1538, webkit-2336 (needs `LD_LIBRARY_PATH` from CLAUDE.md). |

### Baseline
| Command | Exit | Notes |
|---|---|---|
| `api: npx tsc --noEmit` | 0 | |
| `web: npm run lint` | 0 | |
| `web: npm run build` | 0 | |
| `web: playwright test --grep-invert @live` | 0 | 109 passed (12.3 min), `.qa/midnight/phase00-baseline-tests.log` |

### Preservation checklist
- [ ] All public routes and 308 redirects resolve
- [ ] Server-rendered API data with loading/empty/error/retry states
- [ ] Project case-study routes by slug, OG/Twitter images, canonical, sitemap, robots, Person JSON-LD
- [ ] Contact form: validation, real POST to `/api/contact`, honest success/error
- [ ] CV download via `/api/documents/[slug]/download`
- [ ] Auth login/register, `/dashboard` ADMIN guard, admin CRUD pages pixel-identical
- [ ] Skip link, ⌘K command palette, theme handling, reduced motion
- [ ] No production API calls from the default test suite (fixture API on :3190)

## Phase 01: legacy cleanup
Removed (references grepped first): `src/components/{flythrough,interactive,accents,illustrations,media}/`,
home entrance/scroll hint/old sections, `public/3d/` (18 MB), `design/archive/`, GSAP motion runtime,
theme toggle, old fonts (Newsreader, Geist), specs of the removed systems (entrance, flythrough-browsers,
interactive, accents, fase9), superseded AI design docs (`3D_PLAN`, `MOTION_PLAN`, `COPY`, `PAGE_MAP`,
`REDESIGN_AUDIT`, `QA_REPORT`; still in git history). Kept: `CREDITS.md` (rewritten), technical docs,
`CLAUDE.md` (only its design/3D/page-structure sections rewritten; data, dashboard, workflow rules intact).
Regression run after cleanup: 84/86 passed; both failures were caused by my concurrent edits (OG fonts
deleted under the running server; dev-quality compiling in-progress code), re-verified in the Phase 03+ runs.

## Phase 02: design system
`DESIGN.md` (Midnight Ocean), tokens in `src/app/globals.css`, Space Grotesk + Manrope (OFL, self-hosted),
system mono. `node design/contrast.mjs` → exit 0 (`.qa/midnight/phase02-contrast.txt`); it caught two
failures that were fixed: control outline `#3B546D` (2.1–2.4:1 → `#62809B`, ≥ 3.07:1) and muted text on
Elevated (3.96:1 → rule: never on Elevated).

## Phase 05: cinematic asset production
| Item | Result |
|---|---|
| Scene | `design/blender/office-hero.blend` from `design/hero/blender/build_scene.py` (692 objects, procedural, original) |
| Master | 2042 × 3364, 16-bit PNG, Cycles CUDA 384 spp, ≈ 10 min (GTX 1650). First attempt (768 spp, GPU denoise) crashed: CUDA illegal address |
| Frames | desktop 600 (pitch −40° → −3°), mobile 360 (−30° → −3°), all distinct orientations; no sample outside the master |
| Proof | true Cycles renders vs extracted: f1 41.39 dB, f300 40.89 dB, f599 39.70 dB PSNR, MAE ≈ 1/255 (`.qa/midnight/phase05-psnr.txt`) |
| Review | contact sheets at 1/90/180/270/360/450/540/600 checked: continuous, stable exposure and geometry |
| Fixes from review | city windows (too large), lamp at eye level, mobile under-desk band, envelope + lamp out of frame → scene changed, re-rendered |
| Tracking | 8 anchors, every 5 frames, ray-cast occlusion (self-hit tolerance 8 cm). Desktop visible ranges: report 1–246, notebook 1–226, envelope 1–191, laptop 1–521, caret 1–436, coffee 1–546, plant 221–600, lamp 281–600. Mobile: laptop, caret, envelope only |
| Encodes | WebP: desktop 1440 × 810 q66 = 21.90 MB, mobile 720 × 1280 q64 = 11.06 MB, posters 167 KB (AVIF + WebP); sha256 per file in `design/hero/checksums-v1.json` |

## Phase 06: decision record
Prototype (`.qa/midnight/phase06-proto.txt`): H.264 dense GOP 4.8 MB vs WebP sequence. Video seeks
41–42 ms median but 319 ms spikes in Firefox, colour shift in Chromium (MAD 4.5–7.2 vs 1.6–1.9) and a hang
in Playwright WebKit. Canvas fetch+decode+draw 19–29 ms median, deterministic. → Canvas WebP sequence.
