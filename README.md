# Pokémon Scroll

A location-based Scrollie-collecting adventure that trades endless scrolling for real-world exploration. Walk to a real nearby place, collect the Scrollie waiting there and earn a **Reel Pass**. Each pass unlocks exactly one Instagram Reel through the companion Chrome extension — then Reels lock until you walk again.

## How it plays

**Customise your trainer → pick a Scrollie on the map → follow the walking route → reach the checkpoint → collect that Scrollie → earn a Reel Pass → watch one Reel → walk again.**

- **Adventure HQ** — your 3D trainer in the world, Reel Passes, Scrollie Dex progress, exploration goals and recent Scrollies.
- **Explore World** — a live map of real, public places near you (100 / 250 / 500 m). Each checkpoint shows the Scrollie waiting there. Pick one to see the real walking route, then **Start navigation** (real GPS) or **Demo walk** (demo mode: the trainer walks the route for you).
- **Scrollie Dex** — the discovery journal of every Scrollie you've found.
- **Trainer Studio** — the fitting room: hair, outfits, accessories and colours on the 3D trainer.
- **Reel limit** — out of passes? The site and the extension both tell you: no more scrolls, go walk.

No levels, streaks, leaderboards or paid rewards. Walking goals are personal and never affect rewards.

## Run it

Requires Node.js 20+.

```bash
npm install
npm run dev          # http://localhost:5173
```

With no environment variables the app runs in **demo mode**: progress is stored in your browser and the Demo walk is available. Real GPS works on `localhost` or any **https** address (browsers block location on plain `http://` network addresses).

## Chrome extension (Reel limit)

1. Open `chrome://extensions` (or `edge://extensions`), turn on **Developer mode**.
2. **Load unpacked** → choose the `extension/` folder.
3. Keep the game open at `http://localhost:5173` — the extension reads your Reel Passes from it.
4. Open Instagram: **every new Reel uses one ticket** and the same amount comes off your game account. With no tickets left, **all of Instagram is locked** behind a screen that can’t be closed — its only button takes you back to Pokémon Scroll to walk to a Scrollie. Earning a ticket unlocks it automatically.

## Real accounts (optional)

```bash
cp .env.example .env.local   # VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY
```

Apply `supabase/migrations/` to your Supabase project. For AI-picked checkpoints, deploy `supabase/functions/select-checkpoints` and set the `GEMINI_API_KEY` secret (never put it in the website).

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Type-check and production build |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |
| `npm test` | Unit tests |
| `npm run preview` | Preview the production build |

## Tech stack

React 18, TypeScript, Vite, React Router · MapLibre GL + OpenFreeMap tiles, Overpass and OSRM (OpenStreetMap, free and keyless) · three.js + React Three Fiber (3D trainer) · Supabase (Auth, Postgres with row-level security, Edge Functions) · Gemini 2.5 Flash (checkpoint curation, optional) · Chrome extension (Manifest V3).

## Team

Adventure HQ and integration · Explore World map (Yifan) · Trainer Studio, Scrollie Dex and Reel extension (Aubrey) · Scrollie artwork (Missy).

See [docs/INTEGRATION.md](docs/INTEGRATION.md) for module ownership and the shared data contract.
