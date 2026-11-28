import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import CreatureImage from "../../components/CreatureImage";
import ReelPassIcon from "../../components/ReelPassIcon";
import { useGame } from "../../hooks/useGame";
import { CREATURES, getOwnedQuantity, RARITY_LABELS } from "../../services/collectionService";
import type { Creature } from "../../types";
import "./scroll-book.css";

const PER_PAGE = 4;

export default function ScrollBook() {
  const { game } = useGame();
  const [params] = useSearchParams();
  const [page, setPage] = useState(0);
  const [turning, setTurning] = useState<"next" | "prev" | null>(null);
  const [selected, setSelected] = useState<Creature | null>(null);
  const pageCount = Math.max(1, Math.ceil(CREATURES.length / PER_PAGE));
  const entries = useMemo(() => CREATURES.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE), [page]);
  const discovered = CREATURES.filter((creature) => getOwnedQuantity(game.collection, creature.id) > 0).length;

  useEffect(() => {
    const requested = params.get("creature");
    if (!requested) return;
    const index = CREATURES.findIndex((creature) => creature.id === requested);
    const creature = index >= 0 ? CREATURES[index] : undefined;
    if (!creature || getOwnedQuantity(game.collection, creature.id) < 1) return;
    setPage(Math.floor(index / PER_PAGE));
    setSelected(creature);
  }, [params, game.collection]);

  function turn(direction: "next" | "prev") {
    const next = direction === "next" ? Math.min(pageCount - 1, page + 1) : Math.max(0, page - 1);
    if (next === page) return;
    setTurning(direction);
    window.setTimeout(() => {
      setPage(next);
      setSelected(null);
      setTurning(null);
    }, 280);
  }

  return (
    <section className="scroll-book" aria-label="Scroll Box">
      <header className="scroll-book__title">
        <p className="caps">Scroll Box</p>
        <h1>Discovery journal</h1>
        <p>
          {discovered} of {CREATURES.length || "—"} Scrollies found
        </p>
      </header>

      <div className="book">
        <div className="book__spine" aria-hidden="true" />
        <article className={turning ? `book__page book__page--left is-turning is-turning-${turning}` : "book__page book__page--left"}>
          <h2>Scrollies</h2>
          {CREATURES.length === 0 ? (
            <p>The dex is empty.</p>
          ) : (
            <ul className="book__grid">
              {entries.map((creature) => {
                const owned = getOwnedQuantity(game.collection, creature.id);
                const known = owned > 0;
                return (
                  <li key={creature.id}>
                    <button
                      type="button"
                      className={known ? "dex-card" : "dex-card is-hidden"}
                      onClick={() => known && setSelected(creature)}
                      disabled={!known}
                      aria-pressed={selected?.id === creature.id}
                    >
                      <CreatureImage src={creature.image} alt="" />
                      <span>{known ? creature.name : "???"}</span>
                      <small>{known ? `${RARITY_LABELS[creature.rarity]} · ×${owned}` : "Not discovered"}</small>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {selected && (
            <div className="book__detail" data-rarity={selected.rarity}>
              <strong>{selected.name}</strong>
              <span>
                {RARITY_LABELS[selected.rarity]}
                {selected.element ? ` · ${selected.element}` : ""}
              </span>
              {selected.description && <p>{selected.description}</p>}
            </div>
          )}
          <div className="book__pager">
            <button type="button" className="btn btn--sm" onClick={() => turn("prev")} disabled={page === 0} aria-label="Previous page">
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <span>
              Page {page + 1} / {pageCount}
            </span>
            <button type="button" className="btn btn--sm" onClick={() => turn("next")} disabled={page >= pageCount - 1} aria-label="Next page">
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        </article>

        <article className="book__page book__page--right">
          <h2>Scroll Passes</h2>
          <div className="pass-stack" aria-label={`${game.reelPasses} Scroll Passes`}>
            <ReelPassIcon size={72} />
            <strong>{game.reelPasses}</strong>
            <span>{game.reelPasses === 1 ? "pass left" : "passes left"}</span>
          </div>
          <p>Walking to a Scrollie unlocks one Reel. The Chrome extension spends that pass so you can scroll exactly one Instagram Reel, then Reels lock again.</p>
          <ul className="pass-notes">
            <li>One Scrollie spot unlocks one Reel.</li>
            <li>The same spot never unlocks a second Reel.</li>
            <li>Caught Scrollies stay in this book after a refresh.</li>
          </ul>
        </article>
      </div>
    </section>
  );
}
