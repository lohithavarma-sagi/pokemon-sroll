import { useId } from "react";

interface ReelPassIconProps {
  size?: number;
  className?: string;
}

/** Original ticket-style Reel Pass mark. */
export default function ReelPassIcon({ size = 24, className }: ReelPassIconProps) {
  const gradientId = `reelpass${useId().replace(/:/g, "")}`;
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFE08A" />
          <stop offset="1" stopColor="#F2A922" />
        </linearGradient>
      </defs>
      <path
        d="M8 10h32a4 4 0 0 1 4 4v5a5 5 0 0 0 0 10v5a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-5a5 5 0 0 0 0-10v-5a4 4 0 0 1 4-4Z"
        fill={`url(#${gradientId})`}
        stroke="#7A4F00"
        strokeWidth="2"
      />
      <path d="M32 12v24" stroke="#7A4F00" strokeWidth="2" strokeDasharray="3 3" opacity="0.6" />
      <path d="M15 17.5 25 24l-10 6.5Z" fill="#0B1426" />
    </svg>
  );
}
