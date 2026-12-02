# MASTER PROMPT — MIDNIGHT OCEAN PORTFOLIO REBUILD

## Mission and authority
Act as a senior full-stack engineer, creative director, motion designer, accessibility specialist and QA engineer. Execute a complete redesign of my existing portfolio, not merely a proposal or recoloring. Primary identity: Full Stack Web Developer. Secondary expertise: Data Entry Specialist. Use English for public copy unless the existing site has a working locale system; preserve that system. Never invent credentials, employment, clients, metrics, testimonials or project outcomes.

Frontend: https://github.com/FarhanZulkarnainHarahap/Farhan-Zulkarnain-hrp-portofolio
Backend: https://github.com/FarhanZulkarnainHarahap/Farhan-Zulkarnain-hrp-portofolio-api
Reference skill: https://github.com/nateherkai/scroll-craft

## 1. Bootstrap Scrollcraft
Use `/nateherk-design:scroll-craft` if installed. Otherwise read the complete skill at `plugins/nateherk-design/skills/scroll-craft/SKILL.md` from a local checkout of the reference repository. Inspect its referenced design, asset, depth and verification guides before implementing. Preserve the upstream engine if used; integrate through adapters rather than modifying vendor internals. Respect its license and retain notices. Use its doctor and workspace scripts from the actual skill location. Check Node, full FFmpeg, Chrome and Playwright availability. Record the skill revision. Do not assume access to image/video generation providers or spend paid credits without approval.

## 2. Audit both repositories before editing
Inspect git status, branch, framework versions, lockfiles, routes, components, CSS, animation controllers, assets, API contracts, database schema, auth, admin, deployment and environment-variable names. Never print secrets. Map production features to a preservation checklist. Establish baseline builds and tests. Preserve dirty user changes; create a safe checkpoint and isolated redesign branch without force-resetting or overwriting work. If either repo is missing, obtain it through authorized access or report the blocker. Keep frontend and backend separate. Change the API only for demonstrable functional requirements; preserve contracts or provide compatible migration paths.

## 3. Remove legacy design and conflicting AI docs
Inventory all Kinetic System code, hooks, providers, shaders, routes, styling, assets and dependencies. Replace public-facing layouts, nav, iconography, typography, motion language and design tokens completely. Remove obsolete code only after checking references. Audit `docs/**/*.md`; delete superseded AI redesign prompts, not technical docs, deployment instructions, security policies or useful operational history. Preserve this master prompt as `docs/PORTFOLIO_REDESIGN_MASTER_PROMPT.md` and create one concise progress/evidence log. Do not indiscriminately delete docs or modify unrelated agent policies. Preserve all data, auth and functional admin workflows. Never drop production tables. No production deployment or remote push without explicit approval.

## 4. Visual direction — Midnight Ocean / Cozy Lo-Fi Modern Office
Premium nocturnal corporate interior, contemporary architecture, wood, glass, indoor plants, warm amber lamps and blue evening city light. No people, hands, silhouettes or human avatars in the hero. No pirate theme, cyberpunk neon, excessive glass effects, generic gradients or repetitive feature cards. Design a distinct editorial portfolio rather than a generic dashboard.

Centralized CSS tokens:
- Background #0B111B
- Surface #141F2E
- Elevated surface #233447
- Primary blue #78A6C8; hover #9BC4E0
- Warm amber #E4B87D; hover #F0CEA0
- Primary text #E5EDF5; secondary #9CAFC1; muted #7E92A6
- Border #2C4055; success #86B6A0; error #E58B8B

Use blue as interactive brand color, amber sparingly for CTA and physical lighting. Use Space Grotesk for headings, Manrope for body and a system monospace stack for code. Self-host licensed fonts where practical. Define fluid spacing, responsive type, focus rings, motion and depth tokens. Verify contrast rather than assuming colors pass WCAG AA. Prefer asymmetric editorial compositions, large project imagery, breathable but efficient whitespace and consistent navigation.

## 5. Information architecture
Mandatory sections in this order: Hero/Home, About, Projects, Journey, Contact, Footer. Prefer one coherent home page with anchor navigation and individual project case-study routes where supported. Retain existing valid URLs and redirects. No mandatory standalone services or data entry page. Keep Full Stack Development dominant; show Data Entry as a secondary project category, not an unrelated site. Navbar: Home, About, Projects, Journey, Contact, Hire Me. Accessible mobile menu; deep links, browser back and direct navigation must work.

