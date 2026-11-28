import { useCallback, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, RotateCw, X } from "lucide-react";
import "maplibre-gl/dist/maplibre-gl.css";
import CreatureImage from "../components/CreatureImage";
import ReelPassIcon from "../components/ReelPassIcon";
import { MapPage } from "../features/map/MapPage";
import type { ArrivalHandler } from "../features/map/hooks/useArrival";
import { useGame } from "../hooks/useGame";
import { RARITY_LABELS } from "../services/collectionService";
import type { Creature } from "../types";
import "./explore.css";

type RewardState =
  | { status: "claiming"; place: string }
  | { status: "awarded"; place: string; creature: Creature }
  | { status: "failed"; place: string; message: string; retry: () => void };

/**
 * Explore World (/explore): the interactive map module, connected to the shared
 * game state. A verified arrival claims exactly one Scrollie and one Reel Pass
 * through GameContext, so Adventure HQ updates automatically.
 */
export default function Explore() {
  const { completeDestination } = useGame();
  const [reward, setReward] = useState<RewardState | null>(null);
  // One claim per place per session, even if arrival fires again.
  const claimed = useRef(new Set<string>());

  const handleArrived = useCallback<ArrivalHandler>(
    (destination, coords, accuracy) => {
      if (claimed.current.has(destination.id)) return;
      claimed.current.add(destination.id);

      const claim = async () => {
        setReward({ status: "claiming", place: destination.name });
        try {
          const creature = await completeDestination(destination.id, coords.lat, coords.lng, accuracy ?? 0);
          setReward({ status: "awarded", place: destination.name, creature });
        } catch (error) {
          setReward({
            status: "failed",
            place: destination.name,
            message: error instanceof Error ? error.message : "The reward couldn't be claimed.",
            retry: () => void claim(),
          });
        }
      };
      void claim();
    },
    [completeDestination],
  );

  return (
    <section className="explore bleed" aria-label="Explore World">
      <h1 className="sr-only">Explore World</h1>
      <div className="explore-map">
        <MapPage onArrived={handleArrived} />
      </div>

      {reward && (
        <div className="hud explore-reward" role="status" aria-live="polite" data-rarity={reward.status === "awarded" ? reward.creature.rarity : undefined}>
          {reward.status === "awarded" ? (
            <>
              <div className="explore-reward__art">
                <CreatureImage src={reward.creature.image} alt={reward.creature.name} eager />
              </div>
              <div className="explore-reward__body">
                <span className="rarity-text">{RARITY_LABELS[reward.creature.rarity]}</span>
                <strong>{reward.creature.name}</strong>
                <span className="explore-reward__meta">
                  <ReelPassIcon size={16} /> +1 Reel Pass · {reward.place}
                </span>
                <Link to={`/collection?creature=${encodeURIComponent(reward.creature.id)}`} className="text-link">
                  Scrollie Dex <ChevronRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </>
          ) : reward.status === "claiming" ? (
            <div className="explore-reward__body">
              <span className="caps">Arrived · {reward.place}</span>
              <strong>Claiming reward…</strong>
            </div>
          ) : (
            <div className="explore-reward__body">
              <span className="caps">Arrived · {reward.place}</span>
              <strong>Reward not claimed</strong>
              <span className="explore-reward__error">{reward.message}</span>
              <button type="button" className="btn btn--sm btn--secondary" onClick={reward.retry}>
                <RotateCw size={14} aria-hidden="true" /> Retry
              </button>
            </div>
          )}
          {reward.status !== "claiming" && (
            <button type="button" className="btn btn--ghost btn--sm btn--icon explore-reward__close" aria-label="Dismiss" onClick={() => setReward(null)}>
              <X size={16} />
            </button>
          )}
        </div>
      )}
    </section>
  );
}
