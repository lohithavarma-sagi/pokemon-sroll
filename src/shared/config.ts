import type { Radius } from '../features/map/types'

export const RADIUS_OPTIONS: { value: Radius; label: string; hint: string }[] = [
  { value: 100, label: '100 m', hint: 'Very close' },
  { value: 250, label: '250 m', hint: 'Default' },
  { value: 500, label: '500 m', hint: 'A bit farther' },
]

export const DEFAULT_RADIUS: Radius = 250

/** Re-search only after the user moves this far from the last search point. */
export const RESEARCH_MOVE_THRESHOLD_M = 50

/** Cached destination results expire after this long. */
export const DESTINATION_CACHE_TTL_MS = 20 * 60 * 1000

/** Base arrival radius; GPS accuracy is added on top (capped). */
// Tight enough that Scrollies spawned 30–50 m away still need a short walk (max with GPS allowance: 27 m).
export const ARRIVAL_RADIUS_M = 15

/**
 * Where destinations come from:
 * - 'spawns': random Scrollie spawns anywhere in the radius, snapped to public walkways (default)
 * - 'places': OpenStreetMap public destinations (parks, libraries, squares, …)
 */
export const DESTINATION_SOURCE: 'spawns' | 'places' = 'spawns'

// ---- Map display: Google Maps (with a key) or free OpenStreetMap ----

/** Google Maps key from .env.local (never committed). Only the map display uses it. */
export const GOOGLE_MAPS_API_KEY: string = import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? ''
/** A vector Map ID enables 3D tilt and heading. DEMO_MAP_ID works for local testing. */
export const GOOGLE_MAP_ID: string = import.meta.env.VITE_GOOGLE_MAP_ID || 'DEMO_MAP_ID'

export type MapProviderName = 'google' | 'osm'
const MAP_PREF_KEY = 'scrollies:map'

/**
 * Which map to draw. Google when a key is configured, otherwise free OpenStreetMap.
 * `?map=osm` or `?map=google` in the URL switches (and is remembered in this browser);
 * `VITE_MAP_PROVIDER=osm` in .env.local makes OpenStreetMap the default even with a key.
 */
export function resolveMapProvider(search = typeof location !== 'undefined' ? location.search : ''): MapProviderName {
  let pref: string | null = null
  try {
    const q = new URLSearchParams(search).get('map')
    if (q === 'osm' || q === 'google') localStorage.setItem(MAP_PREF_KEY, q)
    pref = q ?? localStorage.getItem(MAP_PREF_KEY)
  } catch {
    /* storage unavailable */
  }
  if (!GOOGLE_MAPS_API_KEY || pref === 'osm') return 'osm'
  if (pref === 'google') return 'google'
  return import.meta.env.VITE_MAP_PROVIDER === 'osm' ? 'osm' : 'google'
}

export const MAP_PROVIDER: MapProviderName = resolveMapProvider()

// ---- Free, keyless services (all OpenStreetMap-based). ----

/** Vector map style with 3D buildings. OpenFreeMap: free, no key, no usage limits. */
export const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty'

/**
 * OpenStreetMap data queries, tried in order. Free public instances with fair-use limits
 * (~10k queries/day), so results are cached and requests are serialised.
 */
export const OVERPASS_URLS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']

/** Walking routes. FOSSGIS OSRM foot profile (the one openstreetmap.org uses): fair use. */
export const OSRM_FOOT_URL = 'https://routing.openstreetmap.de/routed-foot/route/v1/foot'
