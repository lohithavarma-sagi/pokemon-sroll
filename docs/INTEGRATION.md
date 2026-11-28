# Pokémon Scroll — Integration Guide

How each module plugs into the shared app. Read the section for your part, then the merge procedure.

---

## A. Project structure and ownership

```text
src/
├── App.tsx, main.tsx, index.css      Shared app shell + design system          (Dashboard)
├── layouts/MainLayout.tsx            Navigation, error boundary, page frame    (Dashboard)
├── components/                       Shared UI: GameButton, GamePanel, Modal…  (Dashboard — everyone may use)
├── context/, hooks/                  GameContext / AuthContext, useGame()      (Dashboard)
├── services/                         Data + Supabase adapters                  (Dashboard)
├── types.ts                          Shared data contract                      (everyone — change only by agreement)
├── data/creatures.json               Scrollie catalogue (7 Scrollies)          (Missy)
├── pages/
│   ├── Dashboard.tsx                 /            Adventure HQ                 (Dashboard)
│   ├── Explore.tsx                   /explore     route entry → map module     (Yifan)
│   ├── Collection.tsx                /collection  route entry → Dex module     (Yifan)
│   └── Avatar.tsx                    /avatar      route entry → editor         (Aubrey)
└── features/
    ├── dashboard/                    Adventure HQ panels                       (Dashboard)
    ├── map/                          Map, routes, arrival check-in             (Yifan)
    ├── collection/                   Scrollie Dex, details, encounter reveal   (Yifan)
    └── avatar/                       Trainer Studio + AvatarPreview            (Aubrey)
public/assets/creatures/              Scrollie artwork                          (Missy)
public/assets/avatars/                Trainer layer artwork                     (Aubrey)
supabase/migrations/                  Database schema                           (Dashboard)
```

Each `features/<module>/` folder currently contains a `*Placeholder.tsx`. Delete it once your real page replaces it.

---

## B. Shared design system

Everything lives in `src/index.css` as CSS variables. Use them instead of hard-coded values. The look is natural and restrained: dark slate surfaces, terrain greens, and a few functional accents. Use only 6–8px corners and no glow effects.

| Token | Value | Use |
|---|---|---|
| `--color-slate` / `--surface-1` | `#1B252C` | Panels, navigation |
| `--surface-0` | `#12191E` | Page background |
| `--surface-2` | `#222E36` | Raised rows, inputs, secondary buttons |
| `--surface-hud` | slate @ 84% | Overlays on top of the world (class `.hud`) |
| `--color-forest` | `#142D29` | Deep accents, text on green buttons |
| `--color-terrain` | `#689B68` | Environment, exploration progress |
| `--color-teal` | `#237D83` | Water, collection progress |
| `--color-sand` | `#DCD9C9` | Paths, focus ring |
| `--color-cloud` / `--text-primary` | `#F4F6F2` | Main text |
| `--text-secondary` / `--text-tertiary` | `#A9B4AD` / `#76837C` | Labels, hints |
| `--color-action` | `#44B78B` | Primary action (one per screen) |
| `--color-nav` | `#397FB3` | Selected navigation |
| `--color-gold` | `#DDB451` | Reel Passes only |
| `--color-error` | `#E06A5F` | Errors |
| `--line` / `--line-strong` | cloud @ 9% / 18% | Borders |
| `--rarity-common` … `--rarity-legendary` | `#9AA59F` `#44B78B` `#4B8FC2` `#9B82C9` `#DDB451` | Rarity |

- **Fonts:** `--font-display` is Barlow Condensed, used uppercase for headings, labels and buttons. `--font-body` is Inter. Both are bundled.
- **Scales:** `--space-1…10`, `--radius-xs/sm/md/lg` (4/6/8/10px), `--text-2xs…2xl`, `--duration-fast/base/slow`.
- **Breakpoints:** sm 640px, md 900px (bottom navigation below this), lg 1200px.
- **Ready-made classes:** `.game-panel` (solid panel), `.hud` (overlay panel), `.caps` (small uppercase label), `.num` (numbers), `.btn .btn--primary|gold|secondary|ghost|danger`, `.btn--sm|lg`, `.progress`, `.field*`, `.rarity-text`.
- **Rarity:** put `data-rarity="epic"` on an element. `var(--rarity-color)` then resolves to that rarity's colour.
- **Components:** `GameButton` (`to=` route / `href=` external / `onClick`), `GamePanel`, `PanelHeader`, `Modal`, `ProgressBar`, `EmptyState`, `ErrorState`, `LoadingState`, `CreatureImage` (artwork with a built-in missing-art slot), `TrainerPortrait`, `WorldBackdrop` (terrain environment, `variant="tilted" | "flat"`).
- Older variable names from the first version (`--color-cyan`, `--color-panel` and so on) still work as aliases.
- Reduced motion is handled globally.

---

## C. Yifan — Explore World map and Scrollie Dex

### Files

