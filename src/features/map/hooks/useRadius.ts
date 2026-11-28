import { useCallback, useState } from 'react'
import { DEFAULT_RADIUS, RADIUS_OPTIONS } from '../../../shared/config'
import type { Radius } from '../types'

const RADIUS_KEY = 'scrollies:radius'

function loadRadius(): Radius {
  try {
    const v = Number(localStorage.getItem(RADIUS_KEY))
    return RADIUS_OPTIONS.some((o) => o.value === v) ? (v as Radius) : DEFAULT_RADIUS
  } catch {
    return DEFAULT_RADIUS
  }
}

/** The user's chosen search radius, remembered between visits. */
export function useRadius(): [Radius, (r: Radius) => void] {
  const [radius, setRadiusState] = useState<Radius>(loadRadius)
  const setRadius = useCallback((r: Radius) => {
    setRadiusState(r)
    try {
      localStorage.setItem(RADIUS_KEY, String(r))
    } catch {
      /* ignore */
    }
  }, [])
  return [radius, setRadius]
}
