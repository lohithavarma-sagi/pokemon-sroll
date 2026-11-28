import "maplibre-gl/dist/maplibre-gl.css";
import { MapPage } from "../features/map/MapPage";
import "./explore.css";

/** Explore World. Tracking, the trainer, and Scrollie catches share one map. */
export default function Explore() {
  return (
    <section className="explore bleed" aria-label="Explore World">
      <h1 className="sr-only">Explore World</h1>
      <div className="explore-map">
        <MapPage />
      </div>
    </section>
  );
}
