import { useEffect, useMemo, useRef, useState } from "react";
import type { Destination, LatLng } from "../map/types";
import { fetchWalkingDistances } from "./routing";

/**
 * Replaces straight-line distances with real walking distances (one routing
 * request per new set of checkpoints) and sorts closest-on-foot first.
 * Falls back to the original order if the routing service is unavailable.
 */
export function useWalkingDistances(destinations: Destination[], origin: LatLng | null): Destination[] {
  const [walking, setWalking] = useState<Record<string, number>>({});
  const originRef = useRef(origin);
  originRef.current = origin;
  const key = destinations.map((d) => d.id).join("|");
  const hasOrigin = Boolean(origin);

  useEffect(() => {
    const from = originRef.current;
    if (!from || destinations.length === 0) return;
    const controller = new AbortController();
    fetchWalkingDistances(from, destinations.map((d) => d.location), controller.signal)
      .then((distances) => {
        const next: Record<string, number> = {};
        destinations.forEach((d, i) => {
          const m = distances[i];
          if (typeof m === "number") next[d.id] = m;
        });
        setWalking(next);
      })
      .catch(() => {
        /* keep straight-line distances */
      });
    return () => controller.abort();
    // Only re-query when the set of checkpoints changes (the map already re-searches on movement).
  }, [key, hasOrigin]); // eslint-disable-line react-hooks/exhaustive-deps

  return useMemo(() => {
    if (Object.keys(walking).length === 0) return destinations;
    return destinations
      .map((d) => (walking[d.id] !== undefined ? { ...d, distanceM: walking[d.id]! } : d))
      .sort((a, b) => a.distanceM - b.distanceM);
  }, [destinations, walking]);
}