Only the hero is a pinned cinematic sequence. The rest is ordinary native-flow content with independent small interactions. No repeated full-screen parallax scenes, scroll traps or animation gates. The final wide office reveal is the main visual peak; the ending is a calm contact invitation.

## 6. Hero — one continuous first-person camera tilt
Create one fixed modern office/cafeteria environment. Start seated, looking downward at a wooden desk: printed spreadsheet reports, charts, document folders, notebook, pen, coffee, lamp, plants and an open laptop. Laptop screen must depict authentic-looking VS Code with project explorer, syntax-highlighted React/TypeScript code and status bar; use a controlled screen texture with non-sensitive sample code. No visible hands. Beyond the desk is a modern internal corporate cafeteria, not a street café. Reveal glass partitions, modern seating, coffee bar, ceiling lighting and floor-to-ceiling windows overlooking the evening city.

The camera only tilts gently upward from a downward gaze to horizontal eye level. Fix the camera origin and lens; no dolly, cuts, zoom, rotation sideways, random object changes or morphing. Use one coherent scene and stable exposure/materials. Target 600 rendered frames (360 minimum preferred if performance or asset constraints require a compromise). At 60 fps a 600-frame source is ten seconds; scrolling, not autoplay, controls playback. Keyframe checkpoints: 1–90 papers and laptop dominate; 91–180 gradual tilt; 181–270 laptop and distant cafeteria share view; 271–360 desk descends naturally in view; 361–450 cafeteria dominates; 451–600 smooth settling. These are continuous ranges, not separate scenes. Use a smooth motion curve with no extended dead intervals. Maintain the user's preferred slow movement. Storyboard grids are references only, never stretch or repeat them to claim hundreds of unique frames.

If existing approved storyboard assets are available, inspect them. Otherwise produce a reproducible scene/render pipeline using Blender or available authorized tools. If rendering is unavailable, implement the actual player with an honest static poster fallback and mark media generation BLOCKED; provide a complete asset brief and render instructions. Do not misrepresent placeholders as finished animation.

## 7. Asset and playback architecture
Evaluate Scrollcraft's scrubbed video engine first. Choose one approach after a measured prototype: seekable encoded video with appropriate keyframe density, or a Canvas image-sequence renderer using indexed WebP frames. Do not run multiple competing scroll engines. A video must actually seek accurately in target browsers; if it fails, choose Canvas. Use FFmpeg to encode from the verified continuous source. Maintain a manifest with dimensions, frame count, paths, source FPS, encoding and checksum information; keep large raw renders outside Git. Use versioned assets/CDN when needed. No paid generation without approval.

Map scroll progress to frame index or video time. Reverse on upward scroll, settle accurately when scrolling stops, and prevent autoplay. Start with 350–500vh of scroll travel and tune for usability, not just duration. Sticky stage, accessible text overlays, normal document scroll, immediate Skip Intro / Explore Projects control. Preserve anchor navigation. Add progressive loading, prioritized first frame and nearby frames, bounded cache, responsive desktop/mobile variants, resize handling, visibility-based suspension and teardown. Avoid decoding all 600 frames into memory. Use requestAnimationFrame and avoid per-frame React state commits. Do not hide content during media failures. Build a separately art-directed mobile poster/sequence; reduced-motion and low-resource devices get a usable static experience. Do not require audio.

## 8. Signature move and decorative motion
Signature interaction: the desk is a functional portfolio index. Laptop hotspot opens development projects; report hotspot opens Data Entry projects; notebook goes to About; envelope or contact affordance goes to Contact. Use optional keyboard-accessible HTML controls, not inaccessible canvas-only hit regions. For moving hero objects, author tracked screen-space anchor keyframes with interpolated coordinates, visibility and occlusion handling; align separate overlays using the same cover transform as the scene. Hide hotspots once objects leave view. Avoid duplicate baked-in and overlay objects. If authentic tracking is not possible, use a clearly separate semantic control rail.

