import { House, Map } from "lucide-react";
import GameButton from "../../components/GameButton";
import IntegrationPlaceholder from "../../components/IntegrationPlaceholder";
import { useGame } from "../../hooks/useGame";
import AvatarPreview from "./AvatarPreview";

/**
 * Stand-in for the Trainer Studio editor. Replace the import in
 * src/pages/Avatar.tsx with the real editor when it is ready.
 */
export default function TrainerStudioPlaceholder() {
  const { game } = useGame();

  return (
    <IntegrationPlaceholder
      label="Trainer Studio"
      title={`${game.username}'s trainer`}
      description="Hairstyles, outfits, accessories and a live preview will appear here once the Trainer Studio module is connected. Saved changes show up everywhere instantly."
      modulePath="src/features/avatar/"
      art={
        <div className="placeholder__trainer">
          <AvatarPreview avatar={game.avatar} size={320} />
        </div>
      }
    >
      <div className="placeholder__actions">
        <GameButton to="/explore" variant="primary" icon={<Map size={16} aria-hidden="true" />}>
          Explore World
        </GameButton>
        <GameButton to="/" icon={<House size={16} aria-hidden="true" />}>
          Back to HQ
        </GameButton>
      </div>
    </IntegrationPlaceholder>
  );
}
