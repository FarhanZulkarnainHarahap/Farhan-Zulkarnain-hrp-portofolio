# Farhan Zulkarnain Harahap — Portfolio

Next.js portfolio for Farhan Zulkarnain Harahap. Visual and motion rules live in [DESIGN.md](DESIGN.md); tokens in `src/app/globals.css`. Redesign progress: [docs/PORTFOLIO_REDESIGN_PROGRESS.md](docs/PORTFOLIO_REDESIGN_PROGRESS.md). The admin dashboard keeps its own scoped styles in `src/app/dashboard/admin.css`.

## Run

```sh
npm ci
npm run dev
npm run lint
npm run build
npm run start
```

Copy `.env.example` to `.env` and configure the API origin and server-only JWT signing secret. The signing secret must match the backend. Never prefix it with `NEXT_PUBLIC_`.

## Architecture

- Public routes: `/`, `/about` (`/about/detail`, `/about/skills`, `/about/docs` redirect 308 to `/about#profile|#stack|#documents`), `/journey`, `/projects`, `/projects/[slug]`, `/contact`.
- Base UI in `src/components/ui/`; site frame (header, mobile menu, ⌘K palette, footer) in `src/components/site/`; page sections in `src/components/{home,about,journey,projects,case-study,contact}/`; dashboard in `src/components/admin/`.
- Public pages render API data on the server (`src/lib/server/content.ts`) with a browser retry fallback (`src/components/site/ServerCollection.tsx`).
- API origin: `src/lib/api-config.ts`. The browser API client uses same-origin `/api/public/[resource]` for the four public collections. The server forwards only whitelisted GET requests to the configured primary backend, without credentials.
- Authenticated calls and mutations go directly to the primary API, with credentials. The backend must allow the frontend origin and issue cookies for the frontend domain. Production domain cookies cannot authenticate an unrelated localhost domain; use a local backend configured for localhost for real local login.
- Every data request has a timeout. Public collections expose loading, empty, error, and retry states. Project detail failures use the route error boundary.
- `src/proxy.ts` verifies JWTs and enforces ADMIN for both `/admin/*` aliases and `/dashboard/admin/*` routes. Admin layouts also verify the profile with the backend.
- Project details render only stored fields. Journey uses existing profile milestones when no dated experiences are published; it does not invent dates.
- Cloudinary image previews use responsive `srcset` widths and automatic formats through a Next Image loader. Invalid or failed images show a local fallback.
- Design: "Midnight Ocean" (dark only), see [DESIGN.md](DESIGN.md). The home page is one page with anchors: Hero `#home`, About, Projects, Journey, Contact, Footer.
- Hero: a scroll-scrubbed Canvas image sequence (600 desktop / 360 mobile WebP frames in `public/hero/v1/`) rendered in Blender from `design/blender/office-hero.blend`; pipeline in [design/hero/README.md](design/hero/README.md). Reduced motion, Save-Data, low memory or a media failure fall back to the poster with all text and controls.
- Motion: one scroll authority (`src/lib/motion/scheduler.ts`), CSS-driven reveals via `MotionController`, every animation declared in `src/lib/motion/registry.ts`; dev harness at `/dev/motion` (development only).

## Supported admin operations

| Resource | API methods | UI |
| --- | --- | --- |
| Projects | GET, POST, PUT, DELETE | List, upload, edit, delete |
| Skills | GET, POST, DELETE | List, add, delete |
| Experiences | GET, POST, PUT, DELETE | List, add, edit, delete |
| Documents | GET, POST, DELETE | List, upload, delete |

Skill editing and in-place document updates are not exposed by the current Express backend. The UI does not pretend to support them. Subject is serialized into the contact message because the API accepts `name`, `email`, and `message`.

## Browser QA

```sh
npx playwright install --with-deps chromium
npm run build
npm run test:fast
```

Playwright starts the production app on localhost:3101 (and `next dev` on 3102 for console/overlay checks) against a local fixture API (`tests/fixture-api.mjs`) with an isolated test signing key. The regression tests intercept all mutations; test credentials never reach the production API. A separate live test only reads public collections, a project detail, and a CV download. Screenshot artifacts and the HTML report are in `.qa/` and are ignored by Git. The live integration test requires access to the configured backend.
