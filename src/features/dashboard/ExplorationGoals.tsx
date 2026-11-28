import { useState } from "react";
import { Pencil } from "lucide-react";
import GameButton from "../../components/GameButton";
import ProgressBar from "../../components/ProgressBar";
import { formatKm, progressPercent } from "../../services/walkingService";
import type { GameState } from "../../types";
import GoalEditor from "./GoalEditor";

interface ExplorationGoalsProps {
  game: GameState;
}

interface GoalRowProps {
  label: string;
  value: number;
  goal: number;
}

function GoalRow({ label, value, goal }: GoalRowProps) {
  return (
    <div className="goal-row">
      <div className="goal-row__top">
        <span className="goal-row__label">{label}</span>
        <span className="goal-row__value">
          <strong>{formatKm(value)}</strong> / {formatKm(goal)} km
        </span>
      </div>
      <ProgressBar
        percent={progressPercent(value, goal)}
        color="var(--color-terrain)"
        label={`${label} exploration goal`}
        valueText={`${formatKm(value)} of ${formatKm(goal)} kilometres`}
      />
    </div>
  );
}

/** Personal distance goals. Deliberately separate from rewards — reaching a goal never grants anything. */
export default function ExplorationGoals({ game }: ExplorationGoalsProps) {
  const [editing, setEditing] = useState(false);

  return (
    <section className="hud dock-card goals" aria-labelledby="goals-title">
      <div className="dock-card__top">
        <h2 id="goals-title" className="caps">
          Exploration goals
        </h2>
        <GameButton variant="ghost" size="sm" iconOnly aria-label="Edit exploration goals" icon={<Pencil size={14} />} onClick={() => setEditing(true)} />
      </div>
      <GoalRow label="Today" value={game.dailyDistance} goal={game.dailyGoal} />
      <GoalRow label="Week" value={game.weeklyDistance} goal={game.weeklyGoal} />

      <GoalEditor open={editing} onClose={() => setEditing(false)} initialDaily={game.dailyGoal} initialWeekly={game.weeklyGoal} />
    </section>
  );
}
