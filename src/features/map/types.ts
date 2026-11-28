export interface LatLng {
  lat: number
  lng: number
}

/** Maximum search distance in metres (not a walking requirement). */
export type Radius = 100 | 250 | 500

export type DestinationCategory =
  | 'park'
  | 'library'
  | 'community'
  | 'trail'
  | 'square'
  | 'garden'
  | 'playground'
  | 'spawn'
  | 'other'

export type VisitStatus = 'available' | 'completed'

/** Provider-agnostic place as returned by a places provider, before filtering. */
export interface RawPlace {
  id: string
  name: string
  /** Real coordinates from the provider. Never invented. */
  location: LatLng
  primaryType?: string | null
  types: string[]
  editorialSummary?: string | null
  businessStatus?: string | null
  address?: string | null
}

/** A suitable, filtered destination ready to show on the map. */
export interface Destination {
  id: string
  name: string
  location: LatLng
  category: DestinationCategory
  types: string[]
  description: string
  address?: string
  /** Straight-line distance from the user when searched, in metres. */
  distanceM: number
}
