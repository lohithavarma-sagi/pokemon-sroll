import { useEffect, useMemo, useRef, useState } from "react";
import { config } from "../../config";
import { supabase } from "../../lib/supabase";
import type { Destination, LatLng } from "../map/types";

export const GEMINI_PICK = "gemini-pick";
const MAX_CANDIDATES = 30;

interface Pick {
  id: string;
  reason: string;
}

/** True when AI curation can run (Supabase configured; the function holds the Gemini key). */
export const curationAvailable = config.dataMode === "supabase" && Boolean(supabase);

/**
 * Asks the `select-checkpoints` Edge Function (Gemini) which of the real,
 * already-found checkpoints are the most interesting. Gemini only returns IDs
 * from the list it is given; anything else is discarded here as well.
 */
async function requestPicks(candidates: Destination[], radiusM: number): Promise<Pick[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.functions.invoke<{ picks?: Pick[] }>("select-checkpoints", {
    body: {
      radiusM,
      candidates: candidates.slice(0, MAX_CANDIDATES).map((d) => ({
        id: d.id,
        name: d.name,
        category: d.category,
        types: d.types.slice(0, 6),
        description: d.description.slice(0, 200),
        walkingDistanceM: Math.round(d.distanceM),
      })),
    },
  });
  if (error) throw error;
  const allowed = new Set(candidates.map((d) => d.id));
  return (data?.picks ?? []).filter((p) => typeof p.id === "string" && allowed.has(p.id));
}

/**
 * Gemini-curated ordering: picked checkpoints first (with Gemini's short
 * reason as the description), the rest after. Without curation, unchanged.
 */
export function useCuratedCheckpoints(destinations: Destination[], origin: LatLng | null, radiusM: number): Destination[] {
  const [picks, setPicks] = useState<Pick[]>([]);
  const key = destinations.map((d) => d.id).join("|");
  const hasOrigin = Boolean(origin);
  const latest = useRef(destinations);
  latest.current = destinations;

  useEffect(() => {
    if (!curationAvailable || !hasOrigin || latest.current.length < 2) {
      setPicks([]);
      return;
    }
    let cancelled = false;
    requestPicks(latest.current, radiusM)
      .then((result) => !cancelled && setPicks(result))
      .catch(() => !cancelled && setPicks([]));
    return () => {
      cancelled = true;
    };
  }, [key, hasOrigin, radiusM]);

  return useMemo(() => {
    if (picks.length === 0) return destinations;
    const reasons = new Map(picks.map((p) => [p.id, p.reason]));
    const chosen = picks
      .map((p) => destinations.find((d) => d.id === p.id))
      .filter((d): d is Destination => Boolean(d))
      .map((d) => ({ ...d, description: reasons.get(d.id) || d.description, types: [...d.types, GEMINI_PICK] }));
    const rest = destinations.filter((d) => !reasons.has(d.id));
    return [...chosen, ...rest];
  }, [destinations, picks]);
}
