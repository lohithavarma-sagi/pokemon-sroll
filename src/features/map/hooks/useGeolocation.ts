import { useEffect, useState } from 'react'
import type { LatLng } from '../types'

export type GeoStatus = 'idle' | 'locating' | 'granted' | 'denied' | 'unavailable'

export interface GeoState {
  status: GeoStatus
  coords: LatLng | null
  accuracy: number | null
  /** Direction of travel from the device, degrees from north (null when standing still or unsupported). */
  heading: number | null
  error: string | null
}

/**
 * Watches the user's real position once `enabled`. Never fakes a location.
 * Bump `attempt` to retry after an error.
 */
export function useGeolocation(enabled: boolean, attempt = 0): GeoState {
  const [state, setState] = useState<GeoState>({ status: 'idle', coords: null, accuracy: null, heading: null, error: null })

  useEffect(() => {
    if (!enabled) return
    if (!('geolocation' in navigator)) {
      setState((s) => ({ ...s, status: 'unavailable', error: 'Your browser does not support location.' }))
      return
    }
    setState((s) => (s.coords ? s : { ...s, status: 'locating' }))
    const id = navigator.geolocation.watchPosition(
      (pos) =>
        setState({
          status: 'granted',
          coords: { lat: pos.coords.latitude, lng: pos.coords.longitude },
          accuracy: pos.coords.accuracy,
          heading: Number.isFinite(pos.coords.heading) ? pos.coords.heading : null,
          error: null,
        }),
      (err) =>
        setState((s) => ({
          ...s,
          status: err.code === err.PERMISSION_DENIED ? 'denied' : s.coords ? 'granted' : 'unavailable',
          error: err.message,
        })),
      // Fresh fixes (≤ 2 s old) so the marker keeps up while walking.
      { enableHighAccuracy: true, timeout: 20_000, maximumAge: 2_000 },
    )
    return () => navigator.geolocation.clearWatch(id)
  }, [enabled, attempt])

  return state
}

/** Reads the current permission without prompting (where supported). */
export function useGeoPermission(): PermissionState | 'unknown' {
  const [perm, setPerm] = useState<PermissionState | 'unknown'>('unknown')
  useEffect(() => {
    let status: PermissionStatus | undefined
    let cancelled = false
    const onChange = () => {
      if (status) setPerm(status.state)
    }
    navigator.permissions
      ?.query({ name: 'geolocation' })
      .then((s) => {
        if (cancelled) return
        status = s
        setPerm(s.state)
        s.addEventListener('change', onChange)
      })
      .catch(() => setPerm('unknown'))
    return () => {
      cancelled = true
      status?.removeEventListener('change', onChange)
    }
  }, [])
  return perm
}
