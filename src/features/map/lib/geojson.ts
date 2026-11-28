import type { Feature, LineString, Polygon } from 'geojson'
import type { LatLng } from '../types'

const M_PER_DEG_LAT = 111_320

/** A circle of `radiusM` metres around `center`, as a GeoJSON polygon (for the radius overlay). */
export function circlePolygon(center: LatLng, radiusM: number, steps = 96): Feature<Polygon> {
  const kx = M_PER_DEG_LAT * Math.cos((center.lat * Math.PI) / 180)
  const ring: [number, number][] = []
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2
    ring.push([center.lng + (Math.cos(a) * radiusM) / kx, center.lat + (Math.sin(a) * radiusM) / M_PER_DEG_LAT])
  }
  return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [ring] } }
}

export function lineString(points: LatLng[]): Feature<LineString> {
  return {
    type: 'Feature',
    properties: {},
    geometry: { type: 'LineString', coordinates: points.map((p) => [p.lng, p.lat]) },
  }
}