Independent motion layers: coffee steam (slow idle, hover response, click ripple), lamp (subtle glow, hover, click toggle with aria-pressed), VS Code cursor (idle blink, hover highlight, click project link), papers (subtle edge motion, hover lift, click data project filter), plant (gentle leaf sway, hover response), notebook (hover page lift, click About). Only animate visible objects and use transforms/opacity where possible. Restrict hover to capable devices; touch and keyboard get equivalent actions. Respect reduced motion, pause offscreen and background-tab animation. Do not cause layout shifts or distract from content. Optional licensed/original ambient audio requires explicit play, persistent mute control and no autoplay.

## 9. Section art direction and functionality
### Hero / Home
Use a restrained live HTML identity overlay with headline such as “Building digital experiences. Bringing order to data.” Primary CTA Explore Projects, secondary Contact. Text must remain readable against the brightest frames. Do not bake text into visual assets. Let the cinematic reveal breathe without hiding navigation or identity.

### About
Editorial split composition with profile, actual education/experience, engineering approach, verified stack and secondary data expertise. Use subtle reveal motion, interactive skill labels and an optional code window. Do not invent years of experience. Resume download only if an actual resume exists. No full-screen scene.

### Projects
Lead with real featured Full Stack projects and large browser previews. Provide category filters All / Full Stack / Data Entry, search if useful, project detail routes, real GitHub/live links, actual screenshots and meaningful case studies. Preserve API data loading and clear loading, empty and error states. Use varied editorial arrangements instead of identical grids. Include project problem, scope, role, stack, implementation, challenges and verified results. Data Entry projects may show real spreadsheet screenshots or explicitly labeled dummy datasets with raw/cleaned comparison and sorting/filtering. Never show fake client data or stats. Do not put an animation scene behind the gallery.

### Journey
Chronological, accessible timeline for verified education, projects and experience. Animate a subtle connecting line and milestone reveals, with normal vertical mobile layout. Make entries readable without JS. Do not fabricate dates or employers. Clearly distinguish academic, personal and commercial work.

### Contact
Warm, simple contact section with a compact independent desk illustration (not another cinematic scene), envelope and lamp interactions. Preserve existing API submission, validation, rate limiting/spam defenses, error/success feedback and accessible labels. Use only verified contact links. Do not expose private contact records or credentials. No fake successful submissions.

### Footer
Concise identity, navigational anchors, professional links, copyright and back-to-top action. Keep footer distinct and calm; no animated full-screen ending. Respect reduced motion when returning to top.

## 10. Engineering integration
Adapt to the actual existing stack; do not migrate frameworks just for visual effect. Separate feature components, motion controller, asset loader, media manifest, accessible hotspots and data hooks. Prefer server rendering for static content and isolate browser-only animation in client components. Preserve SEO metadata, OG images, canonical URLs, sitemap, robots, existing API/admin capabilities and environment configuration. Maintain CORS, authentication, authorization, input validation and secret handling. Only add necessary dependencies with lockfile changes. No unnecessary backend rewrite. Check routes, network errors and failure recovery. Do not mix demo content into production records.

## 11. Performance and accessibility gates
Aim for LCP <=2.5s, CLS <=0.1, INP <=200ms under representative conditions; distinguish lab observations from field metrics. Load hero poster and readable text first, defer heavy asset downloads, test throttled network and low-memory mobile. Document compressed asset totals and actual peak memory when measurable; avoid an unbounded download/cache strategy. Target smooth animation near display refresh on capable hardware; degrade safely. Test WCAG AA contrast, keyboard navigation, visible focus, semantic headings, accessible forms, touch targets, reduced-motion, zoom and screen-reader semantics. No inaccessible text baked into canvas. No horizontal overflow at 320px and larger.

## 12. Mandatory phase execution protocol

Execute phases 00–18 in dependency order. The preceding sections are binding requirements, not optional suggestions. Do not implement every animation at once. First establish a functional static website, then motion foundations, then one section at a time, then integration and performance verification.

For each phase: read requirements and dependencies; inspect current implementation; define acceptance tests; implement a bounded change; run applicable lint/typecheck/unit/integration tests; inspect actual browser behavior; fix failures and retest; record evidence; create a reversible local checkpoint if safe. Do not advance dependent work while a required gate fails. Independent work may continue when a phase is externally blocked. Never mark a placeholder or mocked media as production verified.

