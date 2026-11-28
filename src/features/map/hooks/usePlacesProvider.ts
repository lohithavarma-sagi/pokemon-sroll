import { useMemo } from 'react'
import { DESTINATION_SOURCE } from '../../../shared/config'
import { createOsmPlacesProvider } from '../services/placesProvider'
import { createOsmWalkwaySource, createSpawnProvider } from '../services/spawnProvider'

/**
 * The destination provider for the configured source: random Scrollie spawns
 * (default) or OpenStreetMap public destinations. Both are free and keyless.
 */
export function usePlacesProvider() {
  return useMemo(
    () => (DESTINATION_SOURCE === 'places' ? createOsmPlacesProvider() : createSpawnProvider(createOsmWalkwaySource())),
    [],
  )
}
