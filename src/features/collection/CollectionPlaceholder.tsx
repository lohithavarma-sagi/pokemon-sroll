import { useSearchParams } from "react-router-dom";
import { House, Map } from "lucide-react";
import CreatureImage from "../../components/CreatureImage";
import GameButton from "../../components/GameButton";
import IntegrationPlaceholder from "../../components/IntegrationPlaceholder";
import { useGame } from "../../hooks/useGame";
import { getCollectionCompletion, getCreatureById, getOwnedQuantity, RARITY_LABELS } from "../../services/collectionService";

/**
 * Stand-in for the Scrollie Dex module. Replace the import in
 * src/pages/Collection.tsx with the real collection page when it is ready.
 * Supports ?creature=<id> so dashboard links already deep-link correctly.
 */
export default function CollectionPlaceholder() {
  const { game } = useGame();
  const [params] = useSearchParams();
  const { discovered, total } = getCollectionCompletion(game.collection);
  const selectedId = params.get("creature");
  const selected = selectedId ? getCreatureById(selectedId) : undefined;
  const owned = selected ? getOwnedQuantity(game.collection, selected.id) : 0;

  return (
    <IntegrationPlaceholder
      label="Scrollie Dex"
      title={`${discovered} / ${total > 0 ? total : "—"} discovered`}
      description="The full collection, Scrollie details and encounter history appear here once the Scrollie Dex module is connected."
      modulePath="src/features/collection/"
      art={
        selected && (
          <div className="placeholder__creature" data-rarity={selected.rarity}>
            <CreatureImage src={selected.image} alt="" eager />
          </div>
        )
      }
    >
      {selected && (
        <div className="placeholder__result" data-rarity={selected.rarity}>
          <span className="rarity-text">
            {RARITY_LABELS[selected.rarity]}
            {selected.element && ` · ${selected.element}`}
          </span>
          <strong>{selected.name}</strong>
          {selected.description && <p>{selected.description}</p>}
          <p>{owned > 0 ? `Owned ×${owned}` : "Not discovered"}</p>
        </div>
      )}
      <div className="placeholder__actions">
        <GameButton to="/explore" variant="primary" icon={<Map size={16} aria-hidden="true" />}>
          Explore
        </GameButton>
        <GameButton to="/" icon={<House size={16} aria-hidden="true" />}>
          HQ
        </GameButton>
      </div>
    </IntegrationPlaceholder>
  );
}
