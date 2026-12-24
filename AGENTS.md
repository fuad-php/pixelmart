<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

---

# PixelMart client — project notes

Working notes for AI agents in `client/`. The two blocks above are managed by the Next.js CLI — leave them in place. `README.md` has the full page map, package table and Vercel deployment steps.

## What this is

- Next.js 16 App Router frontend (React 19, TypeScript, Tailwind v4, React Compiler) for **PixelMart**, a multi-vendor marketplace for digital products.
- It also **hosts Better Auth** (`/api/auth/*`), which owns the `user`, `session`, `account`, `jwks`, `verification` collections and issues the short-lived EdDSA JWTs (15 min) that the sibling `server/` Express API verifies via `/api/auth/jwks`.
- Path alias `@/*` → repo root. No test runner; checks are `npm run lint`, `npx tsc --noEmit`, `npm run build`.

## Commands

```bash
npm run dev     # http://localhost:3000 (needs server on :5000 and MongoDB seeded)
npm run lint    # eslint
npx tsc --noEmit && npm run build
```

Run `npm run seed` in `../server` first for demo data. Demo accounts: `admin@pixelmart.dev / Admin@123`, `seller1..4@pixelmart.dev / Seller@123`, `buyer1..4@pixelmart.dev / Buyer@123`.

## Env (`.env.example` → `.env.local`)

- Public (inlined at build time — set before `npm run build` / on Vercel): `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_API_URL` (no trailing slash), `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED` (`"true"` to show Google button).
- Server only: `BETTER_AUTH_URL` (must equal `NEXT_PUBLIC_APP_URL`; JWT `iss`/`aud` + JWKS base), `BETTER_AUTH_SECRET` (≥ 32 chars), `MONGODB_URI`, `MONGODB_DB_NAME` (same DB as the API), optional `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`.
- Never commit real secrets; `.env*` is gitignored except `.env.example`.

## Layout

```
app/
  layout.tsx, globals.css       root shell + design tokens (@theme)
  (public)/                     home, explore, products/[slug], creators/[id], become-a-seller, about, contact, privacy, terms, checkout, payment/*, unauthorized, account-blocked
  (auth)/login, register        guest pages (signed-in users forwarded to dashboard)
  dashboard/layout.tsx          client-side role guard (see auth below)
  dashboard/buyer|seller|admin/ role workspaces
  api/auth/[...all]/route.ts    Better Auth handler (runtime nodejs, force-dynamic)
  profile/, not-found, error, global-error, loading
components/
  layout/ (navbar, footer, dashboard-shell, user-menu) · ui/ primitives · shared/ · home/ · products/ · seller/ · charts/ · dashboard/ · brand/
lib/
  auth.ts            Better Auth server config (Mongo adapter, jwt plugin, hooks)
  auth-client.ts     browser client (jwtClient + inferAdditionalFields)
  api.ts             fetch wrapper: token cache, envelope parsing, ApiError, retries
  types.ts, format.ts, constants.ts, utils.ts, upload.ts
  cart-store.ts, compare-store.ts   Zustand + localStorage
```

## Conventions

- **API calls:** always go through `api` / `api.upload` in `lib/api.ts` — never raw `fetch` to the Express API. It attaches `Authorization: Bearer <JWT>`, parses the `{ success, data, meta?, message? }` envelope, and throws typed `ApiError` (`status`, `code`, `errors`). `api.get/post/patch/put/delete/upload` expose it.
- **Design system:** Tailwind v4 tokens in `app/globals.css` (`@theme`) — paper/ink/electric-blue/lime palette, hard pixel shadows, Space Grotesk / Inter / JetBrains Mono, pixel-square motifs. Use existing `components/ui/*`, `components/shared/*` and `cn` from `lib/utils.ts`; don't introduce stock component libraries or new fonts. Responsive down to 390px.
- **Client components** need `"use client"`; `lib/api.ts`, stores and most interactive components are client-only.
- Product/seller/admin list pages should pass filters to the API (server-side search/filter/sort/pagination) and render `meta` through the shared `Pagination`; keep filters in the URL so pages are shareable and reload-safe.
- Money from the API is integer cents — format with helpers in `lib/format.ts` / `components/shared/price.tsx`.
- Icons from `lucide-react`; brand/social marks are inline SVG.

## Auth & guards — invariants

- **Never add `middleware.ts` or a proxy.** Route protection is client-side so every dynamic route hard-reloads correctly on Vercel and the Express API stays a pure JSON service.
- `app/dashboard/layout.tsx` is the guard: it never redirects while the session is pending, retries transient session-check failures (up to 2) instead of treating them as signed out, sends definite guests to `/login?redirect=…`, blocked users to `/account-blocked`, and role mismatches to `/unauthorized`. Keep these guarantees when editing it.
- `lib/auth.ts`: `role` and `status` are `additionalFields` with `input: false` — clients must never be able to set them. `nextCookies()` must stay the **last** plugin. MongoDB adapter is created **without** a `client` option on purpose (no multi-document transactions — works on standalone MongoDB as well as Atlas). Better Auth rate limits are tuned on purpose (300/min global, 20/min sign-in/sign-up); don't lower them back to defaults.
- Blocked accounts are refused at sign-in, session creation and `/token` minting in `lib/auth.ts` hooks, and the API re-checks on every request. `lib/api.ts` redirects to `/account-blocked` on code `ACCOUNT_BLOCKED` with a full `window.location.assign` (wipes cached state/token).
- `lib/api.ts` retries **GET only** once on network/`502/503/504` and refreshes the JWT once on `401`; never retry writes (a checkout must not be created twice). Keep this behavior.
- Cart/compare are Zustand stores persisted to `localStorage` and hydrated client-side (`Providers`) to avoid SSR mismatch. Digital products: quantity is always 1.
- After checkout, the client goes through Stripe and lands on `/payment/success` (which calls `POST /api/payments/verify`) or `/payment/failed` / `/payment/cancelled`. Never mark an order paid from the client on its own — only verification/webhook does that.

## Gotchas

- **Next.js 16 differs from older training data.** Consult the bundled docs under `node_modules/next/dist/docs/` before using unfamiliar APIs; the blocks at the top of this file are rewritten by `next dev`.
- React Compiler is enabled (`reactCompiler: true`); follow the rules of React (no conditional hooks etc.).
- Tailwind CSS is wired through Turbopack via `@tailwindcss/turbopack` in `next.config.ts`; don't swap it for a PostCSS config.
- `BETTER_AUTH_URL` in the client must match `CLIENT_URL`/`BETTER_AUTH_URL` on the server, otherwise JWT `iss`/`aud` verification fails.
- `NEXT_PUBLIC_*` changes require a rebuild/restart.

