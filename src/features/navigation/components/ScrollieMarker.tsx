import { Check } from "lucide-react";
import CreatureImage from "../../../components/CreatureImage";
import type { Creature } from "../../../types";

interface ScrollieMarkerProps {
  creature: Creature | null;
  name: string;
  done: boolean;
  selected: boolean;
  focused: boolean;
  active: boolean;
}

/**
 * A checkpoint on the map, showing the Scrollie waiting there. Tapping only
 * selects it — collecting needs a verified arrival.
 */
export default function ScrollieMarker({ creature, name, done, selected, focused, active }: ScrollieMarkerProps) {
  const state = done ? "done" : active ? "active" : selected ? "selected" : focused ? "focused" : "available";
  return (
    <button
      type="button"
      className={`scrollie-marker scrollie-marker--${state}`}
      data-rarity={creature?.rarity}
      aria-label={`${creature ? `${creature.name} at ` : ""}${name}${done ? ", collected" : ""}`}
    >
      {active && <span className="scrollie-marker__pulse" aria-hidden="true" />}
      <span className="scrollie-marker__art">
        {creature ? <CreatureImage src={creature.image} alt="" /> : null}
      </span>
      <span className="scrollie-marker__base" aria-hidden="true" />
      {done && (
        <span className="scrollie-marker__check" aria-hidden="true">
          <Check size={11} strokeWidth={3} />
        </span>
      )}
    </button>
  );
}
