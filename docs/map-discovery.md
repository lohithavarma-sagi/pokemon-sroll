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

If the team needs Google Maps specifically (for example, a judging requirement), the destination logic, cache, filter and UI don't depend on the map library. Only `MapView.tsx` and `DestinationMarkers.tsx` would change.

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
| Map tiles | OpenFreeMap | None |
| Walkways and places | Overpass API (two public servers) | Fair use (~10k requests/day per user) |
| Walking routes (simulation) | FOSSGIS OSRM, foot profile | Fair use |
| Address search (Cozy World) | Nominatim | 1 request/second, search on submit only |

Searches run only around the user's position (never the visible map area), only when the radius changes, the user moves more than 50 m, or taps Refresh. Results are cached for 20 minutes. Each Overpass request times out after 20 s and falls back to the second server.

## Hand-off to other features

All visit state goes through `src/shared/storage/visitStore.ts`. See the [map feature README](../src/features/map/README.md#integration-contract-for-the-visit-reward-and-collection-features) for the functions and events.

## Status

**Done:** everything in the brief's feature list, plus random spawns, safety and step-free rules, and arrival detection. 84 automated tests.

**Extras (not in the brief, safe to ignore or remove):**
- `/simulate`: a walker that follows real walking routes, with a first-person camera and demo rewards. Useful for demos without leaving your desk.
- `/cozy-world.html`: a standalone cozy 3D town built from OpenStreetMap.

**Still to do:**
- Run the manual checklist below on a phone, outdoors.
- Decide as a team whether OpenStreetMap is acceptable instead of Google Maps (see the decisions table).
- Rewards, Reel unlocks and the collection belong to their own features. The simulation has a stand-in reward screen that can be removed once those exist.

## Manual checklist (about 10 minutes)

1. Open `/map`, allow location, and check the map centres on you.
2. Check that markers sit only inside the purple radius circle.
3. Switch 100/250/500 m and check the results change.
4. Tap a marker and check the card shows name, distance, category, description and status.
5. Tap **Walking directions** and check openstreetmap.org opens with a walking route.
6. Tick **Step-free spots only** and check some spots disappear (most visible in hilly areas or parks).
7. **Select destination**, then **Start visit**, and check the "Walking to…" meter appears.
8. Walk there (or use Chrome DevTools → Sensors to fake your location next to it) and check "You made it" appears and the marker turns grey with a check.
9. Fake a location in the middle of a lake and check the empty state offers Refresh and Expand (and never expands on its own).
10. Deny location permission and check the explanation appears.