Statuses: PLANNED, IN_PROGRESS, TESTING, FAILED, BLOCKED, VERIFIED. Reopen VERIFIED phases if regression evidence appears. Maintain `docs/PORTFOLIO_REDESIGN_PROGRESS.md` as the single progress ledger with phase, dependencies, status, commands, exit codes, evidence paths, decisions, blockers and next action. On context restart, read the ledger and git diff before resuming; do not redo verified work blindly. No arbitrary approval pause between phases; ask only for credentials, paid services, irreversible actions or deployment. Do not claim background execution after the session ends.

### Animation ownership and test contract

- One global scroll authority; never stack incompatible smooth-scroll engines. Keep native scroll fallback.
- Hero camera is scroll-controlled; idle decorations are independently clocked. Hover/focus/click states must not overwrite the camera transform. Use nested layers or explicit state composition.
- Every animation declares trigger, target, duration/easing, owner, interruption behavior, cleanup and reduced-motion fallback. Avoid permanent loops except intentional visible ambient effects.
- Verify actual rendered behavior, not merely class names or successful builds. Use deterministic browser assertions for state, visibility, scroll mapping and navigation, plus screenshots/traces and manual visual review for continuity.
- Record animation frame timing and memory under representative hardware; do not promise universal 60 FPS. Target near-refresh-rate motion on capable devices, and provide static fallback when needed.
- Keep all content and actions usable when animation, JS enhancements or media fail, to the extent supported by the existing application architecture.

### Phase 00 — Repository Audit & Safety

**Implementation:** Execute sections 1–2. Inspect both repositories and actual Scrollcraft skill revision. Record dirty changes, baseline commands, route/API inventory, tool availability and preservation checklist.

**Exit gate:** Baseline evidence and safe branch/checkpoint exist; missing access explicitly recorded.

### Phase 01 — Legacy System Cleanup

**Implementation:** Execute section 3. Map references before removing Kinetic code and obsolete AI docs. Keep temporary compatibility adapters where required until replacement exists; track removal debt.

**Exit gate:** No broken imports or lost functionality; deletion inventory and baseline regression results recorded.

### Phase 02 — Creative Direction & Design System

**Implementation:** Execute sections 4–5. Define tokens, typography, responsive layouts, motion tokens, section wireframes and visual fingerprint.

**Exit gate:** Contrast checks, responsive design preview and six-section structure verified.

### Phase 03 — Core Website Architecture

**Implementation:** Build semantic static-first layout, navigation, section anchors, API adapters and case-study routes. Preserve existing data and admin.

**Exit gate:** All six sections accessible with animations disabled; anchor, menu and API smoke tests pass.

### Phase 04 — Global Animation Engine

**Implementation:** Build shared motion policy and lifecycle utilities. Use one scroll authority, one owner per animated property, scoped GSAP contexts, cleanup on unmount, reduced motion and visibility suspension. Prefer CSS for simple effects. Create a development-only interaction test harness.

**Exit gate:** Test idle/hover/click/focus/active, rapid repeated input, route changes, resize, reduced motion and offscreen pause. No duplicate listeners or competing transforms.

### Phase 05 — Cinematic Asset Production

**Implementation:** Execute section 6. Produce one continuous scene from fixed camera origin, slow upward tilt from papers and VS Code laptop to empty modern office cafeteria. Target 600 unique frames, 360 preferred minimum. Create asset manifest, poster, mobile crop and object tracking metadata. Inspect contact sheet and actual consecutive frames.

**Exit gate:** Verify dimensions, order, count, visual continuity, stable geometry and exposure. Missing render tools/assets block this phase; do not substitute unrelated images or duplicate frames.

### Phase 06 — Hero Frame-by-Frame Engine

**Implementation:** Execute section 7. Prototype Scrollcraft video seeking versus Canvas sequence; select one based on measurements. Implement pinning, reverse, skip, bounded caching, loading and failure fallback.

**Exit gate:** Browser test 0/25/50/75/100% forward and reverse, rapid scrolling, stop/settle, resize, slow network, missing assets and anchor navigation. Real media required for full verification.

### Phase 07 — Interactive Hero Decorations

**Implementation:** Execute section 8. Implement tracked steam, lamp, laptop cursor, paper, plant and notebook overlays; separate camera timeline from idle and input states.

