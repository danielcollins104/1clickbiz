# 1 Click Business

**Launch a real business in one sitting.** Preview your plan, brand, and website for free, then pay $49 once for Launch Pass to unlock exports, live funding matches, ads, social, and publishing.

![1 Click Business](public/og-image.png)

## What you get

- **Idea → Launch pipeline** — answer 8 questions once; every tool runs in order with one shared brand
- **AI business advisor (Solomon™)** — knows your plan, pricing, site and leads; rewrites any asset on command
- **Customer sites** — preview free, then Launch Pass includes 30 days of hosting at `/sites/your-name`
- **Built-in lead CRM** — sites collect leads straight into your dashboard
- **Launch Pass** — $49 one-time, full exports, Funding Finder, ads, social, and 30 days of hosting
- **Keep It Live** — optional $19/mo or $15/mo billed annually for ongoing hosting and refreshes

## Stack

Bun · React 19 · Hono · Firebase (Auth + Firestore) · Autumn + Stripe billing · Gemini AI gateway · Vite · Tailwind. Neo-brutalist design system (electric blue / ink / mint — see `design.md`). Web, Expo mobile and Electron desktop packages in `/packages`.

## Run it

1. `bun install`
2. Copy `.env.example` → `.env` and fill in database, AI gateway, auth and billing credentials
3. `bun run db:push` then `bun run dev`
4. Production billing, publishing and deferred email: see `LAUNCH.md`

## Repo layout

- `packages/web` — the app: API (`src/api`), storefront + dashboard UI (`src/web`), viewers for each tool's output
- `packages/mobile`, `packages/desktop` — Expo / Electron clients
- `public/images` — branded SVG art pack (hero, stage tiles, tool posters, funnel art)
- `design.md` — the design system: tokens, type, shape, motion

Built by [Daniel Collins](https://github.com/danielcollins104).
