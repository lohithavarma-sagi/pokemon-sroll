import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DESTINATION_CACHE_TTL_MS, RESEARCH_MOVE_THRESHOLD_M } from '../../../shared/config'
import { distanceMeters } from '../lib/distance'
import { cacheKey, createTtlCache } from '../services/cache'
import { toDestinations } from '../services/destinationFilter'
import type { PlacesProvider } from '../services/placesProvider'
import type { Destination, LatLng, RawPlace } from '../types'

export type SearchStatus = 'idle' | 'loading' | 'ready' | 'error'

type PlacesCache = ReturnType<typeof createTtlCache<RawPlace[]>>

const sharedCache: PlacesCache = createTtlCache<RawPlace[]>({
  ttlMs: DESTINATION_CACHE_TTL_MS,
  storage: typeof sessionStorage !== 'undefined' ? sessionStorage : null,
})

interface Options {
  provider: PlacesProvider | null
  coords: LatLng | null
  radiusM: number
  cache?: PlacesCache
}

interface LastRun {
  center: LatLng
  radiusM: number
  provider: PlacesProvider
}

/**
 * Searches around the user's real location only (never the map viewport),
 * re-searching when the radius changes or the user moves past the threshold.
 */
export function useNearbyDestinations({ provider, coords, radiusM, cache = sharedCache }: Options) {
  const [status, setStatus] = useState<SearchStatus>('idle')
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<{ raw: RawPlace[]; center: LatLng; radiusM: number } | null>(null)
  const requestId = useRef(0)
  const lastRun = useRef<LastRun | null>(null)

  const run = useCallback(
    async (center: LatLng, force: boolean) => {
      if (!provider) return
      const id = ++requestId.current
      lastRun.current = { center, radiusM, provider }
      const key = `${provider.cacheKey?.() ?? 'default'}|${cacheKey(center, radiusM)}`
      const cached = force ? undefined : cache.get(key)
      if (cached) {
        setResult({ raw: cached, center, radiusM })
        setStatus('ready')
        setError(null)
        return
      }
      setStatus('loading')
      try {
        const raw = await provider.searchNearby(center, radiusM)
        if (id !== requestId.current) return
        cache.set(key, raw)
        setResult({ raw, center, radiusM })
        setStatus('ready')
        setError(null)
      } catch (err) {
        if (id !== requestId.current) return
        setStatus('error')
        setError(err instanceof Error ? err.message : String(err))
      }
    },
    [provider, radiusM, cache],
  )

  // Initial search, radius change, provider change, or meaningful movement.
  useEffect(() => {
    if (!coords || !provider) return
    const prev = lastRun.current
    const needsSearch =
      !prev ||
      prev.radiusM !== radiusM ||
      prev.provider !== provider ||
      distanceMeters(prev.center, coords) > RESEARCH_MOVE_THRESHOLD_M
    if (needsSearch) void run(coords, false)
  }, [coords, radiusM, provider, run])

  const refresh = useCallback(() => {
    if (coords) void run(coords, true)
  }, [coords, run])

  // Filter against the search centre; show distances from the live position.
  const destinations: Destination[] = useMemo(() => {
    if (!result) return []
    const filtered = toDestinations(result.raw, result.center, result.radiusM)
    if (!coords) return filtered
    const seen = new Set<string>()
    return filtered
      .map((d) => ({ ...d, distanceM: distanceMeters(coords, d.location) }))
      .filter((d) => {
        if (d.distanceM > radiusM || seen.has(d.id)) return false
        seen.add(d.id)
        return true
      })
      .sort((a, b) => a.distanceM - b.distanceM)
  }, [result, coords, radiusM])

  return { status, error, destinations, refresh, searchedRadius: result?.radiusM ?? null }
}
