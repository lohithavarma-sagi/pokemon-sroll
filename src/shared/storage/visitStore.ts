/**
 * Visit store: the integration point between the map (selection) and the
 * visit / reward / collection features (completion).
 *
 * Backed by localStorage today. Keep callers on these functions so the
 * backing store can be swapped for a backend later.
 */
import type { Destination, LatLng, VisitStatus } from '../../features/map/types'

const STORAGE_KEY = 'scrollies:visits'
const VERSION = 1

export interface CompletedVisit {
  placeId: string
  name: string
  location: LatLng
  completedAt: string
}

export interface VisitState {
  version: number
  selected: Destination | null
  /** Set when the user taps "Start visit"; cleared on completion or cancel. */
  activeVisit: { placeId: string; startedAt: string } | null
  completed: Record<string, CompletedVisit>
}

export const VISIT_STARTED_EVENT = 'scrollies:visit-started'
export const VISIT_COMPLETED_EVENT = 'scrollies:visit-completed'

const empty = (): VisitState => ({ version: VERSION, selected: null, activeVisit: null, completed: {} })

function load(): VisitState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return empty()
    const parsed = JSON.parse(raw) as VisitState
    return parsed.version === VERSION ? { ...empty(), ...parsed } : empty()
  } catch {
    return empty()
  }
}

let state: VisitState = load()
const listeners = new Set<() => void>()

function commit(next: VisitState) {
  state = next
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    /* storage unavailable: keep in memory */
  }
  listeners.forEach((l) => l())
}

export function getState(): VisitState {
  return state
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getVisitStatus(placeId: string): VisitStatus {
  return state.completed[placeId] ? 'completed' : 'available'
}

export function listCompleted(): CompletedVisit[] {
  return Object.values(state.completed)
}

export function getSelected(): Destination | null {
  return state.selected
}

export function setSelected(dest: Destination | null): void {
  const keepActive = dest !== null && state.activeVisit?.placeId === dest.id
  commit({ ...state, selected: dest, activeVisit: keepActive ? state.activeVisit : null })
}

export function startVisit(dest: Destination): void {
  commit({ ...state, selected: dest, activeVisit: { placeId: dest.id, startedAt: new Date().toISOString() } })
  window.dispatchEvent(new CustomEvent(VISIT_STARTED_EVENT, { detail: dest }))
}

export function cancelVisit(): void {
  commit({ ...state, activeVisit: null })
}

/** Called by the visit-verification feature once arrival is confirmed. */
export function markCompleted(dest: Pick<Destination, 'id' | 'name' | 'location'>): void {
  const visit: CompletedVisit = {
    placeId: dest.id,
    name: dest.name,
    location: dest.location,
    completedAt: new Date().toISOString(),
  }
  commit({
    ...state,
    completed: { ...state.completed, [dest.id]: visit },
    activeVisit: state.activeVisit?.placeId === dest.id ? null : state.activeVisit,
    selected: state.selected?.id === dest.id ? null : state.selected,
  })
  window.dispatchEvent(new CustomEvent(VISIT_COMPLETED_EVENT, { detail: visit }))
}

/** Test helper. */
export function __resetVisitStore(): void {
  commit(empty())
}
