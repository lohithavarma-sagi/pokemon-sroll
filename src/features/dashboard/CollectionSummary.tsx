import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import GamePanel from "../../components/GamePanel";
import { CREATURES, getCollectionCompletion, RARITY_LABELS } from "../../services/collectionService";
import type { OwnedCreature, Rarity } from "../../types";

interface CollectionSummaryProps {
  collection: OwnedCreature[];
}

const RARITY_ORDER: Rarity[] = ["common", "uncommon", "rare", "epic", "legendary"];

export default function CollectionSummary({ collection }: CollectionSummaryProps) {
  const { discovered, total, percent } = getCollectionCompletion(collection);
  const ownedIds = new Set(collection.filter((record) => record.quantity > 0).map((record) => record.creatureId));

  return (
    <GamePanel className="dex-summary" aria-labelledby="dex-summary-title">
      <header className="dex-summary__header">
        <span className="game-label">Creature Dex</span>
        <Link to="/collection" className="text-link">
          Open Dex <ChevronRight size={16} aria-hidden="true" />
        </Link>
      </header>

      <h2 id="dex-summary-title" className="dex-summary__count">
        <span className="stat-number">{discovered}</span>
        <span className="dex-summary__total"> / {total}</span>
        <span className="dex-summary__word">discovered</span>
      </h2>

      <div
        className="dex-slots"
        role="progressbar"
        aria-label="Creature Dex completion"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={`${discovered} of ${total} creatures discovered`}
      >
        {CREATURES.map((creature) => (
          <span
            key={creature.id}
            className={`dex-slots__slot${ownedIds.has(creature.id) ? " is-found" : ""}`}
            data-rarity={creature.rarity}
          />
        ))}
      </div>
      <p className="dex-summary__percent">
        <strong>{percent}%</strong> of known creatures found
      </p>

      <ul className="dex-rarities">
        {RARITY_ORDER.map((rarity) => {
          const ofRarity = CREATURES.filter((creature) => creature.rarity === rarity);
          if (ofRarity.length === 0) return null;
          const found = ofRarity.filter((creature) => ownedIds.has(creature.id)).length;
          return (
            <li key={rarity} data-rarity={rarity}>
              <span className="dex-rarities__dot" aria-hidden="true" />
              <span className="dex-rarities__name">{RARITY_LABELS[rarity]}</span>
              <span className="dex-rarities__value">
                {found}/{ofRarity.length}
              </span>
            </li>
          );
        })}
      </ul>
    </GamePanel>
  );
}
