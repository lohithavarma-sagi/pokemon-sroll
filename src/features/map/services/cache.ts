import type { LatLng } from '../types'

interface Entry<T> {
  savedAt: number
  value: T
}

/** ~3 decimals ≈ 110 m cells: nearby re-searches hit the same key. */
export function cacheKey(loc: LatLng, radiusM: number): string {
  return `${loc.lat.toFixed(3)},${loc.lng.toFixed(3)}@${radiusM}`
}

/**
 * Memory + (optional) Storage-backed TTL cache. Storage failures (private
 * mode, quota) degrade to memory-only.
 */
export function createTtlCache<T>(opts: {
  ttlMs: number
  storage?: Storage | null
  prefix?: string
  now?: () => number
}) {
  const { ttlMs, storage = null, prefix = 'scrollies:cache:', now = Date.now } = opts
  const memory = new Map<string, Entry<T>>()

  function get(key: string): T | undefined {
    let entry = memory.get(key)
    if (!entry && storage) {
      try {
        const raw = storage.getItem(prefix + key)
        if (raw) entry = JSON.parse(raw) as Entry<T>
      } catch {
        /* ignore */
      }
    }
    if (!entry) return undefined
    if (now() - entry.savedAt > ttlMs) {
      memory.delete(key)
      try {
        storage?.removeItem(prefix + key)
      } catch {
        /* ignore */
      }
      return undefined
    }
    memory.set(key, entry)
    return entry.value
  }

  function set(key: string, value: T): void {
    const entry = { savedAt: now(), value }
    memory.set(key, entry)
    try {
      storage?.setItem(prefix + key, JSON.stringify(entry))
    } catch {
      /* ignore */
    }
  }

  return { get, set }
}
