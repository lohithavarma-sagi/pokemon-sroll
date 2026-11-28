import { Compass } from "lucide-react";
import EmptyState from "../components/EmptyState";
import GameButton from "../components/GameButton";
import GamePanel from "../components/GamePanel";

export default function NotFound() {
  return (
    <GamePanel aria-label="Page not found">
      <EmptyState
        icon={<Compass size={26} />}
        title="Page not found"
        message="This route doesn't exist."
        action={
          <GameButton to="/" variant="primary">
            Back to HQ
          </GameButton>
        }
      />
    </GamePanel>
  );
}