- Map: `src/features/map/` (for example `MapPage.tsx`, plus any sub-components).
- Dex: `src/features/collection/` (for example `CollectionPage.tsx`, `CreatureDetail.tsx`, `CreatureEncounter.tsx`).
- Each page needs a **default export**.
- Load the Google Maps SDK **inside the map module only**. The key is `import.meta.env.VITE_GOOGLE_MAPS_API_KEY` (or `config.googleMapsApiKey` from `src/config.ts`). The route is already lazy-loaded, so the dashboard never pays for it.

### Shared state

```tsx
import { useGame } from "../../hooks/useGame";
import type { Destination, Creature } from "../../types";

const { game, completeDestination, refreshGame, isDemo } = useGame();
// game.collection, game.reelPasses, game.destinationsVisited, …
```

### Completing a Discovery Point

```tsx
async function checkIn(destination: Destination) {
  const position = await new Promise<GeolocationPosition>((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 15000 }),
  );
  const { latitude, longitude, accuracy } = position.coords;
  try {
    const creature: Creature = await completeDestination(destination.id, latitude, longitude, accuracy);
    showEncounter(creature); // reveal the creature the server actually awarded
  } catch (error) {
    // Too far, already claimed today, poor accuracy, offline…
    showError(error instanceof Error ? error.message : "Check-in failed");
  }
}
```

- The server verifies distance and awards **exactly one creature and one Reel Pass**. Never adjust balances yourself.
- The shared state refreshes automatically, so the dashboard, nav pass count and Recent Discoveries update with no extra work. Double-clicks are de-duplicated.
- **Destination IDs must exist in the `destinations` table** so the server can verify arrival. If you discover places via Google Places, decide with the Dashboard owner how they get registered (seeded via SQL, or a future admin function). Clients cannot insert destinations.
- Units: `Destination.walkingDistanceMeters` is in **metres**; `GameState` distances are in **kilometres**.
- If you record walked distance, call `saveWalkingSession(distanceKm)`. Walking never grants rewards.

### Scrollie Dex helpers (`src/services/collectionService.ts`)

```ts
CREATURES                                   // full catalogue (from creatures.json)
getCreatureById(id) / getCreatureOrFallback(id)
getCollectionCompletion(game.collection)    // { discovered, total, percent } — unique IDs only
getRecentDiscoveries(game.collection, 4)    // [{ creature, owned }] newest first
getOwnedQuantity(collection, id) / getDuplicateCount(collection, id)
getRarityColor(rarity) / RARITY_LABELS
```

Join owned records to metadata with `ownedCreature.creatureId === creature.id`. Dashboard cards link to `/collection?creature=<id>`, so read that query param to open the right entry.

---

## D. Aubrey — Trainer Studio

### Files

- Editor page: `src/features/avatar/AvatarEditor.tsx` (default export).
- Reusable renderer: **replace** `src/features/avatar/AvatarPreview.tsx`. Keep the file name, the default export and these props:

```tsx
export interface AvatarPreviewProps {
  avatar: AvatarConfig;
  size?: number;      // rendered height in px
  className?: string;
}
```

The current file is a placeholder: it draws only an empty 2:3 artwork frame, no character. It's used in the world stage (320px tall on desktop, 230px on mobile), the nav and trainer card portraits (circular crop via `TrainerPortrait`), and the placeholder studio. Keep a roughly **2:3 full-body artboard** with the head in the upper third so the circular portrait crop still frames the face. Render a safe default when an option ID or image layer is missing.

- Layer art goes in `public/assets/avatars/`.
- `src/features/avatar/avatarOptions.ts` only holds neutral `DEFAULT_AVATAR` values. Replace them with your real option IDs. `AvatarConfig` fields are free-form strings, so any naming scheme works.
- Transparent backgrounds work best: the trainer stands directly on the world terrain, with a ground ring under the feet at the bottom edge of the artboard.

### Data and saving

```ts
interface AvatarConfig { skin: string; hair: string; shirt: string; pants: string; accessory: string; }

const { game, saveAvatar } = useGame();
const [draft, setDraft] = useState(game.avatar);   // edit a local copy for live preview
await saveAvatar(draft);                           // persists + updates every page
```

Don't store a separate avatar copy anywhere else. `game.avatar` is the source of truth after saving.

---

## E. Missy — Scrollie artwork

`src/data/creatures.json` holds the **seven original Scrollies**: Fox, Jellyfish and Spiral (common), Christmas Tree and Penguin (uncommon), and Rainbow and Saturn (rare). They were cut from the hand-drawn sheet into transparent PNGs in `public/assets/creatures/`. Names are temporary, and `element` and `description` are left empty for the team to fill in. Epic and Legendary are supported but currently unused, so random draws only pick from Scrollies that exist.

1. Put each image in `public/assets/creatures/`. Use a lowercase, hyphenated file name with no spaces (for example `moss-pup.png`).
2. Format: transparent PNG or SVG, square (about **512 × 512**), subject centred, roughly 10% padding. Slots use `object-fit: contain`, so nothing is stretched or cropped.
3. Add one entry per Scrollie to `src/data/creatures.json`:

```json
[
  {
    "id": "your-scrollie-id",
    "name": "Display Name",
    "rarity": "common",
    "element": "Category",
    "image": "/assets/creatures/your-scrollie-id.png",
    "description": "One or two sentences."
  }
]
```

