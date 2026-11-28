import { useState } from "react";
import { Link } from "react-router-dom";
import CreatureImage from "../../../components/CreatureImage";
import ReelPassIcon from "../../../components/ReelPassIcon";
import type { Creature } from "../../../types";
import "./catch-book.css";

type Phase = "mystery" | "revealed" | "caught" | "short" | "away";

interface CatchBookProps {
  creature: Creature;
  passes: number;
  reelUnlocked: boolean;
  place: string;
  onCatch: () => Promise<void>;
  onClose: () => void;
}

export function CatchBook({ creature, passes, reelUnlocked, place, onCatch, onClose }: CatchBookProps) {
  const [phase, setPhase] = useState<Phase>("mystery");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reveal() {
    setPhase("revealed");
  }

  async function collect() {
    setBusy(true);
    setError(null);
    try {
      await onCatch();
      setPhase("caught");
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "The catch didn't go through.";
      if (message.toLowerCase().includes("pass")) setPhase("short");
      else if (message.toLowerCase().includes("close") || message.toLowerCase().includes("far")) setPhase("away");
      else setError(message);
    } finally {
      setBusy(false);
    }
  }

  const shown = phase === "revealed" || phase === "caught" || phase === "short";

  return (
    <div className="catch-backdrop" role="dialog" aria-modal="true" aria-labelledby="catch-title">
      <div className={phase === "caught" ? "catch-book is-caught" : "catch-book"}>
        <p className="caps">Scroll Box</p>
        <h2 id="catch-title">{phase === "caught" ? `${creature.name} joined your book` : "A Scrollie is here"}</h2>
        <p className="muted">{place}</p>
        <div className={shown ? "catch-art is-shown" : "catch-art"}>
          <CreatureImage src={creature.image} alt={shown ? creature.name : ""} eager />
        </div>
        <p className="catch-name">{shown ? creature.name : "???"}</p>
        <div className="catch-pass">
          <ReelPassIcon size={36} />
          <span>
            {reelUnlocked
              ? "This walk unlocked 1 Reel. The extension lets you scroll one Instagram Reel, then it locks."
              : `${passes} Reel ${passes === 1 ? "Pass" : "Passes"} saved for the extension.`}
          </span>
        </div>
        {error && <p className="catch-error">{error}</p>}
        {phase === "away" && <p className="catch-error">You walked out of range. Get closer and try again.</p>}
        {phase === "short" && <p className="catch-error">You need a Scroll Pass. Nothing was spent.</p>}
        <div className="catch-actions">
          {phase === "mystery" && (
            <button type="button" className="btn btn--primary" onClick={reveal}>
              Open the scroll
            </button>
          )}
          {(phase === "revealed" || phase === "short" || phase === "away") && (
            <button type="button" className="btn btn--primary" onClick={() => void collect()} disabled={busy}>
              {busy ? "Catching…" : "Keep this Scrollie"}
            </button>
          )}
          {phase === "caught" && (
            <Link className="btn btn--primary" to={`/collection?creature=${encodeURIComponent(creature.id)}`}>
              See it in the book
            </Link>
          )}
          <button type="button" className="btn" onClick={onClose}>
            {phase === "caught" ? "Keep walking" : "Not now"}
          </button>
        </div>
      </div>
    </div>
  );
}
