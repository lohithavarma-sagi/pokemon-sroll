import type { AvatarConfig } from "../../types";
import Trainer3D from "./Trainer3D";

/**
 * Trainer renderer used across the app (world stage, Trainer Studio preview).
 * Draws Trainer Studio's 3D trainer. Keeps the shared props contract.
 */
export interface AvatarPreviewProps {
  avatar: AvatarConfig;
  /** Rendered height in pixels. Width follows the 2:3 artboard. */
  size?: number;
  className?: string;
}

export default function AvatarPreview({ avatar, size = 240, className }: AvatarPreviewProps) {
  return (
    <div className={className} style={{ width: (size * 2) / 3, height: size }}>
      <Trainer3D avatar={avatar} framing="portrait" />
    </div>
  );
}
