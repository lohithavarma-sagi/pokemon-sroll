import type { AvatarConfig } from "../../types";

/**
 * Placeholder trainer renderer. It draws no character — only a reserved
 * 2:3 artwork slot. Trainer Studio's final AvatarPreview replaces this file
 * and must keep the same props and default export.
 *
 * Layout expectation for the real renderer: full-body trainer on a 2:3
 * artboard, head in the upper third (the circular/square portrait crop in
 * TrainerPortrait frames that area).
 */
export interface AvatarPreviewProps {
  avatar: AvatarConfig;
  /** Rendered height in pixels. Width follows the 2:3 artboard. */
  size?: number;
  className?: string;
}

const LINE = "rgba(244, 246, 242, 0.55)";
const FAINT = "rgba(244, 246, 242, 0.22)";

export default function AvatarPreview({ size = 240, className }: AvatarPreviewProps) {
  const showCaption = size >= 160;
  return (
    <svg
      className={className}
      width={(size * 2) / 3}
      height={size}
      viewBox="0 0 200 300"
      role="img"
      aria-label="Trainer artwork slot"
    >
      {/* Faint backing so the reserved area reads against busy backgrounds. */}
      <rect x="4" y="4" width="192" height="292" fill="rgba(18, 25, 30, 0.16)" />
      {/* Corner brackets mark the artboard without filling it. */}
      <g fill="none" stroke={LINE} strokeWidth="2.5" strokeLinecap="square">
        <path d="M4 26 V4 H26" />
        <path d="M174 4 H196 V26" />
        <path d="M196 274 V296 H174" />
        <path d="M26 296 H4 V274" />
      </g>
      {/* Generic person glyph (UI icon, not a character design). */}
      <g fill="none" stroke={FAINT} strokeWidth="3">
        <circle cx="100" cy="86" r="28" />
        <path d="M52 172 C56 136 76 122 100 122 C124 122 144 136 148 172" />
      </g>
      {showCaption && (
        <text
          x="100"
          y="262"
          textAnchor="middle"
          fill={LINE}
          fontFamily="'Barlow Condensed', 'Arial Narrow', sans-serif"
          fontSize="15"
          fontWeight="600"
          letterSpacing="2"
        >
          TRAINER ARTWORK
        </text>
      )}
    </svg>
  );
}
