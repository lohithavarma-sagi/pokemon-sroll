import { act, renderHook } from '@testing-library/react'
import { __resetVisitStore, getState, startVisit, VISIT_COMPLETED_EVENT } from '../../../shared/storage/visitStore'
import { checkArrival, MAX_ARRIVAL_ACCURACY_M } from '../lib/arrival'
import type { Destination, LatLng } from '../types'
import { useArrival } from './useArrival'
import { useVisitStore } from './useVisitStore'

const DEST: Destination = {
  id: 'spawn:1',
  name: 'Scrollie spawn · Queen St W',
  location: { lat: 43.65, lng: -79.38 },
  category: 'spawn',
  types: ['scrollie_spawn'],
  description: '',
  distanceM: 200,
}
const FAR: LatLng = { lat: 43.6518, lng: -79.38 } // ~200 m away
const NEAR: LatLng = { lat: 43.6001 + 0.05, lng: -79.38 } // ~11 m away (arrival radius is 15 m + GPS allowance)

describe('checkArrival', () => {
  it('confirms arrival inside the radius', () => {
    expect(checkArrival(NEAR, 5, DEST.location)).toMatchObject({ arrived: true, weakSignal: false })
    expect(checkArrival(FAR, 5, DEST.location).arrived).toBe(false)
  })
  it('never confirms with a vague GPS fix', () => {
    const r = checkArrival(DEST.location, MAX_ARRIVAL_ACCURACY_M + 1, DEST.location)
    expect(r).toMatchObject({ arrived: false, weakSignal: true })
  })
})

describe('useArrival', () => {
  beforeEach(() => __resetVisitStore())

  function setup(start: LatLng, accuracy = 5) {
    return renderHook(
      ({ coords, acc }: { coords: LatLng; acc: number }) => useArrival(coords, acc, useVisitStore()),
      { initialProps: { coords: start, acc: accuracy } },
    )
  }

  it('does nothing without an active visit', () => {
    const { result } = setup(NEAR)
    expect(result.current.progress).toBeNull()
    expect(result.current.arrived).toBeNull()
  })

  it('tracks progress, then completes the visit on arrival', () => {
    const completed = vi.fn()
    window.addEventListener(VISIT_COMPLETED_EVENT, completed)
    act(() => startVisit(DEST))
    const { result, rerender } = setup(FAR)
    expect(result.current.progress?.distanceM).toBeGreaterThan(150)
    expect(result.current.progress?.progress).toBeCloseTo(0, 1)

    rerender({ coords: NEAR, acc: 5 })
    expect(result.current.arrived?.id).toBe('spawn:1')
    expect(getState().completed['spawn:1']).toBeDefined()
    expect(getState().activeVisit).toBeNull()
    expect(completed).toHaveBeenCalledOnce()
    window.removeEventListener(VISIT_COMPLETED_EVENT, completed)
  })

  it('waits for a better signal instead of completing on a vague fix', () => {
    act(() => startVisit(DEST))
    const { result } = setup(DEST.location, 200)
    expect(result.current.progress?.weakSignal).toBe(true)
    expect(result.current.arrived).toBeNull()
    expect(getState().completed['spawn:1']).toBeUndefined()
  })
})
