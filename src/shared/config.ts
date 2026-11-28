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

export const GOOGLE_MAPS_API_KEY: string = import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? ''
export const GOOGLE_MAP_ID: string = import.meta.env.VITE_GOOGLE_MAP_ID || 'DEMO_MAP_ID'
