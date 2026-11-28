import { act, renderHook, waitFor } from '@testing-library/react'
import { createTtlCache } from '../services/cache'
import type { PlacesProvider } from '../services/placesProvider'
import type { LatLng, RawPlace } from '../types'
import { useNearbyDestinations } from './useNearbyDestinations'

const USER: LatLng = { lat: 43.65, lng: -79.38 }
const PARK: RawPlace = {
  id: 'park1',
  name: 'Little Park',
  location: { lat: 43.6505, lng: -79.38 },
  primaryType: 'park',
  types: ['park'],
  businessStatus: 'OPERATIONAL',
}

function setup(results: RawPlace[] = [PARK]) {
  const searchNearby = vi.fn<PlacesProvider['searchNearby']>().mockResolvedValue(results)
  const provider: PlacesProvider = { searchNearby }
  const cache = createTtlCache<RawPlace[]>({ ttlMs: 60_000 })
  const hook = renderHook(
    ({ coords, radiusM }: { coords: LatLng; radiusM: number }) =>
      useNearbyDestinations({ provider, coords, radiusM, cache }),
    { initialProps: { coords: USER, radiusM: 250 } },
  )
  return { ...hook, searchNearby }
}

describe('useNearbyDestinations', () => {
  it('searches around the user with the selected radius', async () => {
    const { result, searchNearby } = setup()
    await waitFor(() => expect(result.current.status).toBe('ready'))
    expect(searchNearby).toHaveBeenCalledWith(USER, 250)
    expect(result.current.destinations.map((d) => d.id)).toEqual(['park1'])
  })

  it('does not re-search for small GPS jitter', async () => {
    const { result, rerender, searchNearby } = setup()
    await waitFor(() => expect(result.current.status).toBe('ready'))
    rerender({ coords: { lat: 43.6501, lng: -79.38 }, radiusM: 250 }) // ~11 m
    expect(searchNearby).toHaveBeenCalledTimes(1)
  })

  it('re-searches after meaningful movement and on radius change', async () => {
    const { result, rerender, searchNearby } = setup()
    await waitFor(() => expect(result.current.status).toBe('ready'))
    rerender({ coords: { lat: 43.6510, lng: -79.38 }, radiusM: 250 }) // ~111 m
    await waitFor(() => expect(searchNearby).toHaveBeenCalledTimes(2))
    rerender({ coords: { lat: 43.6510, lng: -79.38 }, radiusM: 500 })
    await waitFor(() => expect(searchNearby).toHaveBeenCalledTimes(3))
    expect(searchNearby).toHaveBeenLastCalledWith({ lat: 43.651, lng: -79.38 }, 500)
  })

  it('serves repeated searches from cache, but refresh bypasses it', async () => {
    const { result, rerender, searchNearby } = setup()
    await waitFor(() => expect(result.current.status).toBe('ready'))
    rerender({ coords: USER, radiusM: 500 })
    await waitFor(() => expect(searchNearby).toHaveBeenCalledTimes(2))
    rerender({ coords: USER, radiusM: 250 }) // cached
    await waitFor(() => expect(result.current.status).toBe('ready'))
    expect(searchNearby).toHaveBeenCalledTimes(2)
    act(() => result.current.refresh())
    await waitFor(() => expect(searchNearby).toHaveBeenCalledTimes(3))
  })

  it('reports an empty result as ready with no destinations', async () => {
    const { result } = setup([])
    await waitFor(() => expect(result.current.status).toBe('ready'))
    expect(result.current.destinations).toEqual([])
  })

  it('surfaces provider errors', async () => {
    const { result, searchNearby } = setup()
    searchNearby.mockRejectedValueOnce(new Error('boom'))
    act(() => result.current.refresh())
    await waitFor(() => expect(result.current.status).toBe('error'))
    expect(result.current.error).toBe('boom')
  })
})
