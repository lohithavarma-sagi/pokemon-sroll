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
export const ARRIVAL_RADIUS_M = 35

/**
 * Where destinations come from:
 * - 'spawns': random Scrollie spawns anywhere in the radius, snapped to public walkways (default)
 * - 'places': OpenStreetMap public destinations (parks, libraries, squares, …)
 */
export const DESTINATION_SOURCE: 'spawns' | 'places' = 'spawns'

// ---- Free, keyless services (all OpenStreetMap-based). No billing anywhere. ----

/** Vector map style with 3D buildings. OpenFreeMap: free, no key, no usage limits. */
export const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty'

/**
 * OpenStreetMap data queries, tried in order. Free public instances with fair-use limits
 * (~10k queries/day), so results are cached and requests are serialised.
 */
export const OVERPASS_URLS = [
  'https://overpass.osm.ch/api/interpreter',
  'https://overpass.openstreetmap.fr/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass-api.de/api/interpreter',
]

/** Walking routes. FOSSGIS OSRM foot profile (the one openstreetmap.org uses): fair use. */
export const OSRM_FOOT_URL = 'https://routing.openstreetmap.de/routed-foot/route/v1/foot'
