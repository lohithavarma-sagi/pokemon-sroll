# Pokémon Scroll

A location-based creature-collecting adventure that trades endless scrolling for real-world exploration. Visit nearby Discovery Points, meet original creatures and earn **Reel Passes**. Each pass unlocks one Instagram Reel through the companion browser extension.

## Features

- **Adventure HQ:** an illustrated adventure world featuring your trainer, a Reel Pass wallet, Recent Discoveries, Creature Dex progress and personal Exploration Goals.
- **Explore World:** a real map of nearby Discovery Points with arrival check-ins.
- **Creature Dex:** your collection of original creatures across five rarities.
- **Trainer Studio:** customise your trainer's look.

There are no levels, streaks, leaderboards or paid rewards. You just explore.

## Getting started

```bash
npm install
npm run dev          # http://localhost:5173
```

With no environment variables set, the app runs in **demo mode** with sample progress stored only in your browser. To use real accounts:

```bash
cp .env.example .env.local   # add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY
```

Then apply `supabase/migrations/` to your Supabase project.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and build for production |
| `npm run typecheck` | TypeScript check only |
| `npm run lint` | ESLint |
| `npm run preview` | Preview the production build |

## Tech stack

React 18, TypeScript (strict), Vite, React Router, Lucide icons, Supabase (Auth, Postgres with Row Level Security).

## Deployment

This is a single-page app, so every route must serve `index.html`:

- **Vercel:** `vercel.json` → `{ "rewrites": [{ "source": "/(.*)", "destination": "/" }] }`
- **Netlify:** `public/_redirects` → `/*  /index.html  200`

## Team integration

See [docs/INTEGRATION.md](docs/INTEGRATION.md) for module ownership, the shared data contract, the design system and the merge procedure.
