import { useState } from "react";
import { Check, Pencil, Route } from "lucide-react";
import GameButton from "../../components/GameButton";
import GamePanel from "../../components/GamePanel";
import PanelHeader from "../../components/PanelHeader";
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
  color: string;
}

function GoalRow({ label, value, goal, color }: GoalRowProps) {
  const percent = progressPercent(value, goal);
  const reached = goal > 0 && value >= goal;
  return (
    <div className="goal-row">
      <div className="goal-row__top">
        <span className="goal-row__label">{label}</span>
        <span className="goal-row__value">
          <strong>{formatKm(value)}</strong> / {formatKm(goal)} km
          {reached && (
            <span className="goal-row__reached">
              <Check size={13} aria-hidden="true" /> Reached
            </span>
          )}
        </span>
      </div>
      <ProgressBar
        percent={percent}
        color={color}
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
    <GamePanel className="goals" accent="green" aria-labelledby="goals-title">
      <PanelHeader
        label="Personal objectives"
        labelTone="muted"
        title="Exploration Goals"
        titleId="goals-title"
        action={
          <GameButton size="sm" icon={<Pencil size={14} aria-hidden="true" />} onClick={() => setEditing(true)}>
            Edit goals
          </GameButton>
        }
      />
      <div className="goals__rows">
        <GoalRow label="Today" value={game.dailyDistance} goal={game.dailyGoal} color="var(--color-green)" />
        <GoalRow label="This week" value={game.weeklyDistance} goal={game.weeklyGoal} color="var(--color-cyan)" />
      </div>
      <footer className="goals__footer">
        <span className="goals__total">
          <Route size={16} aria-hidden="true" />
          <span>
            Total explored <strong>{formatKm(game.totalDistance)} km</strong>
          </span>
        </span>
        <span className="goals__note">Just for you. Goals never affect rewards.</span>
      </footer>

      <GoalEditor
        open={editing}
        onClose={() => setEditing(false)}
        initialDaily={game.dailyGoal}
        initialWeekly={game.weeklyGoal}
      />
    </GamePanel>
  );
}
