# Map & destination discovery

This feature shows a real, interactive Google Map with the user's location and nearby public destinations (parks, libraries, community spaces, trails, squares) within a radius the user picks: 100 m, 250 m (default) or 500 m. Users can select a destination, read its info card, open walking directions and start a visit.

## Setup (one time)

1. In [Google Cloud Console](https://console.cloud.google.com/), create a project and enable billing. There is a monthly free credit.
2. Enable **Maps JavaScript API** and **Places API (New)**.
3. Go to **Credentials → Create API key**, then restrict it:
   - **Application restriction**: HTTP referrers, `http://localhost:5173/*` plus our deployed domain.
   - **API restriction**: Maps JavaScript API and Places API (New).
4. Go to **Map Management → Create Map ID** (JavaScript, Vector). Advanced Markers need a Map ID.
5. Copy `.env.example` to `.env.local` and fill in `VITE_GOOGLE_MAPS_API_KEY` and `VITE_GOOGLE_MAP_ID`. `.env.local` is gitignored, so never commit the key.
6. Set a budget alert under **Billing → Budgets & alerts**.

Without a key, `/map` shows a "Map not configured" message instead of crashing.

## How discovery works

1. `useGeolocation` watches the browser's real position. If permission was not already granted, an explainer appears first. Locations are never faked.
2. `useNearbyDestinations` searches **around the user's position only**, never the map viewport. It runs on the first fix, when the radius changes, when the user moves more than 50 m, or when the user taps Refresh.
3. `createGooglePlacesProvider` calls `Place.searchNearby` with a hard `locationRestriction` circle, `rankPreference: DISTANCE`, and only the fields we use.
4. `toDestinations` drops closed places and restricted or private types (schools, military, government, cemeteries, golf courses and so on). It drops anything beyond the radius again as a second guard, then sorts closest first. Coordinates always come from the provider.
5. Results are cached for 20 minutes, in memory and in `sessionStorage`, keyed by roughly 110 m location cells and the radius.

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

To verify arrival, use `isWithinArrivalRadius(userCoords, dest.location, accuracyM)` from [`lib/arrival.ts`](lib/arrival.ts). The radius is 35 m plus GPS accuracy, with the accuracy part capped at 50 m.

## Testing

- `npm test` runs unit tests for distance, filtering, the cache, the visit store and the directions URL, plus component and hook tests.
- To test manually, run `npm run dev` with a key and open `/map`. To try other locations, use Chrome DevTools → **More tools → Sensors → Location**. A location in the middle of a lake is a good way to see the empty state.
