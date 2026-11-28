import { useCallback, useMemo, useState } from 'react'
import { DESTINATION_SOURCE } from '../../../shared/config'
import { createOsmPlacesProvider } from '../services/placesProvider'
import { createOsmWalkwaySource, createSpawnProvider, isNight } from '../services/spawnProvider'

const STEP_FREE_KEY = 'scrollies:step-free'

function loadStepFree(): boolean {
  try {
    return localStorage.getItem(STEP_FREE_KEY) === '1'
  } catch {
    return false
  }
}

/** The "step-free spots only" preference, remembered between visits. */
export function useStepFree(): [boolean, (v: boolean) => void] {
  const [stepFree, setState] = useState(loadStepFree)
  const set = useCallback((v: boolean) => {
    setState(v)
    try {
      localStorage.setItem(STEP_FREE_KEY, v ? '1' : '0')
    } catch {
      /* ignore */
    }
  }, [])
  return [stepFree, set]
}

/**
 * The destination provider for the configured source: random Scrollie spawns
 * (default) or OpenStreetMap public destinations. Both are free and keyless.
 * A new provider is created when step-free changes, which triggers a fresh search.
 */
export function usePlacesProvider(stepFree = false) {
  return useMemo(
    () =>
      DESTINATION_SOURCE === 'places'
        ? createOsmPlacesProvider({ stepFree })
        : createSpawnProvider(createOsmWalkwaySource(), { rules: () => ({ night: isNight(), stepFree }) }),
    [stepFree],
  )
}
