# PixelMart — Digital Product Marketplace (Client)

**PixelMart** is a multi-vendor marketplace where independent creators sell digital products — website templates, UI kits, source code, graphics, illustrations, e-books, presentation templates, audio and video. Buyers discover assets through server-side search and a Gemini-powered product finder, check out through Stripe, and download private files instantly; sellers manage storefronts and track sales; admins moderate the catalog, users, coupons and payouts data.

This repository is the **Next.js App Router frontend** and also hosts **Better Auth** (`/api/auth/*`), which issues the short-lived JWTs that the Express API verifies.

| | |
| --- | --- |
| **Live site** | `https://pixelmart.vercel.app` _(update after Vercel deploy)_ |
| **API** | `https://pixelmart-api.onrender.com` _(update after Render deploy)_ |
| **Backend repo** | `server/` — Express 5 + MongoDB REST API (see `server/README.md`) |

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@pixelmart.dev` | `Admin@123` |
| Seller | `seller1@pixelmart.dev` … `seller4@pixelmart.dev` | `Seller@123` |
| Buyer | `buyer1@pixelmart.dev` … `buyer4@pixelmart.dev` | `Buyer@123` |
| Blocked buyer | `blocked@pixelmart.dev` | `Buyer@123` |

The login page has one-tap chips for demo accounts. Run `npm run seed` in `server/` first.

## Features

**Public experience**
- **Home** — bold hero with search, category strip, featured / trending / recently added / best-selling product sections, featured creators, why PixelMart, reviews, how it works, seller CTA and the Pixel AI finder.
- **Explore** — URL-synced search, category, price, rating, file-type filters, sorting, pagination and an empty state. All querying happens server-side.
- **Product details** — gallery, metadata, price/discount, buy box (Buy now / Add to cart), seller card with verified badge, tabs, review list, verified-review form for buyers, related products, wishlist + comparison actions.
- **Become a Seller** — application form and live status tracking (pending / approved / rejected) for signed-in buyers.
- **Creator storefronts** `/creators/:id`, **About**, **Contact**, **Privacy**, **Terms**.
- **Auth** — login / register with inline validation, password checklist (≥ 6 chars, upper + lower), optional Google sign-in (rendered only when `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true`), demo-account quick-fill, redirect-back support.

**Buyer dashboard** (`/dashboard/buyer`)
- Overview stats, recent purchases and library; purchases list + order detail with downloads and reviews; wishlist; product comparison; my reviews; profile settings.

**Seller dashboard** (`/dashboard/seller`)
- Overview with Recharts monthly sales/earnings charts and best sellers; sales table; earnings with 10% platform commission breakdown; my products with edit / archive / delete, rejection reasons and re-approval flow; add/edit product form with image upload and private file upload; product updates (notifies buyers); reviews; public profile; verification badge request.

**Admin dashboard** (`/dashboard/admin`)
- Overview with revenue, order, registration and category charts; users list + user detail with role change, block/unblock and last-admin protection; seller applications; seller verifications; product moderation (approve/reject with reason/archive/delete); orders; payments; review moderation; coupons; categories.

**Cross-cutting**
- Role-aware dashboard shell with responsive sidebar and mobile drawer; client-side guards that never redirect while the session is pending and retry failed session checks instead of logging users out.
- Cart + comparison stores (Zustand) persisted to `localStorage`; comparison tray with link to the compare page.
- Checkout with order summary, server-validated coupons, Stripe redirect, and payment success / failed / cancelled pages; success page verifies the session with the API.
- Pixel AI finder with loading skeletons, Gemini picks, smart-fallback notice and error retry.
- Unique "spec sheet / pixel" design system (paper + ink + electric blue + lime, hard pixel shadows, Space Grotesk / Inter / JetBrains Mono), motion micro-interactions, fully responsive down to 390px, keyboard-friendly dialogs and menus.
- Custom `not-found`, `error`, `global-error`, `loading`, `/unauthorized` and `/account-blocked` pages.

## Pages

| Route | Access |
| --- | --- |
| `/`, `/explore`, `/products/:slug`, `/creators/:id`, `/become-a-seller`, `/about`, `/contact`, `/privacy`, `/terms` | Public |
| `/login`, `/register` | Guests (signed-in users are forwarded to their dashboard) |
| `/checkout` | Public shell (cart visible to guests; paying requires sign-in) |
| `/payment/success`, `/payment/failed`, `/payment/cancelled` | Public (success reads the signed-in order) |
| `/profile` | Any signed-in user |
| `/dashboard/buyer/*` | Buyer |
| `/dashboard/seller/*` | Seller |
| `/dashboard/admin/*` | Admin |
| `/unauthorized`, `/account-blocked`, 404 | Utility |

## Tech stack & npm packages

| Package | Version | Why |
| --- | --- | --- |
| `next` | 16.5.3 | App Router, React Compiler, route handlers for Better Auth |
| `react`, `react-dom` | 19.3.1 | UI runtime |
| `typescript` | ^5 | Strict typing |
| `tailwindcss`, `@tailwindcss/turbopack` | 4.3.3 | Design tokens via `@theme`, utility styling |
| `better-auth` | ^1.7.31 | Email/password + optional Google auth, MongoDB adapter, JWT + JWKS plugin |
| `mongodb` | ^7.10.1 | Driver used by Better Auth's MongoDB adapter |
| `motion` | ^15.0.3 | Page/section micro-animations (`motion/react`) |
| `recharts` | ^3.11.3 | Dashboard charts |
| `zustand` | ^5.1.0 | Cart and comparison stores |
| `zod` | ^4.6.7 | Client-side form validation |
| `lucide-react` | ^1.94.0 | Icons (brand marks are inline SVG) |
| `radix-ui` | ^1.9.1 | Accessible dialog/menu primitives |
| `sonner` | ^2.0.8 | Toast notifications |
| `clsx`, `tailwind-merge`, `class-variance-authority` | – | Class composition + variants |
| `eslint`, `eslint-config-next` | ^10 / 16.5.3 | Linting (`npm run lint`) |
| `babel-plugin-react-compiler` | 1.0.0 | React Compiler (`reactCompiler: true`) |

## Environment variables

Copy `.env.example` → `.env.local`. Never commit real secrets.

| Variable | Scope | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | public | Deployed URL of this app |
| `NEXT_PUBLIC_API_URL` | public | Express API origin (no trailing slash) |
| `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED` | public | `"true"` shows the Google button |
| `BETTER_AUTH_URL` | server | Must equal `NEXT_PUBLIC_APP_URL`; JWT `iss`/`aud` and JWKS base URL |
| `BETTER_AUTH_SECRET` | secret | ≥ 32 random chars (`openssl rand -base64 32`) |
| `MONGODB_URI`, `MONGODB_DB_NAME` | secret | Same database the Express API uses |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | secret | Optional Google OAuth (leave blank to disable) |

`NEXT_PUBLIC_*` values are inlined at build time — set them before `npm run build` / on Vercel.

## Local setup

```bash
# 1. API
cd ../server && npm install && cp .env.example .env   # fill values
npm run seed                                          # demo data (needs the same MONGODB_URI + BETTER_AUTH_SECRET)
npm run dev                                           # http://localhost:5000

# 2. Client
cd ../client && npm install && cp .env.example .env.local
npm run dev                                           # http://localhost:3000
npm run lint && npx tsc --noEmit && npm run build     # checks
```

Useful scripts: `npm run dev`, `npm run build`, `npm run start`, `npm run lint`.

## How authentication works here

- `lib/auth.ts` configures Better Auth with `mongodbAdapter`, email/password (auto sign-in), optional Google, `additionalFields` `role` + `status` (`input: false`, so clients can never set them), the `jwt` plugin (EdDSA, 15-minute tokens, `iss`/`aud` = `BETTER_AUTH_URL`) and `nextCookies()`.
- `/api/auth/[...all]` mounts the handler. JWKS is served at `/api/auth/jwks`; `GET /api/auth/token` returns an API JWT for the current session cookie. A `hooks.before` guard refuses to mint tokens (and refuses sign-in) for blocked accounts.
- `lib/api.ts` wraps every Express call: it attaches `Authorization: Bearer <token>` (cached in memory until shortly before expiry), retries once with a fresh token on `401`, retries idempotent GETs once on network/`502/503/504` errors, and redirects to `/account-blocked` on `ACCOUNT_BLOCKED`.
- `app/dashboard/layout.tsx` is the dashboard guard. It reads the role from the URL segment, shows a loader while the session is pending, retries transient session-check failures (network / rate limit) instead of treating them as signed out, and only redirects definite guests to `/login?redirect=…`, blocked users to `/account-blocked`, and role mismatches to `/unauthorized`.
- Express re-verifies the JWT against JWKS and reloads the user from MongoDB on every request — see `server/src/docs/AUTH.md`.

## How the challenges are covered

1. **Search / filter / sort / pagination** — Explore (and every dashboard list) passes filters to the API and renders `meta` with the shared `Pagination` component; filters live in the URL so pages are shareable and reload-safe.
2. **Design** — custom "spec sheet" aesthetic: paper/ink/electric-blue/lime palette, pixel-square motifs, hard shadows, display + mono type pairing, motion reveals, bespoke logo and inline SVG social marks. No stock template.
3. **Dashboards** — Recharts visualisations fed by MongoDB aggregation endpoints for buyer, seller and admin.
4. **Auth & RBAC** — Better Auth + JWT + Express `verifyToken` / `verifyBuyer` / `verifySeller` / `verifyAdmin` + ownership checks + client guards; reload-safe on every route (logged-in users are never bounced to `/login`).

## Optional features (all implemented)

- **Wishlist** — heart button on cards/details, buyer wishlist page.
- **Product comparison** — add up to four products, floating comparison tray, side-by-side compare table in the buyer dashboard.
- **Coupons** — apply/remove at checkout with inline errors (`PIXEL10`, `WELCOME5`; expired/used/limit cases handled).
- **Seller verification badge** — sellers request verification, admins approve/reject, verified badge shown on storefronts, product pages and cards.
- **Product update notifications** — sellers publish updates on a product; buyers who own it see an "Updated" badge/notification on their purchases and product page.

## Screenshots

Add captures under `docs/screenshots/` (home, explore, product, buyer/seller/admin dashboards) and reference them here, e.g.:

```md
![Home](docs/screenshots/home.png)
![Explore](docs/screenshots/explore.png)
![Admin dashboard](docs/screenshots/admin.png)
```

## Deployment (Vercel)

1. Import the `client/` repo in Vercel (framework preset: Next.js; `vercel.json` included). Root directory: `client/`.
2. Environment variables: `NEXT_PUBLIC_APP_URL` and `BETTER_AUTH_URL` = the Vercel URL, `NEXT_PUBLIC_API_URL` = Render API URL, `BETTER_AUTH_SECRET`, `MONGODB_URI`, `MONGODB_DB_NAME`, optional Google OAuth keys.
3. On Render (API): set `CLIENT_URL` to the Vercel URL and `BETTER_AUTH_URL` to the same Vercel URL, then redeploy.
4. No `middleware.ts` or proxy is used, so every route (including dynamic product/order pages and `/dashboard/*`) hard-reloads correctly on Vercel and the Express API stays a pure JSON service.