- `id` must be unique, lowercase, and **never renamed** once players own the Scrollie.
- `rarity` must be one of `common`, `uncommon`, `rare`, `epic`, `legendary`. The slot's bottom edge and rarity label pick up the colour automatically. Draw weights are 50 / 25 / 15 / 7 / 3.
- That's the only change needed: the dashboard inventory, Dex progress, demo mode and reward draw all read from this file. A missing or broken image shows a neutral "no artwork" slot.
4. When using Supabase, keep `supabase/migrations/20261128010000_seed_scrollie_catalogue.sql` in sync with `creatures.json`.

---

## F. Backend (Supabase)

- Copy `.env.example` to `.env.local` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (the legacy `VITE_SUPABASE_ANON_KEY` also works). Never use the service-role key in the browser.
- Apply `supabase/migrations/*.sql` with `supabase db push` or the SQL editor. The migration only creates objects. Review it before running it on a shared project.
- **Tables:** `profiles` (username, reel_passes, destinations_visited), `avatars`, `creatures`, `user_creatures`, `destinations`, `visits`, `walking_goals`, `walking_sessions`, `reward_transactions` (the reward ledger).
- **Auth:** Supabase email/password. A trigger creates the profile, avatar and goals on sign-up. New accounts start with **0 Reel Passes**.
- **Security:** RLS is on for every table. Clients can only read their own rows. They can update their own username, avatar and goals, and insert their own walking sessions. Reel Passes, creatures and visits change **only** through the database functions below, each running as one transaction.

| Function | Purpose |
|---|---|
| `complete_destination(p_destination_id, p_latitude, p_longitude, p_accuracy_m)` | Verifies arrival (within the destination radius, accuracy ≤ 100 m, once per destination per day), awards one weighted-random creature and one pass |
| `get_reel_pass_balance()` | Current balance |
| `consume_reel_pass(p_request_id)` | Atomically spends one pass; retries with the same id never double-spend |
| `walking_totals(p_day_start, p_week_start)` | Daily, weekly and total km |

- **Modes:** with no Supabase env vars, the app runs in **demo mode**. A DEMO badge shows in the nav, data stays in this browser's `localStorage` (`pokemon-scroll:demo:v1`), no network calls are made, and demo rewards aren't real. Set `VITE_DEMO_MODE=true` to force demo mode. Backend failures never fall back to demo data: the UI shows an error with a Retry button.
- Browser geolocation is a check-in signal, not proof that someone walked there.

### Chrome extension contract

Sign the extension into the same Supabase project (same URL and publishable key; share the session via the extension's own sign-in). Then:

```ts
const { data: balance } = await supabase.rpc("get_reel_pass_balance");
// When a Reel is about to play and balance > 0:
const requestId = crypto.randomUUID();                       // one id per Reel
const { data } = await supabase.rpc("consume_reel_pass", { p_request_id: requestId });
const { granted, remaining } = data[0];                      // block playback unless granted
```

The website refreshes its balance whenever the tab regains focus, so passes spent by the extension appear automatically. `src/services/rewardService.ts` exposes the same calls (`getReelPassBalance`, `consumeReelPass`).

---

## G. Merge procedure

Teammate branch names aren't fixed yet. Replace `<teammate-branch>` with the real name.

```bash
# 1. Start from an up-to-date integration branch
git fetch origin
git switch Dashboard
git pull --ff-only origin Dashboard
git switch -c integration            # or keep working on Dashboard

# 2. Inspect before merging
git log --oneline integration..origin/<teammate-branch>
git diff --stat integration...origin/<teammate-branch>

# 3. Merge one branch at a time
git merge --no-ff origin/<teammate-branch>

# 4. Resolve conflicts (git status lists them). Usual hot spots:
#    src/pages/*.tsx, src/types.ts, src/data/creatures.json, package.json, package-lock.json
#    For package-lock.json conflicts: keep both dependency sets in package.json, then
#    run `npm install` to regenerate the lock file, and `git add` it.
git add <resolved files>
git commit

# 5. Verify after every merge
npm install
npm run typecheck && npm run lint && npm run build
npm run dev     # click through /, /explore, /collection, /avatar on desktop and mobile widths

# 6. Push and open a pull request into main
git push -u origin integration
# On GitHub: Compare & pull request → base: main, compare: integration
```

Never force-push shared branches. If a merge goes wrong before you commit, run `git merge --abort`.

---

## H. Wiring a finished module into its route

```tsx
// src/pages/Explore.tsx
import MapPage from "../features/map/MapPage";
export default function Explore() {
  return <MapPage />;
}
```

```tsx
// src/pages/Collection.tsx
import CollectionPage from "../features/collection/CollectionPage";
export default function Collection() {
  return <CollectionPage />;
}
```

```tsx
// src/pages/Avatar.tsx
import AvatarEditor from "../features/avatar/AvatarEditor";
export default function Avatar() {
  return <AvatarEditor />;
}
```

`AvatarPreview` needs no wiring: replacing `src/features/avatar/AvatarPreview.tsx` updates the hero, the nav and the trainer card at once. Pages render inside `MainLayout`, so don't add your own navigation bar or providers.
