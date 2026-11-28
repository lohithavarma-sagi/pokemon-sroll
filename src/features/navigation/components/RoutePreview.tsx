import { Footprints, Navigation, RotateCw } from "lucide-react";
import type { Destination, LatLng } from "../../map/types";
import { startVisit } from "../../../shared/storage/visitStore";
import CreatureImage from "../../../components/CreatureImage";
import { RARITY_LABELS } from "../../../services/collectionService";
import { scrollieForCheckpoint } from "../scrollieAssignment";
import { bearingBetween, formatMeters } from "../routeMath";
import type { WalkingRoute } from "../routing";

const COMPASS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];

interface RoutePreviewProps {
  destination: Destination;
  route: WalkingRoute | null;
  status: "idle" | "loading" | "ready" | "error";
  error: string | null;
  origin: LatLng | null;
  onRetry: () => void;
  /** Demo mode only: walk the route automatically, without moving. */
  onDemoWalk?: () => void;
}

/** Walking route summary for the selected checkpoint, with the Start Navigation action. */
export default function RoutePreview({ destination, route, status, error, origin, onRetry, onDemoWalk }: RoutePreviewProps) {
  const direction = origin ? COMPASS[Math.round(bearingBetween(origin, destination.location) / 45) % 8] : null;
  const scrollie = scrollieForCheckpoint(destination.id);
  return (
    <section className="route-preview" aria-label="Walking route">
      <span className="caps">Walking route</span>
      {scrollie ? (
        <div className="route-preview__scrollie" data-rarity={scrollie.rarity}>
          <div className="route-preview__scrollie-art">
            <CreatureImage src={scrollie.image} alt="" />
          </div>
          <div>
            <strong className="route-preview__name">{scrollie.name}</strong>
            <span className="rarity-text">{RARITY_LABELS[scrollie.rarity]}</span>
            <p className="route-preview__facts">at {destination.name}</p>
          </div>
        </div>
      ) : (
        <strong className="route-preview__name">{destination.name}</strong>
      )}
      {status === "ready" && route ? (
        <p className="route-preview__facts">
          <span className="num">{formatMeters(route.distanceM)}</span> · ~{Math.max(1, Math.round(route.durationS / 60))} min walk
          {direction && <> · heading {direction}</>}
        </p>
      ) : status === "error" ? (
        <p className="route-preview__error">
          {error ?? "Route unavailable."}{" "}
          <button type="button" className="link-btn" onClick={onRetry}>
            <RotateCw size={12} aria-hidden="true" /> Retry
          </button>
        </p>
      ) : (
        <p className="route-preview__facts muted">Finding a walking route…</p>
      )}
      <button
        type="button"
        className="btn btn--primary btn--block"
        disabled={status !== "ready" || !route}
        onClick={() => startVisit(destination)}
      >
        <Navigation size={16} aria-hidden="true" /> Start navigation
      </button>
      {onDemoWalk && (
        <button type="button" className="btn btn--gold btn--block" disabled={status !== "ready" || !route} onClick={onDemoWalk}>
          <Footprints size={16} aria-hidden="true" /> Demo walk
        </button>
      )}
      {onDemoWalk && <p className="route-preview__demo">Demo walk follows this real route for you. Demo data only.</p>}
    </section>
  );
}
