import AvatarPreview from "../features/avatar/AvatarPreview";
import type { AvatarConfig } from "../types";

interface TrainerPortraitProps {
  avatar: AvatarConfig;
  /** Edge length of the square frame in pixels. */
  size?: number;
  className?: string;
}

/**
 * Head-and-shoulders crop of the full trainer renderer, so any AvatarPreview
 * implementation works in small spaces like the navigation bar.
 */
export default function TrainerPortrait({ avatar, size = 40, className }: TrainerPortraitProps) {
  const renderHeight = Math.round(size * 2.4);
  return (
    <span className={["trainer-portrait", className].filter(Boolean).join(" ")} style={{ width: size, height: size }} aria-hidden="true">
      {/* Offsets centre the renderer's upper third (2:3 artboard) inside the frame. */}
      <span className="trainer-portrait__inner" style={{ left: Math.round(size * -0.3), top: Math.round(size * -0.14) }}>
        <AvatarPreview avatar={avatar} size={renderHeight} />
      </span>
    </span>
  );
}
