import { act, renderHook } from '@testing-library/react'
import type { LatLng } from '../types'
import { useGlide, useMovement } from './useLiveLocation'

const A: LatLng = { lat: 43.65, lng: -79.38 }
const B: LatLng = { lat: 43.6501, lng: -79.38 } // ~11 m north
const FAR: LatLng = { lat: 43.66, lng: -79.38 } // ~1.1 km away

describe('useGlide', () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'setTimeout'] }))
  afterEach(() => vi.useRealTimers())

  it('places the marker at the first fix, then glides smoothly to the next one', () => {
    const seen: LatLng[] = []
    const { rerender } = renderHook(({ p }: { p: LatLng }) => useGlide(p, (q) => seen.push(q)), { initialProps: { p: A } })
    expect(seen.at(-1)).toEqual(A)

    rerender({ p: B })
    act(() => vi.advanceTimersByTime(400)) // part-way through the glide
    const mid = seen.at(-1)!
    expect(mid.lat).toBeGreaterThan(A.lat)
    expect(mid.lat).toBeLessThan(B.lat)

    act(() => vi.advanceTimersByTime(2000))
    expect(seen.at(-1)).toEqual(B)
    expect(seen.length).toBeGreaterThan(5) // many in-between frames, not a jump
  })

  it('snaps instead of gliding across big jumps', () => {
    const seen: LatLng[] = []
    const { rerender } = renderHook(({ p }: { p: LatLng }) => useGlide(p, (q) => seen.push(q)), { initialProps: { p: A } })
    rerender({ p: FAR })
    expect(seen.at(-1)).toEqual(FAR)
  })
})

describe('useMovement', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('ignores GPS jitter while standing still', () => {
    const { result, rerender } = renderHook(({ p }: { p: LatLng }) => useMovement(p, null), { initialProps: { p: A } })
    rerender({ p: { lat: A.lat + 0.000005, lng: A.lng } }) // ~0.5 m
    expect(result.current).toEqual({ heading: null, moving: false })
  })

  it('reports walking with the direction of travel, then stops after a pause', () => {
    const { result, rerender } = renderHook(({ p }: { p: LatLng }) => useMovement(p, null), { initialProps: { p: A } })
    rerender({ p: B })
    expect(result.current.moving).toBe(true)
    expect(result.current.heading).toBeCloseTo(0, 0) // north
    act(() => vi.advanceTimersByTime(5000))
    expect(result.current.moving).toBe(false)
    expect(result.current.heading).toBeCloseTo(0, 0) // keeps facing the last direction
  })

  it('prefers the device heading when it has one', () => {
    const { result, rerender } = renderHook(({ p, h }: { p: LatLng; h: number | null }) => useMovement(p, h), {
      initialProps: { p: A, h: null as number | null },
    })
    rerender({ p: B, h: 90 })
    expect(result.current.heading).toBe(90)
  })
})
