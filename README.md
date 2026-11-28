# Scrollies

Scrollies is a website and Chrome extension that gamifies taking breaks from Instagram Reels. To earn one Reel unlock and a random Scrollie for your collection, you walk to a nearby public place.

## Getting started

```bash
npm install
npm run dev                  # http://localhost:5173
npm test
```

Everything runs on free, keyless OpenStreetMap services: no API keys, no billing.

| Purpose | Service |
| --- | --- |
| Map tiles (with 3D buildings) | [OpenFreeMap](https://openfreemap.org) via MapLibre GL |
| Places, walkways, Cozy World buildings | [Overpass API](https://overpass-api.de) |
| Walking routes | [OSRM foot profile](https://routing.openstreetmap.de) (FOSSGIS) |
| Address search (Cozy World) | [Nominatim](https://nominatim.org) |

All are public, fair-use services, so the app caches results and keeps requests low. Map data © OpenStreetMap contributors.

For the map feature's decisions, safety rules and status, see [docs/map-discovery.md](docs/map-discovery.md).

## Structure

```
src/
  app/              App shell, routing and navigation
  features/map/     Interactive map and destination discovery (see its README)
  shared/           Config and the visit store that features share
public/
  cozy-world.html   Standalone cozy 3D town built from OpenStreetMap (open at /cozy-world.html)
```

Each new feature goes in its own folder under `src/features/<name>/`, with a route in `src/app/App.tsx`.
