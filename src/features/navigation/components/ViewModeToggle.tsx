import { Map, Navigation, PersonStanding } from "lucide-react";
import type { ViewMode } from "../types";

const MODES: { id: ViewMode; label: string; icon: typeof Map }[] = [
  { id: "overhead", label: "Map", icon: Map },
  { id: "third", label: "Trainer", icon: PersonStanding },
  { id: "first", label: "Navigate", icon: Navigation },
];

interface ViewModeToggleProps {
  value: ViewMode;
  onChange: (mode: ViewMode) => void;
}

export default function ViewModeToggle({ value, onChange }: ViewModeToggleProps) {
  return (
    <div className="view-toggle" role="radiogroup" aria-label="Map view">
      {MODES.map((mode) => (
        <button
          key={mode.id}
          type="button"
          role="radio"
          aria-checked={value === mode.id}
          aria-label={mode.label}
          className={value === mode.id ? "view-toggle__btn is-active" : "view-toggle__btn"}
          onClick={() => onChange(mode.id)}
          title={mode.id === "overhead" ? "Overhead map" : mode.id === "third" ? "Third-person view" : "First-person navigation view"}
        >
          <mode.icon size={16} aria-hidden="true" />
          <span>{mode.label}</span>
        </button>
      ))}
    </div>
  );
}
