import type { Destination } from '../../features/map/types'
import {
  VISIT_STARTED_EVENT,
  __resetVisitStore,
  cancelVisit,
  getSelected,
  getState,
  getVisitStatus,
  listCompleted,
  markCompleted,
  setSelected,
  startVisit,
  subscribe,
} from './visitStore'

const dest: Destination = {
  id: 'p1',
  name: 'Trinity Park',
  location: { lat: 43.65, lng: -79.38 },
  category: 'park',
  types: ['park'],
  description: 'A park',
  distanceM: 120,
}

beforeEach(() => __resetVisitStore())

describe('visitStore', () => {
  it('starts available with nothing selected', () => {
    expect(getVisitStatus('p1')).toBe('available')
    expect(getSelected()).toBeNull()
  })

  it('selects, starts and completes a visit', () => {
    const started = vi.fn()
    window.addEventListener(VISIT_STARTED_EVENT, started)
    setSelected(dest)
    expect(getSelected()?.id).toBe('p1')
    startVisit(dest)
    expect(getState().activeVisit?.placeId).toBe('p1')
    expect(started).toHaveBeenCalledOnce()
    markCompleted(dest)
    expect(getVisitStatus('p1')).toBe('completed')
    expect(getState().activeVisit).toBeNull()
    expect(getSelected()).toBeNull()
    expect(listCompleted()).toHaveLength(1)
    window.removeEventListener(VISIT_STARTED_EVENT, started)
  })

  it('cancels an active visit but keeps the selection', () => {
    startVisit(dest)
    cancelVisit()
    expect(getState().activeVisit).toBeNull()
    expect(getSelected()?.id).toBe('p1')
  })

  it('clears the active visit when selecting a different destination', () => {
    startVisit(dest)
    setSelected({ ...dest, id: 'p2' })
    expect(getState().activeVisit).toBeNull()
  })

  it('persists to localStorage and notifies subscribers', () => {
    const listener = vi.fn()
    const unsub = subscribe(listener)
    markCompleted(dest)
    expect(listener).toHaveBeenCalled()
    expect(JSON.parse(localStorage.getItem('scrollies:visits')!).completed.p1.name).toBe('Trinity Park')
    unsub()
  })
})
