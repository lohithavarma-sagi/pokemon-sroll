import type { CSSProperties } from "react";
import type { AvatarConfig } from "../../types";
import { layersFor, type View } from "./aubrey/avatar";
import { toTrainerAvatar } from "./trainerAvatar";
import "./trainer-figure.css";

export interface TrainerFigureProps {
  avatar: AvatarConfig;
  view?: View;
  /** Mirror horizontally (the side artwork faces left). */
  flip?: boolean;
  /** Walking state: a restrained bob until animation frames exist. */
  moving?: boolean;
  /**
   * Optional walk-cycle frames per view, for when Trainer Studio provides them.
   * When present and moving, frames replace the bob effect.
   */
  walkFrames?: Partial<Record<View, string[]>>;
  className?: string;
  style?: CSSProperties;
}

/** Trainer Studio's layered 2D artwork, stacked in the order its layer model defines. */
export default function TrainerFigure({ avatar, view = "front", flip, moving, walkFrames, className, style }: TrainerFigureProps) {
  const frames = moving ? walkFrames?.[view] : undefined;
  const layers = layersFor(toTrainerAvatar(avatar), view);
  return (
    <div
      className={["trainer-figure", moving && !frames && "trainer-figure--bob", className].filter(Boolean).join(" ")}
      style={style}
      role="img"
      aria-label="Trainer"
    >
      <div className="trainer-figure__stack" style={flip ? { transform: "scaleX(-1)" } : undefined}>
        {frames?.length ? (
          <img className="trainer-figure__frames" src={frames[0]} alt="" draggable={false} />
        ) : (
          layers.map((layer) => <img key={layer.key} src={layer.src} alt="" draggable={false} decoding="async" />)
        )}
      </div>
    </div>
  );
}
