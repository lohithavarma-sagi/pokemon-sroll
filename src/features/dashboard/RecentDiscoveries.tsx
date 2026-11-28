import { Link } from "react-router-dom";
import { ChevronRight, Lock } from "lucide-react";
import CreatureImage from "../../components/CreatureImage";
import ProgressBar from "../../components/ProgressBar";
import { getCollectionCompletion, getRecentDiscoveries, RARITY_LABELS } from "../../services/collectionService";
import type { OwnedCreature } from "../../types";

interface RecentDiscoveriesProps {
  collection: OwnedCreature[];
}

const SLOT_COUNT = 8;

/** Inventory strip of the most recently discovered Scrollies, padded with empty slots. */
export default function RecentDiscoveries({ collection }: RecentDiscoveriesProps) {
  const recent = getRecentDiscoveries(collection, SLOT_COUNT);
  const { discovered, total, percent } = getCollectionCompletion(collection);
  const emptySlots = Math.max(0, SLOT_COUNT - recent.length);

  return (
    <section className="inventory" aria-labelledby="inventory-title">
      <header className="inventory__header">
        <div className="inventory__title">
          <span className="caps">Inventory</span>
          <h2 id="inventory-title">Recent Scrollies</h2>
        </div>
        <div className="inventory__progress">
          <span className="inventory__count">
            <span className="num">{discovered}</span> / {total > 0 ? total : "—"} discovered
          </span>
          <ProgressBar percent={percent} color="var(--color-teal)" label="Scrollie Dex completion" valueText={`${discovered} of ${total}`} />
        </div>
        <Link to="/collection" className="text-link">
          Scrollie Dex <ChevronRight size={16} aria-hidden="true" />
        </Link>
      </header>

      <ul className="inventory__grid">
        {recent.map(({ creature, owned }) => (
          <li key={owned.creatureId}>
            <Link
              to={`/collection?creature=${encodeURIComponent(creature.id)}`}
              className="slot"
              data-rarity={creature.rarity}
              aria-label={`${creature.name}, ${RARITY_LABELS[creature.rarity]}${owned.quantity > 1 ? `, ${owned.quantity} owned` : ""}`}
            >
              <div className="slot__art">
                <CreatureImage src={creature.image} alt="" />
              </div>
              <div className="slot__meta">
                <span className="slot__name">{creature.name}</span>
                <span className="rarity-text">{RARITY_LABELS[creature.rarity]}</span>
              </div>
              {owned.quantity > 1 && <span className="slot__qty num">×{owned.quantity}</span>}
            </Link>
          </li>
        ))}
        {Array.from({ length: emptySlots }, (_, index) => (
          <li key={`empty-${index}`} aria-hidden="true">
            <div className="slot slot--empty">
              <div className="slot__art">
                <Lock size={16} />
              </div>
              <div className="slot__meta">
                <span className="slot__name">—</span>
              </div>
            </div>
          </li>
        ))}
      </ul>

      {recent.length === 0 && <p className="inventory__note">No Scrollies yet. Visit a place on the map to find your first.</p>}
    </section>
  );
}
