import { useEffect, useRef, useState } from 'react'
import { markCompleted, type VisitState } from '../../../shared/storage/visitStore'
import { checkArrival } from '../lib/arrival'
import type { Destination, LatLng } from '../types'

export interface VisitProgress {
  destination: Destination
  distanceM: number
  /** 0–1, how much of the starting distance has been covered. */
  progress: number
  weakSignal: boolean
}

/**
 * Watches the user's real GPS position during a visit. When they arrive, the
 * visit is marked complete in the shared store (which fires
 * `scrollies:visit-completed` for the reward / Reel-unlock features).
 */
export function useArrival(coords: LatLng | null, accuracy: number | null, visits: VisitState) {
  const [arrived, setArrived] = useState<Destination | null>(null)
  const startRef = useRef<{ placeId: string; distanceM: number } | null>(null)

  const active = visits.activeVisit
  const dest = active && visits.selected?.id === active.placeId ? visits.selected : null
  const check = dest && coords ? checkArrival(coords, accuracy, dest.location) : null

  if (dest && check && startRef.current?.placeId !== dest.id) {
    startRef.current = { placeId: dest.id, distanceM: Math.max(check.distanceM, 1) }
  }

  useEffect(() => {
    if (dest && check?.arrived) {
      markCompleted(dest)
      setArrived(dest)
      startRef.current = null
    }
  }, [dest, check?.arrived])

  const progress: VisitProgress | null =
    dest && check
      ? {
          destination: dest,
          distanceM: check.distanceM,
          progress: Math.min(1, Math.max(0, 1 - check.distanceM / (startRef.current?.distanceM ?? check.distanceM))),
          weakSignal: check.weakSignal,
        }
      : null

  return { progress, arrived, dismissArrived: () => setArrived(null) }
}
