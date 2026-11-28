# Pokémon Scroll

A location-based creature-collecting adventure that trades endless scrolling for real-world exploration. Walk to a Scrollie and the Chrome extension lets you scroll **exactly one** Instagram Reel. Then Reels lock until the next walk.

## Features

- **Adventure HQ:** your trainer standing in the world, with Reel Passes, Scrollie Dex progress, exploration goals and a Scrollie inventory.
- **Explore World:** a real map of nearby Discovery Points with arrival check-ins.
- **Scrollie Dex:** your collection of Scrollies across five rarities.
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

## Chrome extension

The extension is the Reel lock. Load it unpacked from the `extension` folder:

1. Open `chrome://extensions`.
2. Turn on Developer mode.
3. Choose **Load unpacked** and select this repo's `extension` directory.
4. Open the game and start tracking, so your Reel passes sync into the extension.
5. Walk to a Scrollie. That spot adds one Reel pass, once.
6. Open Instagram Reels. The next scroll spends that pass. Another scroll stays locked until you walk to a new Scrollie.

Demo passes live in this browser under `pokemon-scroll:demo:v2`. The extension reads that save from the local game tab and spends one pass per Reel. A failed or repeated request does not spend a second pass.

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
