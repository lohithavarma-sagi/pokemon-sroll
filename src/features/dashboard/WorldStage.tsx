import { Link } from "react-router-dom";
import { ChevronRight, Map } from "lucide-react";
import WorldBackdrop from "../../components/WorldBackdrop";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import type { GameState } from "../../types";
import AvatarPreview from "../avatar/AvatarPreview";
import CollectionSummary from "./CollectionSummary";
import ExplorationGoals from "./ExplorationGoals";
import ReelPassWallet from "./ReelPassWallet";
import TrainerCard from "./TrainerCard";

interface WorldStageProps {
  game: GameState;
}

/**
 * The game lobby: the trainer standing in the world with HUD overlays.
 * The terrain is an illustration — the live map lives in Explore World.
 */
export default function WorldStage({ game }: WorldStageProps) {
  const isCompact = useMediaQuery("(max-width: 699px)");

  return (
    <section className="world bleed" aria-labelledby="world-title">
      <h1 id="world-title" className="sr-only">
        Adventure HQ
      </h1>

      <div className="world__scene">
        <WorldBackdrop variant="tilted" />

        <div className="world__trainer">
          <div className="world__range" aria-hidden="true" />
          <div className="world__ring" aria-hidden="true" />
          <div className="world__figure">
            <AvatarPreview avatar={game.avatar} size={isCompact ? 230 : 320} />
          </div>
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
