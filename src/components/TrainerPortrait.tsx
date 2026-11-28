import Trainer3D from "../features/avatar/Trainer3D";
import type { AvatarConfig } from "../types";

interface TrainerPortraitProps {
  avatar: AvatarConfig;
  /** Edge length of the square frame in pixels. */
  size?: number;
  className?: string;
}

/** Head-and-shoulders view of the trainer for small spaces (navigation, nameplate). */
export default function TrainerPortrait({ avatar, size = 40, className }: TrainerPortraitProps) {
  return (
    <span className={["trainer-portrait", className].filter(Boolean).join(" ")} style={{ width: size, height: size }} aria-hidden="true">
      <Trainer3D avatar={avatar} framing="face" />
    </span>
  );
}
