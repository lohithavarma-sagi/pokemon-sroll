import { ChevronRight, Map, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import CreatureImage from "../../components/CreatureImage";
import EmptyState from "../../components/EmptyState";
import GameButton from "../../components/GameButton";
import GamePanel from "../../components/GamePanel";
import PanelHeader from "../../components/PanelHeader";
import { getRecentDiscoveries, RARITY_LABELS } from "../../services/collectionService";
import type { OwnedCreature } from "../../types";

interface RecentDiscoveriesProps {
  collection: OwnedCreature[];
}

export default function RecentDiscoveries({ collection }: RecentDiscoveriesProps) {
  const recent = getRecentDiscoveries(collection, 4);

  return (
    <GamePanel className="discoveries" aria-labelledby="discoveries-title">
      <PanelHeader
        label="Collection"
        title="Recent Discoveries"
        titleId="discoveries-title"
        action={
          recent.length > 0 && (
            <Link to="/collection" className="text-link">
              View all <ChevronRight size={16} aria-hidden="true" />
            </Link>
          )
        }
      />

      {recent.length === 0 ? (
        <EmptyState
          icon={<Sparkles size={26} />}
          title="Your Creature Dex is waiting"
          message="Visit your first Discovery Point to meet a creature and earn a Reel Pass."
          action={
            <GameButton to="/explore" variant="primary" icon={<Map size={16} aria-hidden="true" />}>
              Start exploring
            </GameButton>
          }
        />
      ) : (
        <ul className="creature-grid">
          {recent.map(({ creature, owned }, index) => (
            <li key={owned.creatureId}>
              <Link
                to={`/collection?creature=${encodeURIComponent(creature.id)}`}
                className="creature-card"
                data-rarity={creature.rarity}
                aria-label={`${creature.name}, ${RARITY_LABELS[creature.rarity]} ${creature.element} creature${
                  owned.quantity > 1 ? `, ${owned.quantity} owned` : ""
                }`}
              >
                {owned.quantity > 1 && <span className="creature-card__qty">×{owned.quantity}</span>}
                <div className="creature-card__art" style={{ animationDelay: `${index * -1.1}s` }}>
                  <CreatureImage src={creature.image} alt="" />
                </div>
                <div className="creature-card__info">
                  <h3 className="creature-card__name">{creature.name}</h3>
                  <div className="creature-card__meta">
                    <span className="creature-card__element">{creature.element}</span>
                    <span className="rarity-text">{RARITY_LABELS[creature.rarity]}</span>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </GamePanel>
  );
}
