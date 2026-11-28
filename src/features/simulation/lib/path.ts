import { distanceMeters } from '../../map/lib/distance'
import type { LatLng } from '../../map/types'

export interface Path {
  points: LatLng[]
  /** Cumulative distance in metres at each point. */
  cum: number[]
  total: number
}

const toRad = (d: number) => (d * Math.PI) / 180
const toDeg = (r: number) => (r * 180) / Math.PI

export function buildPath(points: LatLng[]): Path {
  const cum = [0]
  for (let i = 1; i < points.length; i++) cum.push(cum[i - 1]! + distanceMeters(points[i - 1]!, points[i]!))
  return { points, cum, total: cum[cum.length - 1] ?? 0 }
}

/** Initial compass bearing from a to b, in degrees [0, 360). */
export function bearingDeg(a: LatLng, b: LatLng): number {
  const lat1 = toRad(a.lat)
  const lat2 = toRad(b.lat)
  const dLng = toRad(b.lng - a.lng)
  const y = Math.sin(dLng) * Math.cos(lat2)
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng)
  return (toDeg(Math.atan2(y, x)) + 360) % 360
}

/** Point `meters` away from `p` along `bearing` (fine for short walking distances). */
export function offsetBy(p: LatLng, bearing: number, meters: number): LatLng {
  const R = 6_371_000
  const dLat = (meters * Math.cos(toRad(bearing))) / R
  const dLng = (meters * Math.sin(toRad(bearing))) / (R * Math.cos(toRad(p.lat)))
  return { lat: p.lat + toDeg(dLat), lng: p.lng + toDeg(dLng) }
}

/** Position and heading after walking `d` metres along the path. */
export function pointAlong(path: Path, d: number): { point: LatLng; bearing: number; index: number } {
  const { points, cum, total } = path
  if (points.length === 1) return { point: points[0]!, bearing: 0, index: 0 }
  const dist = Math.max(0, Math.min(d, total))
  let i = 0
  while (i < cum.length - 2 && cum[i + 1]! < dist) i++
  // i and i + 1 are always valid: points has at least two entries here.
  const a = points[i]!
  const b = points[i + 1]!
  const seg = cum[i + 1]! - cum[i]!
  const t = seg > 0 ? (dist - cum[i]!) / seg : 1
  return {
    point: { lat: a.lat + (b.lat - a.lat) * t, lng: a.lng + (b.lng - a.lng) * t },
    bearing: bearingDeg(a, b),
    index: i,
  }
}

/** The part of the path already walked (for drawing). */
export function walkedPart(path: Path, d: number): LatLng[] {
  const { point, index } = pointAlong(path, d)
  return [...path.points.slice(0, index + 1), point]
}

/** Shortest signed difference between two headings, in degrees (-180, 180]. */
export function headingDelta(from: number, to: number): number {
  return ((((to - from) % 360) + 540) % 360) - 180
}
