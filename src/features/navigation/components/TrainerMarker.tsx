import { useEffect, useState } from "react";
import { useMap } from "@vis.gl/react-maplibre";
import Trainer3D from "../../avatar/Trainer3D";
import type { AvatarConfig } from "../../../types";
import type { ViewMode } from "../types";

interface TrainerMarkerProps {
  avatar: AvatarConfig;
  heading: number | null;
  moving: boolean;
  viewMode: ViewMode;
}

/**
 * The player's trainer on the map: Trainer Studio's 3D trainer, turning to face
 * the direction of travel relative to the camera, striding while moving.
 */
export function TrainerMarker({ avatar, heading, moving, viewMode }: TrainerMarkerProps) {
  const { current: map } = useMap();
  const [bearing, setBearing] = useState(() => map?.getBearing() ?? 0);

  useEffect(() => {
    if (!map) return;
    const onRotate = () => setBearing(map.getBearing());
    onRotate();
    map.on("rotate", onRotate);
    return () => {
      map.off("rotate", onRotate);
    };
  }, [map]);

  // Relative heading on screen: 0 = up (away from the camera).
  const relative = heading === null ? null : (((heading - bearing) % 360) + 360) % 360;

  if (viewMode === "first") {
    return (
      <div className="nav-position" role="img" aria-label="Your position">
        <span className="nav-position__arrow" style={{ transform: `rotate(${relative ?? 0}deg)` }} />
      </div>
    );
  }

  return (
    <div className={`trainer-marker trainer-marker--${viewMode}`}>
      {relative !== null && <span className="trainer-marker__heading" style={{ transform: `rotate(${relative}deg)` }} />}
      <span className="trainer-marker__shadow" />
      <Trainer3D avatar={avatar} facing={relative} moving={moving} framing="map" />
    </div>
  );
}
