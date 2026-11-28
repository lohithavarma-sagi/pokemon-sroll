import { useEffect, useState, type FormEvent } from "react";
import { Flag } from "lucide-react";
import GameButton from "../../components/GameButton";
import Modal from "../../components/Modal";
import { config } from "../../config";
import { useGame } from "../../hooks/useGame";
import { parseKilometres, validateGoals, type GoalErrors } from "../../services/walkingService";

interface GoalEditorProps {
  open: boolean;
  onClose: () => void;
  initialDaily: number;
  initialWeekly: number;
}

export default function GoalEditor({ open, onClose, initialDaily, initialWeekly }: GoalEditorProps) {
  const { updateGoals } = useGame();
  const [daily, setDaily] = useState("");
  const [weekly, setWeekly] = useState("");
  const [errors, setErrors] = useState<GoalErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Reset the form each time the editor opens.
  useEffect(() => {
    if (!open) return;
    setDaily(String(initialDaily));
    setWeekly(String(initialWeekly));
    setErrors({});
    setSubmitted(false);
    setSaveError(null);
  }, [open, initialDaily, initialWeekly]);

  const check = (dailyInput: string, weeklyInput: string) =>
    validateGoals(parseKilometres(dailyInput), parseKilometres(weeklyInput));

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    setSubmitted(true);
    const found = check(daily, weekly);
    setErrors(found);
    if (found.daily || found.weekly) return;

    setSaving(true);
    setSaveError(null);
    try {
      await updateGoals(parseKilometres(daily)!, parseKilometres(weekly)!);
      onClose();
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Your goals couldn't be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const onChange = (field: "daily" | "weekly", value: string) => {
    const nextDaily = field === "daily" ? value : daily;
    const nextWeekly = field === "weekly" ? value : weekly;
    if (field === "daily") setDaily(value);
    else setWeekly(value);
    if (submitted) setErrors(check(nextDaily, nextWeekly));
  };

  const { maxDailyKm, maxWeeklyKm } = config.goalLimits;

  return (
    <Modal
      open={open}
      onClose={onClose}
      dismissible={!saving}
      label="Exploration Goals"
      title="Set your adventure pace"
      description="Pick distances that feel good for you. Goals are personal — they never change your rewards."
    >
      <form className="goal-form" onSubmit={onSubmit} noValidate>
        <div className="field">
          <label className="field__label" htmlFor="goal-daily">
            Daily goal
          </label>
          <div className="field__control" data-invalid={Boolean(errors.daily)}>
            <input
              id="goal-daily"
              className="field__input"
              inputMode="decimal"
              autoComplete="off"
              value={daily}
              onChange={(event) => onChange("daily", event.target.value)}
              aria-invalid={Boolean(errors.daily)}
              aria-describedby={errors.daily ? "goal-daily-error" : "goal-daily-hint"}
              data-autofocus
            />
            <span className="field__suffix">km</span>
          </div>
          {errors.daily ? (
            <p className="field__error" id="goal-daily-error">
              {errors.daily}
            </p>
          ) : (
            <p className="field__hint" id="goal-daily-hint">
              Up to {maxDailyKm} km. Decimals are fine.
            </p>
          )}
        </div>

        <div className="field">
          <label className="field__label" htmlFor="goal-weekly">
            Weekly goal
          </label>
          <div className="field__control" data-invalid={Boolean(errors.weekly)}>
            <input
              id="goal-weekly"
              className="field__input"
              inputMode="decimal"
              autoComplete="off"
              value={weekly}
              onChange={(event) => onChange("weekly", event.target.value)}
              aria-invalid={Boolean(errors.weekly)}
              aria-describedby={errors.weekly ? "goal-weekly-error" : "goal-weekly-hint"}
            />
            <span className="field__suffix">km</span>
          </div>
          {errors.weekly ? (
            <p className="field__error" id="goal-weekly-error">
              {errors.weekly}
            </p>
          ) : (
            <p className="field__hint" id="goal-weekly-hint">
              Up to {maxWeeklyKm} km. Weeks start on Monday.
            </p>
          )}
        </div>

        {saveError && (
          <p className="banner" role="alert">
            {saveError}
          </p>
        )}

        <div className="modal__footer">
          <GameButton variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </GameButton>
          <GameButton type="submit" variant="primary" icon={<Flag size={16} aria-hidden="true" />} loading={saving}>
            Save goals
          </GameButton>
        </div>
      </form>
    </Modal>
  );
}
