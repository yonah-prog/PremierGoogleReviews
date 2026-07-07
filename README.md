# Premier Google Reviews Dashboard

Internal dashboard for tracking Google Business Profile reviews across all
**Prime Infusions** and **Premier Hematology** locations. Most locations are
joint practices with two separate Google listings (one per company); the
dashboard shows combined stats per location plus a per-company breakdown,
12-month review growth, rating distributions, and recent reviews.

Built with Next.js (App Router), React, Tailwind CSS 4, and Recharts.

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — it redirects to `/dashboard`.

Other scripts: `npm run build`, `npm run start`, `npm run lint`.

## Data: mock today, real API later

All data currently comes from [`lib/mock-data.ts`](lib/mock-data.ts). The mock
data mirrors the Google Business Profile API shape and already contains the
**real GBP location IDs** for every listing, so the mapping is ready the moment
API access is approved. Review counts, ratings, and review text are realistic
placeholders.

[`lib/google-business.ts`](lib/google-business.ts) is the abstraction layer.
When Google API access lands:

1. Set `USE_REAL_API = true` in `lib/google-business.ts`.
2. Add credentials to `.env.local` (see the file header for the variable
   names). These are server-side secrets — never prefix them with
   `NEXT_PUBLIC_`.
3. Replace the `TODO` blocks in each function with the real API calls, and
   create `lib/location-config.ts` to pair each company's GBP listing to a
   shared location ID.

The module imports `server-only`, so any attempt to use it from client code
fails at build time — data must flow through server components or route
handlers (see `app/dashboard/page.tsx`).

## Deploy

Standard Next.js deployment (Vercel works out of the box). Before deploying
with real review data, decide whether the dashboard should sit behind a login.
