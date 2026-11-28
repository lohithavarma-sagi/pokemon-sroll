import { MapPin, Shirt } from "lucide-react";
import GameButton from "../../components/GameButton";
import GamePanel from "../../components/GamePanel";
import TrainerPortrait from "../../components/TrainerPortrait";
import type { GameState } from "../../types";

interface TrainerCardProps {
  game: GameState;
}

export default function TrainerCard({ game }: TrainerCardProps) {
  const visited = game.destinationsVisited;
  const status =
    visited === 0
      ? "Ready for a first adventure"
      : `${visited} Discovery ${visited === 1 ? "Point" : "Points"} visited`;

  return (
    <GamePanel className="trainer-card" aria-labelledby="trainer-card-name" accent="purple">
      <TrainerPortrait avatar={game.avatar} size={76} className="trainer-card__portrait" />
      <div className="trainer-card__info">
        <span className="game-label game-label--muted">Trainer Profile</span>
        <h2 id="trainer-card-name" className="trainer-card__name">
          {game.username}
        </h2>
        <p className="trainer-card__status">
          <MapPin size={14} aria-hidden="true" /> {status}
        </p>
      </div>
      <GameButton to="/avatar" size="sm" icon={<Shirt size={16} aria-hidden="true" />} className="trainer-card__edit">
        Edit Trainer
      </GameButton>
    </GamePanel>
  );
}
