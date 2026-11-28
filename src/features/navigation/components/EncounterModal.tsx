import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { BookOpenText, Compass, RotateCw } from "lucide-react";
import CreatureImage from "../../../components/CreatureImage";
import ReelPassIcon from "../../../components/ReelPassIcon";
import { RARITY_LABELS } from "../../../services/collectionService";
import type { Creature } from "../../../types";

export type EncounterState =
  | { status: "claiming"; place: string }
  | { status: "awarded"; place: string; creature: Creature }
  | { status: "failed"; place: string; message: string; retry: () => void };

interface EncounterModalProps {
  encounter: EncounterState;
  onClose: () => void;
}

const REVEAL_DELAY_MS = 900;

/** Scrollie encounter: revealed only after the server-side claim succeeds. */
export default function EncounterModal({ encounter, onClose }: EncounterModalProps) {
  const [revealed, setRevealed] = useState(false);
  const primary = useRef<HTMLButtonElement>(null);
  const creatureId = encounter.status === "awarded" ? encounter.creature.id : null;

  useEffect(() => {
    if (!creatureId) {
      setRevealed(false);
      return;
    }
    const id = window.setTimeout(() => setRevealed(true), REVEAL_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [creatureId]);

  useEffect(() => {
    if (revealed || encounter.status === "failed") primary.current?.focus();
  }, [revealed, encounter.status]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && encounter.status !== "claiming") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [encounter.status, onClose]);

  const rarity = encounter.status === "awarded" ? encounter.creature.rarity : undefined;

  return createPortal(
    <div className="encounter" role="dialog" aria-modal="true" aria-labelledby="encounter-title" data-rarity={rarity}>
      <div className="encounter__panel">
        <span className="caps encounter__place">Checkpoint reached · {encounter.place}</span>

        {encounter.status === "failed" ? (
          <>
            <h2 id="encounter-title" className="encounter__title">Reward not claimed</h2>
            <p className="encounter__error">{encounter.message}</p>
            <div className="encounter__actions">
              <button ref={primary} type="button" className="btn btn--primary" onClick={encounter.retry}>
                <RotateCw size={16} aria-hidden="true" /> Try again
              </button>
              <button type="button" className="btn btn--ghost" onClick={onClose}>
                Close
              </button>
            </div>
          </>
        ) : encounter.status === "claiming" || !revealed ? (
          <>
            <div className="encounter__stage encounter__stage--searching" aria-hidden="true">
              <span className="encounter__ring" />
              <span className="encounter__ring encounter__ring--late" />
            </div>
            <h2 id="encounter-title" className="encounter__title">Something's here…</h2>
          </>
        ) : (
          <>
            <div className="encounter__stage encounter__stage--revealed">
              <span className="encounter__glow" aria-hidden="true" />
              <div className="encounter__art">
                <CreatureImage src={encounter.creature.image} alt={encounter.creature.name} eager />
              </div>
            </div>
            <span className="rarity-text encounter__rarity">{RARITY_LABELS[encounter.creature.rarity]}</span>
            <h2 id="encounter-title" className="encounter__title">{encounter.creature.name}</h2>
            <p className="encounter__reward">
              <ReelPassIcon size={18} /> +1 Reel Pass earned
            </p>
            <div className="encounter__actions">
              <button ref={primary} type="button" className="btn btn--primary" onClick={onClose}>
                <Compass size={16} aria-hidden="true" /> Keep exploring
              </button>
              <Link to={`/collection?creature=${encodeURIComponent(encounter.creature.id)}`} className="btn btn--secondary">
                <BookOpenText size={16} aria-hidden="true" /> Scrollie Dex
              </Link>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
