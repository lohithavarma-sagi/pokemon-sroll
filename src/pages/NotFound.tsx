import { Compass } from "lucide-react";
import EmptyState from "../components/EmptyState";
import GameButton from "../components/GameButton";
import GamePanel from "../components/GamePanel";

export default function NotFound() {
  return (
    <GamePanel aria-label="Page not found">
      <EmptyState
        icon={<Compass size={26} />}
        title="This trail doesn't lead anywhere"
        message="The page you're looking for doesn't exist. Head back to base and pick a new direction."
        action={
          <GameButton to="/" variant="primary">
            Return to Adventure HQ
          </GameButton>
        }
      />
    </GamePanel>
  );
}
