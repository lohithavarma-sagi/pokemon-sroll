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
      title={game.username}
      description="Appearance, outfits and accessories with a live preview appear here once Trainer Studio is connected. Saved changes update everywhere."
      modulePath="src/features/avatar/"
      art={<AvatarPreview avatar={game.avatar} size={360} />}
    >
      <div className="placeholder__actions">
        <GameButton to="/explore" variant="primary" icon={<Map size={16} aria-hidden="true" />}>
          Explore
        </GameButton>
        <GameButton to="/" icon={<House size={16} aria-hidden="true" />}>
          HQ
        </GameButton>
      </div>
    </IntegrationPlaceholder>
  );
}
