# Map & destination discovery: plan, decisions and status

Owner of this feature: the map and destination discovery part of Scrollies (see the project overview in the main [README](../README.md)). This page is for the rest of the team: what was built, where it differs from the original brief, and what is left.

## What the feature does

1. Shows an interactive map centred on the user's real location (after they allow it).
2. Finds destinations within a search radius the user picks: 100 m, 250 m (default) or 500 m.
3. Shows each destination as a marker and in a list, with distance and walking time. Visited ones are greyed out with a check, and the selected one is enlarged.
4. Tapping a destination opens a card: name, distance, category, short description, visit status, **Walking directions**, **Select destination**, then **Start visit**.
5. During a visit, it watches the user's GPS. When they arrive, the visit is marked complete and the `scrollies:visit-completed` event fires, which the rewards and Reel-unlock features listen for.

## Decisions that differ from the original brief

| Brief said | We did | Why |
| --- | --- | --- |
| Use the **Google Maps JavaScript API** | **MapLibre GL** with free **OpenFreeMap** tiles (OpenStreetMap data, 3D buildings included) | The project must cost nothing. Google bills per map load and per search beyond a monthly allowance. OpenStreetMap services are free and need no key. |
| Find nearby **public places** (parks, libraries, squares) with Google Places | **Random Scrollie spawns** by default. Public places are still available as a setting. | Spawns at random spots spread players out, instead of sending everyone to the same landmarks. Set `DESTINATION_SOURCE = 'places'` in `src/shared/config.ts` to switch back. |
| Walking directions through Google Maps | Link to **openstreetmap.org** walking directions | Free, no key, works on phones. |

### Google Maps is now an option

The map display in Explore World (`/explore`) and on `/simulate` can use **Google Maps** or free **OpenStreetMap**, with the same pins, pulsing dot, walker, route lines and camera animations on both. Spawns, routes and safety rules stay on OpenStreetMap either way.

- With `VITE_GOOGLE_MAPS_API_KEY` in `.env.local`, Google Maps is used. Without a key, OpenStreetMap is used, so teammates without a key still get a working map.
- Add `?map=osm` or `?map=google` to any page URL to switch. The choice is remembered in that browser.
- `VITE_MAP_PROVIDER=osm` in `.env.local` makes OpenStreetMap the default even with a key.
- For 3D tilt on Google, create a free vector **Map ID** (Google Cloud Console → Map Management → Create Map ID → JavaScript, Vector) and set `VITE_GOOGLE_MAP_ID`. Without one, `DEMO_MAP_ID` is used.
- On Google, "First person" is the map tilted to its maximum (67.5°) at street level, because Google's map can't go fully to eye level.

**Keeping it free:** only map loads use Google's quota (one per page view, two in first person because of the minimap). Google's free monthly allowance for map loads covers a class project; check the current numbers on Google's pricing page. To make overspending impossible, cap it:

1. Google Cloud Console → **APIs & Services** → **Maps JavaScript API** → **Quotas & System Limits**.
2. Edit **Map loads per day** and set it to **300** (about 9,000 a month).
3. Once the cap is hit, the map stops loading for the rest of the day instead of billing. Use `?map=osm` to keep working.

## How spawns are kept safe and fair

- **Stable, then rotating:** the world is split into ~100 m squares. About 70% hold one spawn at a random point that depends on the square and the date. Spawns stay put while you walk, are the same for everyone, and move every day.
- **Public walkways only:** each point is moved to the nearest public walkway from OpenStreetMap. Motorways, private ways, driveways and `foot=no` ways are never used. Points with no walkway within 40 m are dropped.
- **Not isolated:** streets are fine. Footpaths, cycleways and alleys are used only when they are lit, named, or a sidewalk or crossing. Unlit, unnamed paths (for example through woods) are never used.
- **After dark (8 pm to 6 am):** only lit paths, and streets that aren't marked unlit.
- **Step-free option:** a toggle in the panel skips steps, rough surfaces (gravel, dirt, grass), slopes over 8% and anything marked `wheelchair=no`.
- **A real walk every time:** nothing spawns within 40 m of the user. Arrival needs a GPS fix of 75 m accuracy or better, so a vague fix can't complete a visit from far away.

## Free services used

| Purpose | Service | Limits |
| --- | --- | --- |
| Map tiles | OpenFreeMap (or Google Maps with a key) | None (Google: capped daily, see above) |
| Walkways and places | Overpass API (two public servers) | Fair use (~10k requests/day per user) |
| Walking routes (simulation) | FOSSGIS OSRM, foot profile | Fair use |
| Address search (Cozy World) | Nominatim | 1 request/second, search on submit only |

Searches run only around the user's position (never the visible map area), only when the radius changes, the user moves more than 50 m, or taps Refresh. Results are cached for 20 minutes. Each Overpass request times out after 20 s and falls back to the second server.

## Hand-off to other features

All visit state goes through `src/shared/storage/visitStore.ts`. See the [map feature README](../src/features/map/README.md#integration-contract-for-the-visit-reward-and-collection-features) for the functions and events.

## Status

**Done:** everything in the brief's feature list, plus random spawns, safety and step-free rules, and arrival detection. 84 automated tests.

**In this app:** the map lives inside **Explore World** (`/explore`). A verified arrival calls `onArrived`, and Explore World claims one Scrollie and one Reel Pass through the shared game state (see `src/pages/Explore.tsx`).

**Extras (not in the brief, safe to ignore or remove):**
- `/simulate`: a walker that follows real walking routes, with a first-person camera. Not in the main navigation. Its rewards are demo-only and never touch your real Scrollies or Reel Passes, so simulated walks can't be used to farm rewards.
- `/cozy-world.html`: a standalone cozy 3D town built from OpenStreetMap.

**Still to do:**
- Run the manual checklist below on a phone, outdoors.
- Decide as a team whether OpenStreetMap is acceptable instead of Google Maps (see the decisions table).
- Rewards, Reel unlocks and the collection belong to their own features. The simulation has a stand-in reward screen that can be removed once those exist.

## Manual checklist (about 10 minutes)

1. Open **Explore World** (`/explore`), allow location, and check the map centres on you.
2. Check that markers sit only inside the purple radius circle.
3. Switch 100/250/500 m and check the results change.
4. Tap a marker and check the card shows name, distance, category, description and status.
5. Tap **Walking directions** and check openstreetmap.org opens with a walking route.
6. Tick **Step-free spots only** and check some spots disappear (most visible in hilly areas or parks).
7. **Select destination**, then **Start visit**, and check the "Walking to…" meter appears.
8. Walk there (or use Chrome DevTools → Sensors to fake your location next to it) and check "You made it" appears and the marker turns grey with a check.
9. Fake a location in the middle of a lake and check the empty state offers Refresh and Expand (and never expands on its own).
10. Deny location permission and check the explanation appears.
