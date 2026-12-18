# CLAUDE.md - Tattoo Artist Directory

## Project Overview

A web application for discovering traditional tattoo artists and shops globally. Users can search, browse by location, and suggest new artists. Admins manage data and monitor broken Instagram links.

**Live on Vercel** | **Supabase PostgreSQL** | **Sentry error tracking**

## Tech Stack

- **Frontend:** React 18 + TypeScript (strict) + Vite + SWC
- **Styling:** CSS Modules + CSS Custom Properties (design tokens in `src/styles/variables.css`)
- **Routing:** React Router DOM 6
- **Backend:** Vercel Serverless Functions (Node.js) in `/api`
- **Database:** Supabase (PostgreSQL) with Row Level Security
- **Auth:** Supabase Magic Link (passwordless email)
- **Monitoring:** Sentry (errors + session replays) + Vercel Analytics
- **Component docs:** Storybook 8
- **Node version:** 18 (see `.nvmrc`)

## Key Commands

```bash
npm run dev              # Vite dev server (port 5173)
npm run dev:admin        # Vite + Vercel API server (port 3001) together
npm run everything       # Vite + API + Storybook all at once
npm run build            # Production build to /dist
npm run lint             # ESLint
npm run format           # Prettier auto-format
npm run format:check     # Prettier check only
npm run storybook        # Storybook on port 6006
npm run deploy           # Deploy to Vercel production
npm run deploy:preview   # Deploy Vercel preview
npm run check-links      # Run Instagram link checker
```

## Workflow (defaults — don't make me ask)

- **Branch per task.** Start any non-trivial change on its own branch
  (`git checkout -b <area>/<short-desc>`) off `main`. Don't commit straight to
  `main`, and don't wait to be told to make a branch.
- **Commit along the way.** Commit each logical step as you go — small, focused
  commits with clear messages — not one big commit at the end. Erring toward
  more commits is correct.
- **Verify, then wrap up.** When the work is done and verified, open a PR and
  merge with `--rebase` (preserve every commit; never squash), or leave the
  branch for review if asked. Mention the branch/PR when handing back.
- This is the standing default for every task here. Stop making me ask for a
  branch or for incremental commits.

## Project Structure

```
api/                     # Vercel serverless functions (~29 endpoints)
src/
  components/
    pages/               # Route-level page components
      admin/             # Admin dashboard pages + hooks
      ArtistPageV2/      # New artist page design
    auth/                # Login, AuthCallback, RequireAuth
    common/              # Shared UI: TopAppBar, Footer, SearchBar, modals, Toast
    artist/              # Artist card/list components
    shop/                # Shop card/list components
    search/              # Search section
    results/             # Search results display
    illustrations/       # SVG illustration components
  contexts/              # React Context (AuthContext)
  hooks/                 # Custom hooks (usePageTracking, useHomePageData)
  lib/                   # Supabase client singleton
  services/              # API service layer (api.ts, adminApi.ts)
  types/                 # TypeScript interfaces (entities.ts)
  utils/                 # Utilities (slug, analytics, sentry, etc.)
  styles/                # Global CSS + design tokens
migrations/              # SQL migration files (10 total)
scripts/                 # Maintenance scripts (link checker, release)
```

## Code Conventions

### Formatting (Prettier)
- Double quotes, semicolons, trailing commas (ES5)
- 2-space indent, 80 char print width
- Arrow parens: avoid (`x => x` not `(x) => x`)
- LF line endings

### TypeScript
- Strict mode enabled (`noUnusedLocals`, `noUnusedParameters`)
- Path alias: `@/` maps to `./src/`
- Core types in `src/types/entities.ts`

### React Patterns
- Functional components only
- CSS Modules for component styling (`.module.css` sibling files)
- Context API for global state (no Redux)
- Custom hooks for data fetching and form logic
- PascalCase component files, camelCase utility files

### API Pattern
- Serverless functions in `/api` directory
- Public endpoints: `list*.ts`, `search*.ts` (GET with CORS)
- Admin endpoints: `add*.ts`, `update*.ts` (POST)
- Supabase Service Role Key for server-side elevated access
- Error responses: `{ error: string }` with appropriate status codes

## Downstream Clients