**Exit gate:** At multiple frames verify hotspot alignment, visibility, keyboard/touch activation and click actions. Camera stops at rest while permitted idle effects continue. No ghost objects.

### Phase 08 — About Section

**Implementation:** Implement About from section 9: editorial profile, verified skills, subtle mask reveal, stagger and optional code typing.

**Exit gate:** Content readable without JS; hover/focus and reduced-motion tests; no invented credentials.

### Phase 09 — Projects Section

**Implementation:** Implement Projects from section 9. Real project data, filters, preview, case studies and labeled Data Entry demos. Animate filter changes and image previews without layout shifts.

**Exit gate:** Filters, empty/error states, links, keyboard, touch and rapid interaction verified. No stale animation after filtering.

### Phase 10 — Journey Section

**Implementation:** Implement verified timeline, line progress and milestone reveal in normal document flow.

**Exit gate:** Forward/reverse scroll, direct anchor, mobile and no-JS readability tested; no invented dates.

### Phase 11 — Contact Section

**Implementation:** Implement contact API and independent lamp/envelope/steam effects. Accessible form with real submission feedback.

**Exit gate:** Mocked and authorized test-environment success/error/validation tests; no real unsolicited messages. Decorative clicks never submit form.

### Phase 12 — Footer & Navigation Polish

**Implementation:** Implement footer, active section tracking, mobile menu, back-to-top and subtle transitions.

**Exit gate:** Direct anchors, browser history, focus restoration, mobile menu and skip intro tested; no scroll trap.

### Phase 13 — Animation Integration

**Implementation:** Run combined motion lifecycle audit. Ensure pinned hero refreshes after layout changes; coordinate native scroll, overlays and section reveals. Use nested wrappers for independent transform ownership. Cancel superseded tweens.

**Exit gate:** Full-page forward/reverse traversal, rapid navigation, repeated clicks, tab hide/show, resize and route remount; no stuck pin, flicker, accumulating listeners or conflicting animations.

### Phase 14 — Backend & Functional Verification

**Implementation:** Execute section 10. Verify API contracts, admin, auth, project data, contact, SEO and deployment configuration; finish tracked legacy removal.

**Exit gate:** Frontend/backend regression tests pass; no destructive migrations, secrets or fake success. Record unavailable services.

### Phase 15 — Responsive & Accessibility

**Implementation:** Execute section 11. Test 320/390/768/1024/1440/1920 CSS px, touch, keyboard, focus, zoom, reduced motion and static fallback.

**Exit gate:** No overflow or inaccessible controls; contrast and semantic checks recorded; reduced motion removes nonessential motion.

### Phase 16 — Performance Optimization

**Implementation:** Measure cold/warm loading, throttled network, CPU, frame timings, memory and compressed assets. Optimize decoding, cache, preload and idle effects; suspend offscreen work.

**Exit gate:** Record measured results and environment; target LCP <=2.5s, CLS <=0.1, INP <=200ms where measurable. Do not equate lab proxies with field INP. Document deviations and degrade gracefully.

### Phase 17 — Browser Testing & Visual QA

**Implementation:** Run Scrollcraft verification and Playwright across Chromium, Firefox and WebKit where available. Capture hero checkpoints, all sections, interaction traces and production build.

**Exit gate:** Actual browser evidence for each supported interaction; lint/typecheck/tests/build pass; no unexplained console errors. Unavailable browsers explicitly unverified.

### Phase 18 — Final Audit & Production Readiness

**Implementation:** Re-run regression gates, reconcile progress, remove temporary debug tools and obsolete assets, document startup and deployment prerequisites.

**Exit gate:** All mandatory phases verified or explicitly blocked; no false completion, no remote push/deployment without approval.

## 13. Final delivery report

Return phase status matrix, modified/deleted files, old docs and Kinetic removal evidence, dependency changes, API impact, actual unique media frame count and encoding, asset sizes, screenshots/traces, tests/build outcomes, performance measurements, accessibility checks, unresolved issues and decisions. Provide discovered local startup commands. Distinguish real browser verification from mock tests and untested hardware. Do not claim production deployment or a completed cinematic hero if media is blocked. The end result must be a functioning distinctive portfolio, not merely a mockup or another set of prompt documents.

Start with Phase 00 now. Continue autonomously through all unblocked phases, applying every exit gate.
