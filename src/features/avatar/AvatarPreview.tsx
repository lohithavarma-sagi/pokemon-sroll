import type { AvatarConfig } from "../../types";
import { configToStudio } from "./avatarBridge";
import { TrainerStage } from "./TrainerStage";

export interface AvatarPreviewProps {
  avatar: AvatarConfig;
  /** Rendered height in pixels. Width follows the 2:3 artboard. */
  size?: number;
  className?: string;
}

export default function AvatarPreview({ avatar, size = 240, className }: AvatarPreviewProps) {
  return (
    <div
      className={className}
      style={{ position: "relative", width: Math.round((size * 2) / 3), height: size }}
      aria-label="Trainer"
    >
      <TrainerStage avatar={configToStudio(avatar)} />
    </div>
  );
}
