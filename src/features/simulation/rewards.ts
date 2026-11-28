/**
 * Demo reward store for the simulation: Reel unlocks, collected Scrollies and
 * distance walked. Stands in for the rewards / collection / goals features
 * until those land; kept separate from the shared visit store on purpose.
 */
import { useSyncExternalStore } from 'react'
import { pickSpecies, type Species } from './lib/scrollies'

const KEY = 'scrollies:sim-rewards'

export interface CollectedScrollie {
  speciesId: string
  placeName: string
  at: string
}

export interface RewardState {
  reels: number
  scrollies: CollectedScrollie[]
  walkedM: number
}

function load(): RewardState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { reels: 0, scrollies: [], walkedM: 0, ...JSON.parse(raw) }
  } catch {
    /* ignore */
  }
  return { reels: 0, scrollies: [], walkedM: 0 }
}

let state = load()
const listeners = new Set<() => void>()

function commit(next: RewardState) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}
const get = () => state

export function useRewards() {
  return useSyncExternalStore(subscribe, get, get)
}

/** One Reel unlock + one random Scrollie per completed visit. */
export function grantVisitReward(placeName: string): Species {
  const sp = pickSpecies()
  commit({
    ...state,
    reels: state.reels + 1,
    scrollies: [...state.scrollies, { speciesId: sp.id, placeName, at: new Date().toISOString() }],
  })
  return sp
}

export function consumeReel(): boolean {
  if (state.reels <= 0) return false
  commit({ ...state, reels: state.reels - 1 })
  return true
}

export function addWalked(meters: number) {
  if (meters > 0) commit({ ...state, walkedM: state.walkedM + meters })
}
