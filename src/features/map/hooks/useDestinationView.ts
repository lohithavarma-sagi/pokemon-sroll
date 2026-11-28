import { useCallback, useMemo } from 'react'
import { distanceMeters } from '../lib/distance'
import type { Destination, LatLng, VisitStatus } from '../types'
import { useVisitStore } from './useVisitStore'

/** Visit status lookup plus the destinations to draw (keeps the selected one visible). */
export function useDestinationView(destinations: Destination[], origin: LatLng | null) {
  const visits = useVisitStore()
  const statusOf = useCallback(
    (id: string): VisitStatus => (visits.completed[id] ? 'completed' : 'available'),
    [visits],
  )
  const selected = visits.selected
  const shown: Destination[] = useMemo(() => {
    if (!selected || destinations.some((d) => d.id === selected.id)) return destinations
    const distanceM = origin ? distanceMeters(origin, selected.location) : selected.distanceM
    return [...destinations, { ...selected, distanceM }]
  }, [destinations, selected, origin])
  return { visits, statusOf, shown }
}
