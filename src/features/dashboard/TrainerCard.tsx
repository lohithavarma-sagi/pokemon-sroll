import { Link } from "react-router-dom";
import { Pencil } from "lucide-react";
import GameButton from "../../components/GameButton";
import TrainerPortrait from "../../components/TrainerPortrait";
import { formatKm } from "../../services/walkingService";
import type { GameState } from "../../types";

interface TrainerCardProps {
  game: GameState;
}

/** Trainer nameplate shown in the world HUD. */
export default function TrainerCard({ game }: TrainerCardProps) {
  return (
    <div className="hud plate" aria-labelledby="plate-name">
      <Link to="/avatar" className="plate__portrait" aria-label="Open Trainer Studio">
        <TrainerPortrait avatar={game.avatar} size={52} />
      </Link>
      <div className="plate__body">
        <span className="caps">Trainer</span>
        <h2 id="plate-name" className="plate__name">
          {game.username}
        </h2>
        <dl className="plate__stats">
          <div>
            <dt>Places</dt>
            <dd className="num">{game.destinationsVisited}</dd>
          </div>
          <div>
            <dt>Explored</dt>
            <dd className="num">
              {formatKm(game.totalDistance)}
              <small>km</small>
            </dd>
          </div>
        </dl>
      </div>
      <GameButton to="/avatar" variant="ghost" size="sm" iconOnly aria-label="Edit trainer" icon={<Pencil size={15} />} className="plate__edit" />
    </div>
  );
}
