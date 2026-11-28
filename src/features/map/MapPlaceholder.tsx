import { useState } from "react";
import { House, Sparkles } from "lucide-react";
import CreatureImage from "../../components/CreatureImage";
import GameButton from "../../components/GameButton";
import IntegrationPlaceholder from "../../components/IntegrationPlaceholder";
import { useGame } from "../../hooks/useGame";
import { RARITY_LABELS } from "../../services/collectionService";
import type { Creature } from "../../types";

/**
 * Stand-in for the Explore World map module. Replace the import in
 * src/pages/Explore.tsx with the real map page when it is ready.
 */
export default function MapPlaceholder() {
  const { isDemo, completeDestination } = useGame();
  const [result, setResult] = useState<Creature | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Demo only: exercises the shared reward flow end-to-end without a real location.
  const simulateVisit = async () => {
    setBusy(true);
    setError(null);
    try {
      const creature = await completeDestination("demo-discovery-point", 0, 0, 10);
      setResult(creature);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The demo visit failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <IntegrationPlaceholder
      label="Explore World"
      title="The live map is on its way"
      description="Real Discovery Points, walking routes and arrival check-ins will appear here once the map module is connected."
      modulePath="src/features/map/"
      art={<img className="placeholder__cover" src="/assets/environments/explore-preview.svg" alt="" />}
    >
      <div className="placeholder__actions">
        {isDemo && (
          <GameButton variant="primary" icon={<Sparkles size={16} aria-hidden="true" />} loading={busy} onClick={simulateVisit}>
            Simulate a visit (demo)
          </GameButton>
        )}
        <GameButton to="/" icon={<House size={16} aria-hidden="true" />}>
          Back to HQ
        </GameButton>
      </div>
      {error && (
        <p className="banner" role="alert">
          {error}
        </p>
      )}
      {result && (
        <div className="placeholder__result" data-rarity={result.rarity} role="status">
          <div className="placeholder__result-art">
            <CreatureImage src={result.image} alt={result.name} eager />
          </div>
          <div>
            <span className="rarity-text">{RARITY_LABELS[result.rarity]}</span>
            <strong>{result.name} joined your Dex</strong>
            <p>+1 demo Reel Pass. Check Adventure HQ to see it update.</p>
          </div>
        </div>
      )}
    </IntegrationPlaceholder>
  );
}
