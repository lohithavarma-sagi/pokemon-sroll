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
export type ArrivalHandler = (destination: Destination, coords: LatLng, accuracy: number | null) => void

export function useArrival(
  coords: LatLng | null,
  accuracy: number | null,
  visits: VisitState,
  /** Optional: lets the host app claim the reward with the position that confirmed arrival. */
  onArrived?: ArrivalHandler,
) {
  const [arrived, setArrived] = useState<Destination | null>(null)
  const startRef = useRef<{ placeId: string; distanceM: number } | null>(null)
  // Read through refs so a changing callback or position never re-triggers the arrival effect.
  const onArrivedRef = useRef(onArrived)
  onArrivedRef.current = onArrived
  const positionRef = useRef({ coords, accuracy })
  positionRef.current = { coords, accuracy }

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
      const { coords: at, accuracy: acc } = positionRef.current
      if (at) onArrivedRef.current?.(dest, at, acc)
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
