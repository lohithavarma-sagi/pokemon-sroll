import { Map, MapProvider, useMap } from "@vis.gl/react-maplibre";
import { useEffect, useRef, useState } from "react";
import { MapPin } from "lucide-react";
import "maplibre-gl/dist/maplibre-gl.css";
import WorldBackdrop from "../../components/WorldBackdrop";
import { useGeolocation, useGeoPermission } from "../map/hooks/useGeolocation";
import { useGlide } from "../map/hooks/useLiveLocation";
import { MAP_STYLE_URL } from "../../shared/config";
import type { LatLng } from "../map/types";
import "./live-neighborhood.css";

/** Keeps the map camera on the latest GPS fix, shifted down so it sits under the trainer. */
function FollowCamera({ user }: { user: LatLng }) {
  const { current: map } = useMap();
  const ready = useRef(false);

  useEffect(() => {
    if (!map || ready.current) return;
    ready.current = true;
    map.jumpTo({
      center: [user.lng, user.lat],
      zoom: 16.6,
      pitch: 52,
      padding: { top: 180, bottom: 0, left: 0, right: 0 },
    });
    // First fix only. Later fixes glide in.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map]);

  useGlide(user, (point) => {
    map?.jumpTo({ center: [point.lng, point.lat] });
  });

  return null;
}

/**
 * Adventure HQ ground: the real streets around the player. The painted backdrop
 * stays up until the browser returns a position.
 */
export default function LiveNeighborhood() {
  const permission = useGeoPermission();
  const [attempt, setAttempt] = useState(0);
  const geo = useGeolocation(permission !== "denied" || attempt > 0, attempt);

  if (!geo.coords) {
    const denied = geo.status === "denied" || permission === "denied";
    return (
      <>
        <WorldBackdrop variant="tilted" />
        <div className="live-neighborhood__status hud">
          <MapPin size={16} aria-hidden="true" />
          <span>
            {geo.status === "locating"
              ? "Finding your location…"
              : denied
                ? "Location is off. Allow it in the address bar, then try again."
                : "Turn on location to stand on your street."}
          </span>
          {geo.status !== "locating" && (
            <button type="button" className="btn btn--primary btn--sm" onClick={() => setAttempt((n) => n + 1)}>
              Use my location
            </button>
          )}
        </div>
      </>
    );
  }

  return (
    <div className="live-neighborhood">
      <MapProvider>
        <Map
          initialViewState={{
            longitude: geo.coords.lng,
            latitude: geo.coords.lat,
            zoom: 16.6,
            pitch: 52,
          }}
          mapStyle={MAP_STYLE_URL}
          style={{ width: "100%", height: "100%" }}
          attributionControl={false}
        >
          <FollowCamera user={geo.coords} />
        </Map>
      </MapProvider>
    </div>
  );
}
