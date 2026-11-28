import { Map, MapProvider, useMap } from "@vis.gl/react-maplibre";
import { useEffect, useRef } from "react";
import { MapPin } from "lucide-react";
import "maplibre-gl/dist/maplibre-gl.css";
import WorldBackdrop from "../../components/WorldBackdrop";
import { useGlide } from "../map/hooks/useLiveLocation";
import type { TrackStatus } from "../map/hooks/useTracking";
import { cameraFrame, type MapCameraView } from "../map/lib/camera";
import { MAP_STYLE_URL } from "../../shared/config";
import type { LatLng } from "../map/types";
import "./live-neighborhood.css";

interface LiveNeighborhoodProps {
  position: LatLng | null;
  heading: number | null;
  view: MapCameraView;
  status: TrackStatus;
  error: string | null;
  onEnable: () => void;
}

function FollowCamera({ position, heading, view }: { position: LatLng; heading: number | null; view: MapCameraView }) {
  const { current: map } = useMap();
  const viewRef = useRef(view);
  const headingRef = useRef(heading);
  const settling = useRef(false);
  viewRef.current = view;
  headingRef.current = heading;

  useEffect(() => {
    if (!map) return;
    settling.current = true;
    map.easeTo({ ...cameraFrame(view, position, heading), duration: 750 });
    const timer = window.setTimeout(() => {
      settling.current = false;
    }, 780);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, view]);

  useGlide(position, (point) => {
    if (!settling.current) map?.jumpTo(cameraFrame(viewRef.current, point, headingRef.current));
  });

  return null;
}

/** Adventure HQ ground. The painted backdrop stays until tracking has a real fix. */
export default function LiveNeighborhood({ position, heading, view, status, error, onEnable }: LiveNeighborhoodProps) {
  if (!position) {
    const waiting = status === "locating";
    return (
      <>
        <WorldBackdrop variant="tilted" />
        <div className="live-neighborhood__status hud">
          <MapPin size={16} aria-hidden="true" />
          <span>
            {waiting
              ? "Finding your location…"
              : status === "denied"
                ? "Location is blocked. Allow it in the address bar, then try again."
                : error ?? "Tracking is off. Your trainer will not follow you until you start it."}
          </span>
          {!waiting && (
            <button type="button" className="btn btn--primary btn--sm" onClick={onEnable}>
              Start tracking
            </button>
          )}
        </div>
      </>
    );
  }

  const opening = cameraFrame(view, position, heading);
  return (
    <div className="live-neighborhood">
      <MapProvider>
        <Map
          initialViewState={{
            longitude: opening.center[0],
            latitude: opening.center[1],
            zoom: opening.zoom,
            pitch: opening.pitch,
            bearing: opening.bearing,
            padding: opening.padding,
          }}
          maxPitch={70}
          mapStyle={MAP_STYLE_URL}
          style={{ width: "100%", height: "100%" }}
          attributionControl={false}
        >
          <FollowCamera position={position} heading={heading} view={view} />
        </Map>
      </MapProvider>
    </div>
  );
}