`../td-chrome-ext` (the Trad Directory Chrome extension) is a client of this
`/api` — no build step, no shared types, calls endpoints by URL from
`lib/directory.js`. Renaming, removing, or changing the method/shape of any
`api/*.ts` handler is a CROSS-REPO change. See `.omp/rules/api-sync.md`; the
`.githooks/pre-push` gate runs `check-api-sync.js` on every push and blocks
one that breaks the extension (missing handler or rejected method).

## Database

**Main tables:** artists, tattoo_shops, cities, states, countries, artist_location (many-to-many), submissions, profiles, saved_artists, link_check_results

- Migrations in `/migrations` (manually applied SQL)
- RLS policies on user-facing tables
- Slugs for SEO-friendly URLs with ID fallback

## Authentication

- **Public users:** Supabase Magic Link (email-based, passwordless)
- **Admin:** Simple password gate via `VITE_ADMIN_PASSWORD` env var
- Auth state managed in `src/contexts/AuthContext.tsx`
- Protected routes via `src/components/common/ProtectedRoute.tsx`

## Environment Variables

### Frontend (VITE_ prefix, exposed to client)
- `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` - Supabase connection
- `VITE_ADMIN_PASSWORD` - Admin access password
- `VITE_APP_VERSION` - App version string
- `VITE_TURNSTILE_SITE_KEY` - Cloudflare Turnstile captcha

### Backend (server-side only)
- `SUPABASE_URL` / `SUPABASE_SERVICE_KEY` - Supabase service role
- `REDIS_URL` - Redis cache (optional)
- `CRON_SECRET` - Cron job auth
- `SENTRY_AUTH_TOKEN` - Sentry source maps
- `IG_SESSIONID` - burner Instagram `sessionid` cookie for the local link checker (`.env.local` only)
- `IG_PROXY_URL` - rotating residential proxy (`http://user:pass@host:port`) for the server-side IG probe (admin Check Link + cron); Vercel IPs get IG's login wall without it

## Cron Jobs

- **Instagram link checker:** The reliable path is **local** —
  `npm run check-links` (`scripts/checkInstagramLinks.js`), authenticated with a
  burner IG `sessionid` (`IG_SESSIONID` in `.env.local`), run from a residential
  IP in resumable batches. Writes `link_check_results`; admin view at
  `/admin/broken-links`.
- The Vercel cron (`0 2-5 * * *`) hits the same IG endpoint anonymously, which
  IG blocks (every call → 429 → no status change) and penalizes on datacenter
  IPs — it confirms nothing on its own. Kept for Sentry monitoring only.

## Known Tech Debt / Future Improvements

- **Move search server-side:** `searchArtists` and `searchShops` in `src/services/api.ts` fetch ALL rows client-side and filter in JS. Should move to server-side `/api` endpoints with Supabase `ilike` or Postgres full-text search. Will matter at 5,000+ artists.
- **Cache "all artists" fetch:** `fetchTattooShopsWithArtists()` is called by multiple functions per page load. Add in-memory cache with short TTL.
- **`fetchTopCitiesByArtistCount` is inefficient:** Fetches all artists with full joins just to count by city. Should use a Supabase RPC or grouped query.
- **`created_at` retry pattern is dead code:** `fetchRecentShops`, `fetchRecentArtists`, `fetchRecentCities` all retry without `created_at` on error. If the column exists now, the retry paths are unreachable.
- **`unlinkArtistFromShop` doesn't clean up `artist_location`:** Direct Supabase DELETE on `artist_shop` — no corresponding `artist_location` row removal. Needs a server-side endpoint.
- **Supabase 1000-row default limit:** Always paginate or set explicit `.limit()` on any query that could grow. `fetchTattooShopsWithArtists` and `api/mapData.ts` now paginate using a `fetchAll` helper with `.range()` loops; check other unbounded queries as the dataset grows.

## Important Notes

- No unit test suite yet - Storybook is used for component documentation/visual testing
- Redis cache is optional and falls back gracefully
- The project uses Vite's proxy to forward `/api` calls to localhost:3001 during dev
- SVGs can be imported as React components (via vite-plugin-svgr)

## Dev server
- URL: https://trad.localhost (via portless; name set in portless.json)
- Start: `portless` from the project root (runs the "dev" script)
- Before starting a server, run `portless list`. If trad is already running, use it.
- If it isn't running, ask me to start it rather than starting it yourself,
  so the output stays in my terminal.
