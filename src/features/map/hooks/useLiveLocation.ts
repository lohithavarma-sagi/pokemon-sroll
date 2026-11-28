import { useEffect, useRef, useState } from 'react'
import { distanceMeters } from '../lib/distance'
import type { LatLng } from '../types'

/** Jumps bigger than this are teleports (e.g. the first good fix), not walking: snap instead of gliding. */
const SNAP_M = 250
const MIN_GLIDE_MS = 300
const MAX_GLIDE_MS = 1500

/**
 * Glides from the last shown position to each new GPS fix, calling `apply`
 * every animation frame. The glide lasts about as long as the gap between
 * fixes, so steady walking looks like continuous movement. A new fix that
 * arrives mid-glide continues from wherever the marker currently is.
 *
 * `apply` moves things imperatively (marker position, camera), so the page
 * doesn't re-render 60 times a second.
 */
export function useGlide(target: LatLng | null, apply: (p: LatLng) => void) {
  const applyRef = useRef(apply)
  applyRef.current = apply
  const current = useRef<LatLng | null>(null)
  const lastFixAt = useRef(0)
  const lat = target?.lat
  const lng = target?.lng

  useEffect(() => {
    if (lat === undefined || lng === undefined) return
    const to = { lat, lng }
    const from = current.current
    const now = performance.now()
    const gap = lastFixAt.current ? now - lastFixAt.current : 0
    lastFixAt.current = now
    if (!from || distanceMeters(from, to) > SNAP_M) {
      current.current = to
      applyRef.current(to)
      return
    }
    const duration = Math.min(MAX_GLIDE_MS, Math.max(MIN_GLIDE_MS, gap || 800))
    let raf = 0
    const step = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - now) / duration))
      const p = { lat: from.lat + (to.lat - from.lat) * k, lng: from.lng + (to.lng - from.lng) * k }
      current.current = p
      applyRef.current(p)
      if (k < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [lat, lng])
}

/** Moved at least this far between fixes → treat as walking and update the heading. */
const MOVE_M = 2
const STILL_AFTER_MS = 4000

/**
 * Which way the user is heading and whether they're walking right now.
 * Uses the device heading when it has one, otherwise the bearing between fixes.
 */
export function useMovement(coords: LatLng | null, deviceHeading: number | null) {
  const [state, setState] = useState<{ heading: number | null; moving: boolean }>({ heading: null, moving: false })
  const last = useRef<LatLng | null>(null)
  const stillTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const lat = coords?.lat
  const lng = coords?.lng

  useEffect(() => () => clearTimeout(stillTimer.current), [])

  useEffect(() => {
    if (lat === undefined || lng === undefined) return
    const p = { lat, lng }
    const prev = last.current
    if (!prev) {
      last.current = p
      return
    }
    if (distanceMeters(prev, p) < MOVE_M) return // GPS jitter while standing still
    last.current = p
    const toRad = (d: number) => (d * Math.PI) / 180
    const y = Math.sin(toRad(p.lng - prev.lng)) * Math.cos(toRad(p.lat))
    const x = Math.cos(toRad(prev.lat)) * Math.sin(toRad(p.lat)) - Math.sin(toRad(prev.lat)) * Math.cos(toRad(p.lat)) * Math.cos(toRad(p.lng - prev.lng))
    const bearing = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360
    setState({ heading: deviceHeading ?? bearing, moving: true })
    // No real movement for a few seconds → standing still (stop the walking bob).
    clearTimeout(stillTimer.current)
    stillTimer.current = setTimeout(() => setState((s) => ({ ...s, moving: false })), STILL_AFTER_MS)
  }, [lat, lng, deviceHeading])

  return state
}
