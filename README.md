# Scrollies

Scrollies is a website and Chrome extension that gamifies taking breaks from Instagram Reels. To earn one Reel unlock and a random Scrollie for your collection, you walk to a nearby public place.

## Getting started

```bash
npm install
cp .env.example .env.local   # then add your Google Maps key and Map ID
npm run dev                  # http://localhost:5173
npm test
```

## Structure

```
src/
  app/              App shell, routing and navigation
  features/map/     Interactive map and destination discovery (see its README)
  shared/           Config and the visit store that features share
```

Each new feature goes in its own folder under `src/features/<name>/`, with a route in `src/app/App.tsx`.
