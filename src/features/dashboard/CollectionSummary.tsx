import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import ProgressBar from "../../components/ProgressBar";
import { getCollectionCompletion } from "../../services/collectionService";
import type { OwnedCreature } from "../../types";

interface CollectionSummaryProps {
  collection: OwnedCreature[];
}

/** Compact Scrollie Dex progress, counted by unique Scrollies. */
export default function CollectionSummary({ collection }: CollectionSummaryProps) {
  const { discovered, total, percent } = getCollectionCompletion(collection);

  return (
    <Link to="/collection" className="hud dock-card" aria-label={`Scrollie Dex: ${discovered} of ${total} discovered`}>
      <div className="dock-card__top">
        <span className="caps">Scrollie Dex</span>
        <ChevronRight size={16} aria-hidden="true" className="dock-card__chevron" />
      </div>
      <div className="dock-card__value">
        <span className="num">{discovered}</span>
        <span className="dock-card__of">/ {total > 0 ? total : "—"}</span>
        {total === 0 && <span className="dock-card__note">Catalogue pending</span>}
      </div>
      <ProgressBar percent={percent} color="var(--color-teal)" label="Scrollie Dex completion" valueText={`${discovered} of ${total}`} />
    </Link>
  );
}
