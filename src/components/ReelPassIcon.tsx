interface ReelPassIconProps {
  size?: number;
  className?: string;
}

/** Flat ticket glyph used for the Reel Pass resource. */
export default function ReelPassIcon({ size = 24, className }: ReelPassIconProps) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="M3 6.5h18v3.2a2.3 2.3 0 0 0 0 4.6v3.2H3v-3.2a2.3 2.3 0 0 0 0-4.6Z"
        fill="#ddb451"
        stroke="#7a5c17"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <path d="M16 7.5v9" stroke="#7a5c17" strokeWidth="1" strokeDasharray="1.4 1.4" />
      <path d="M8.2 9.6 12.6 12l-4.4 2.4Z" fill="#2b2209" />
    </svg>
  );
}
