import type { GeoStatus } from '../hooks/useGeolocation'

interface Props {
  permission: PermissionState | 'unknown'
  status: GeoStatus
  error: string | null
  onEnable: () => void
}

/** Explains why we need location before the browser prompt, and how to recover if denied. */
export function LocationPermissionGate({ permission, status, error, onEnable }: Props) {
  if (status === 'denied' || permission === 'denied') {
    return (
      <div className="gate" role="alert">
        <h2>Location is turned off</h2>
        <p>
          Scrollies needs your approximate location to find places you can walk to. We only use it while this
          page is open and never share it.
        </p>
        <p className="muted">
          To turn it back on, click the location or lock icon in your browser's address bar, allow location for
          this site, then reload the page.
        </p>
      </div>
    )
  }

  if (status === 'unavailable') {
    return (
      <div className="gate" role="alert">
        <h2>We couldn't find your location</h2>
        <p>{error ?? 'Your device did not return a location.'}</p>
        <p className="muted">Check that location services are on for your device, then try again.</p>
        <button className="btn btn-primary" onClick={onEnable}>
          Try again
        </button>
      </div>
    )
  }

  if (status === 'locating') {
    return (
      <div className="gate" aria-busy="true">
        <div className="spinner" aria-hidden="true" />
        <p>Finding your location…</p>
      </div>
    )
  }

  return (
    <div className="gate">
      <h2>Find places to walk to</h2>
      <p>
        Scrollies hide nearby as grey silhouettes. Walk up to one to keep it, and to unlock exactly one Reel in
        the Chrome extension.
      </p>
      <p className="muted">
        A phone with GPS is the most precise. A desktop often estimates from Wi-Fi or the network, and the blue
        ring shows how rough that estimate is. Location is used only while tracking is on, and it is never shared.
      </p>
      <button className="btn btn-primary" onClick={onEnable}>
        Use my location
      </button>
    </div>
  )
}
