import { useState } from "react";
import { FlaskConical, House } from "lucide-react";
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
      setResult(await completeDestination("demo-discovery-point", 0, 0, 10));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The demo visit failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <IntegrationPlaceholder
      label="Explore World"
      title="Live map"
      description="Nearby places, walking routes and arrival check-ins appear here once the map module is connected."
      modulePath="src/features/map/"
    >
      <div className="placeholder__actions">
        {isDemo && (
          <GameButton variant="primary" icon={<FlaskConical size={16} aria-hidden="true" />} loading={busy} onClick={simulateVisit}>
            Simulate visit
          </GameButton>
        )}
        <GameButton to="/" icon={<House size={16} aria-hidden="true" />}>
          HQ
        </GameButton>
      </div>
      {error && (
        <p className="banner" role="alert">
          {error}
        </p>
      )}
      {result && (
        <div className="placeholder__result" data-rarity={result.rarity} role="status">
          <span className="rarity-text">{RARITY_LABELS[result.rarity]}</span>
          <strong>{result.name}</strong>
          <p>Added to your Dex · +1 Reel Pass (demo)</p>
        </div>
      )}
    </IntegrationPlaceholder>
  );
}
