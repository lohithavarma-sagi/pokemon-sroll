# Map & destination discovery

This feature shows an interactive map with the user's location and nearby destinations within a radius the user picks: 100 m, 250 m (default) or 500 m. Users can select a destination, read its info card, open walking directions and start a visit.

Everything is free and keyless (OpenStreetMap-based). There is nothing to set up.

| Piece | Service | Code |
| --- | --- | --- |
| Map | MapLibre GL + OpenFreeMap "liberty" style (has 3D buildings) | [MapView.tsx](components/MapView.tsx) |
| Random spawns | Overpass: public walkways to snap spawns onto | [spawnProvider.ts](services/spawnProvider.ts) |
| Public places (optional) | Overpass: parks, libraries, squares, … | [placesProvider.ts](services/placesProvider.ts) |
| Walking directions link | openstreetmap.org directions (OSRM foot) | [directions.ts](lib/directions.ts) |

Overpass, OSRM and Nominatim are public fair-use services. Requests are serialised, cached for 20 minutes, and only made when the radius changes, the user moves more than 50 m, or taps Refresh. If an Overpass server is busy, the next public instance is tried, then it backs off.

## Destinations: random spawns (default)

Scrollies spawn at random spots anywhere in the radius, not at well-known landmarks. `DESTINATION_SOURCE` in [config.ts](../../shared/config.ts) switches to `'places'` for real public places instead.

- The world is split into ~100 m cells. About 70% of cells hold one spawn at a pseudo-random point seeded by the cell and the date. Spawns stay put while you walk, are the same for everyone, and move every day.
- Each point is snapped to the nearest public walkway from OpenStreetMap: footpaths, pedestrian streets, residential and local streets. Motorways, private ways (`access=private`), `foot=no` and driveways are never used. Points with no walkway within 40 m are dropped.
- Spots must not be isolated: streets are fine; footpaths, cycleways and alleys need to be lit, named or a sidewalk. After dark (8 pm to 6 am) only lit spots count. Rules live in `isWalkwayAllowed`.
- **Step-free spots only** (a toggle in the panel, remembered per browser) also skips steps, rough surfaces, slopes over 8% and `wheelchair=no`.
- Nothing spawns within 40 m of the user, so arrival always needs a walk. At most 16 spawns show, chosen spread across the whole radius.

## Arrival

`useArrival` watches the real GPS position during a visit. The panel shows a "Walking to…" meter. Arrival needs the user within 35 m plus GPS accuracy (capped at 50 m), and a fix of 75 m accuracy or better. On arrival it calls `markCompleted`, which fires `scrollies:visit-completed`.

## How discovery works

1. `useGeolocation` watches the browser's real position. If permission was not already granted, an explainer appears first. Locations are never faked.
2. `useNearbyDestinations` searches **around the user's position only**, never the map viewport.
3. The provider (spawns or places) returns candidates with real coordinates from OpenStreetMap.
4. `toDestinations` drops closed, private and restricted places (schools, military, government, cemeteries, golf courses and so on). It drops anything beyond the radius again as a second guard, then sorts closest first.

If nothing is found, the user sees **Refresh**, **Expand to the next radius** and some other ideas. The radius never expands automatically.

## Integration contract (for the visit, reward and collection features)

Everything goes through [`src/shared/storage/visitStore.ts`](../../shared/storage/visitStore.ts). It is backed by localStorage today and can be swapped for a backend later without changing callers.

| Function | Use |
| --- | --- |
| `getSelected()` | The destination the user picked (`Destination`, or `null`) |
| `getState().activeVisit` | `{ placeId, startedAt }` once the user taps **Start visit** |
| `markCompleted(dest)` | Call after arrival is verified. The marker turns grey and shows a check. |
| `getVisitStatus(id)` / `listCompleted()` | Visit history |
| `subscribe(fn)` | React to changes (or use the `useVisitStore()` hook) |

Window events:
- `scrollies:visit-started`: `detail` is the `Destination`.
- `scrollies:visit-completed`: `detail` is the `CompletedVisit`.

Arrival is already detected on `/map` (see Arrival above). If another feature needs the same check, use `checkArrival(userCoords, accuracyM, dest.location)` from [`lib/arrival.ts`](lib/arrival.ts).

## Testing

- `npm test` runs unit tests for distance, filtering, the cache, the visit store and the directions URL, plus component and hook tests.
- To test manually, run `npm run dev` and open `/map`. To try other locations, use Chrome DevTools → **More tools → Sensors → Location**. A location in the middle of a lake is a good way to see the empty state.
