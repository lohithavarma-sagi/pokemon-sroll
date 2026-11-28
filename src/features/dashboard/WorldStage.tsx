import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Map } from "lucide-react";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import type { GameState } from "../../types";
import AvatarPreview from "../avatar/AvatarPreview";
import { StepReadout } from "../map/components/StepReadout";
import { TrackingControls } from "../map/components/TrackingControls";
import { useStepTracker } from "../map/hooks/useStepTracker";
import { useTracking } from "../map/hooks/useTracking";
import { mapToAvatarCamera, type MapCameraView } from "../map/lib/camera";
import LiveNeighborhood from "./LiveNeighborhood";
import CollectionSummary from "./CollectionSummary";
import ExplorationGoals from "./ExplorationGoals";
import ReelPassWallet from "./ReelPassWallet";
import TrainerCard from "./TrainerCard";

interface WorldStageProps {
  game: GameState;
}

/**
 * The game lobby: the trainer standing in the world with HUD overlays.
 * The trainer stands on the live map at the player's real location.
 */
export default function WorldStage({ game }: WorldStageProps) {
  const isCompact = useMediaQuery("(max-width: 699px)");
  const tracking = useTracking();
  const steps = useStepTracker(tracking.enabled);
  const [view, setView] = useState<MapCameraView>("chase");

  async function start() {
    await steps.allowMotion();
    tracking.enable();
  }

  return (
    <section className="world bleed" aria-labelledby="world-title">
      <h1 id="world-title" className="sr-only">
        Adventure HQ
      </h1>

      <div className="world__scene">
        <LiveNeighborhood
          position={tracking.fix?.position ?? null}
          heading={tracking.fix?.heading ?? null}
          view={view}
          status={tracking.status}
          error={tracking.error}
          onEnable={() => void start()}
        />

        <div className="world__trainer">
          {view !== "overhead" && (
            <>
              <div className="world__range" aria-hidden="true" />
              <div className="world__ring" aria-hidden="true" />
            </>
          )}
          <div className="world__figure">
            <AvatarPreview avatar={game.avatar} size={isCompact ? 230 : 320} cameraView={mapToAvatarCamera(view)} />
          </div>
        </div>

        <div className="world__tracking">
          <TrackingControls
            status={tracking.status}
            error={tracking.error}
            accuracy={tracking.fix?.accuracy ?? null}
            enabled={tracking.enabled}
            view={view}
            onView={setView}
            onEnable={() => void start()}
            onDisable={tracking.disable}
          />
          <StepReadout
            steps={steps.steps}
            strideKm={steps.strideKm}
            strideM={steps.strideM}
            gpsMetres={tracking.gpsMetres}
            motion={steps.motion}
            tracking={tracking.enabled}
          />
        </div>

        <div className="world__top">
          <TrainerCard game={game} />
          <ReelPassWallet reelPasses={game.reelPasses} />
        </div>
      </div>

      <div className="world__dock">
        <div className="world__dock-inner">
          <div className="world__dock-left">
            <CollectionSummary collection={game.collection} />
          </div>
          <Link to="/explore" className="explore-cta">
            <Map size={22} aria-hidden="true" />
            <span className="explore-cta__text">
              <strong>Explore</strong>
              <small>Open the live map</small>
            </span>
            <ChevronRight size={20} aria-hidden="true" />
          </Link>
          <div className="world__dock-right">
            <ExplorationGoals game={game} />
          </div>
        </div>
      </div>
    </section>
  );
}
