import { useEffect, useRef, useState } from "react";
import type { GeoState } from "../map/hooks/useGeolocation";
import { pointAlong, WALKING_SPEED_MPS } from "./routeMath";
import type { WalkingRoute } from "./routing";

const TICK_MS = 1000;

/**
 * Demo only: produces location readings that walk along a real route at a
 * normal pace, so the full loop can be shown indoors. Callers must only enable
 * this in demo data mode; it is never used as a fallback for real GPS.
 */
export function useDemoWalk(route: WalkingRoute | null, running: boolean): GeoState | null {
  const [state, setState] = useState<GeoState | null>(null);
  const along = useRef(0);

  useEffect(() => {
    if (!running || !route) {
      setState(null);
      along.current = 0;
      return;
    }
    const tick = () => {
      along.current = Math.min(route.distanceM, along.current + WALKING_SPEED_MPS * (TICK_MS / 1000));
      const { point, bearing } = pointAlong(route, along.current);
      setState({ status: "granted", coords: point, accuracy: 5, heading: bearing, error: null });
    };
    tick();
    const id = window.setInterval(tick, TICK_MS);
    return () => window.clearInterval(id);
    // Restart only when the route itself changes (a reroute), not on every render.
  }, [route, running]);

  return state;
}
