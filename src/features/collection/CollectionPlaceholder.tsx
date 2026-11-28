import { useSearchParams } from "react-router-dom";
import { House, Map } from "lucide-react";
import CreatureImage from "../../components/CreatureImage";
import GameButton from "../../components/GameButton";
import IntegrationPlaceholder from "../../components/IntegrationPlaceholder";
import { useGame } from "../../hooks/useGame";
import { getCollectionCompletion, getCreatureById, getOwnedQuantity, RARITY_LABELS } from "../../services/collectionService";

/**
 * Stand-in for the Creature Dex module. Replace the import in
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
      label="Creature Dex"
      title={`${discovered} of ${total} creatures discovered`}
      description="Your full collection, creature details and encounter history will appear here once the Creature Dex module is connected."
      modulePath="src/features/collection/"
      art={
        selected ? (
          <div className="placeholder__creature" data-rarity={selected.rarity}>
            <CreatureImage src={selected.image} alt="" eager />
          </div>
        ) : (
          <img className="placeholder__cover" src="/assets/environments/adventure-landscape.svg" alt="" />
        )
      }
    >
      {selected && (
        <div className="placeholder__result" data-rarity={selected.rarity}>
          <div>
            <span className="rarity-text">
              {RARITY_LABELS[selected.rarity]} · {selected.element}
            </span>
            <strong>{selected.name}</strong>
            <p>{selected.description}</p>
            <p>{owned > 0 ? `Owned: ${owned}` : "Not discovered yet"}</p>
          </div>
        </div>
      )}
      <div className="placeholder__actions">
        <GameButton to="/explore" variant="primary" icon={<Map size={16} aria-hidden="true" />}>
          Find more creatures
        </GameButton>
        <GameButton to="/" icon={<House size={16} aria-hidden="true" />}>
          Back to HQ
        </GameButton>
      </div>
    </IntegrationPlaceholder>
  );
}
