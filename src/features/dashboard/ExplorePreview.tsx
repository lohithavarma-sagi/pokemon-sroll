import { MapPin } from "lucide-react";
import GameButton from "../../components/GameButton";
import GamePanel from "../../components/GamePanel";

/**
 * An illustration, not live data — the real map (with real Discovery Points)
 * lives in Explore World and loads its own dependencies there.
 */
export default function ExplorePreview() {
  return (
    <GamePanel flush className="explore-preview" accent="green" aria-labelledby="explore-preview-title">
      <div className="explore-preview__map">
        <img src="/assets/environments/explore-preview.svg" alt="" aria-hidden="true" loading="lazy" />
        <span className="explore-preview__tag">Illustration</span>
      </div>
      <div className="explore-preview__body">
        <span className="game-label">Explore World</span>
        <h2 id="explore-preview-title" className="panel-title">
          Discovery Points are out there
        </h2>
        <p className="text-muted">
          Open the live map to find real places near you. Walk there, check in and meet the creature waiting for you.
        </p>
        <GameButton to="/explore" variant="primary" icon={<MapPin size={16} aria-hidden="true" />}>
          Open map
        </GameButton>
      </div>
    </GamePanel>
  );
}
