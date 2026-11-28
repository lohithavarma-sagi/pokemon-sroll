import type { DestinationMarkersProps } from '../../map/components/DestinationMarkers'
import type { LatLng } from '../../map/types'

/**
 * What the simulation needs from a map, whichever provider draws it
 * (free OpenStreetMap via MapLibre, or Google Maps). All calls are cheap and
 * safe to make every animation frame.
 */
export interface SimMapEngine {
  /** Current map bearing, degrees clockwise from north. */
  bearing(): number
  /** Move the walker markers (main map and minimap). */
  placeWalker(p: LatLng): void
  /** First-person camera on the walker, looking along `heading`; also turns the minimap. */
  firstPerson(p: LatLng, heading: number): void
  /** Map views: keep the walker centred, optionally turning to `heading`. */
  follow(p: LatLng, heading?: number): void
  /** Map views: jump straight to a point (teleporting the walker). */
  jump(p: LatLng): void
  /** Switch to the tilted 3D map or the flat 2D map around the walker. */
  showMap(mode: '3d' | '2d', p: LatLng, heading: number): void
  /** Map views: rotate the map by `deg`. */
  rotate(deg: number): void
  /** Map views: pan back to the walker. */
  recenter(p: LatLng): void
}

export interface SimMapProps {
  /** Committed walker position (updates ~4×/s; the engine moves markers in between). */
  pos: LatLng | null
  first: boolean
  heading: number
  /** The walker is on the move (walking bob). */
  moving: boolean
  /** Walker's direction relative to the main map's rotation, for the avatar's beam. */
  avatarHeading: number
  radius: number
  routePoints: LatLng[] | null
  walkedPoints: LatLng[] | null
  markers: DestinationMarkersProps
  onEngine: (engine: SimMapEngine | null) => void
  /** The main map is ready to take camera commands. */
  onReady: () => void
  onMapClick: (p: LatLng) => void
  /** The user dragged the map (stop following the walker). */
  onUserDrag: () => void
}
