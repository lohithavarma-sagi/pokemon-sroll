import { OVERPASS_URLS } from '../../../shared/config'

export interface OverpassElement {
  type: 'node' | 'way' | 'relation'
  id: number
  lat?: number
  lon?: number
  center?: { lat: number; lon: number }
  geometry?: { lat: number; lon: number }[]
  tags?: Record<string, string>
}

/** Statuses the public instances use when they're at capacity: worth retrying elsewhere / later. */
const BUSY = new Set([429, 502, 503, 504])
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

let queue: Promise<unknown> = Promise.resolve()

async function runQuery(query: string, signal?: AbortSignal): Promise<OverpassElement[]> {
  let lastError: Error = new Error('Map data request failed')
  // Two rounds over the free public instances, with back-off between rounds.
  for (let round = 0; round < 2; round++) {
    for (const url of OVERPASS_URLS) {
      try {
        // Never wait forever on a stuck server: give each attempt 20 s, then try the next one.
        const timeout = AbortSignal.timeout(20_000)
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: `data=${encodeURIComponent(query)}`,
          signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
        })
        if (res.ok) {
          const data = (await res.json()) as { elements?: OverpassElement[] }
          return data.elements ?? []
        }
        lastError = new Error(
          BUSY.has(res.status) ? 'The map data service is busy. Try again in a moment.' : `Map data request failed (${res.status})`,
        )
        if (!BUSY.has(res.status)) throw lastError
      } catch (err) {
        if (signal?.aborted) throw err
        lastError = err instanceof Error ? err : new Error(String(err))
      }
    }
    await sleep(2500 * (round + 1))
  }
  throw lastError
}

/**
 * Runs an Overpass QL query against the free public instances. Requests are
 * serialised (one at a time) to stay well inside their fair-use limits.
 */
export function overpass(query: string, signal?: AbortSignal): Promise<OverpassElement[]> {
  const next = queue.then(
    () => runQuery(query, signal),
    () => runQuery(query, signal),
  )
  queue = next.catch(() => undefined)
  return next
}
