import type { CSSProperties } from "react";

interface ProgressBarProps {
  /** 0–100. Values outside the range are clamped. */
  percent: number;
  label: string;
  color?: string;
  size?: "md" | "lg";
  valueText?: string;
}

export default function ProgressBar({ percent, label, color, size = "md", valueText }: ProgressBarProps) {
  const safe = Number.isFinite(percent) ? Math.min(100, Math.max(0, percent)) : 0;
  return (
    <div
      className={`progress${size === "lg" ? " progress--lg" : ""}`}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(safe)}
      aria-valuetext={valueText}
      style={color ? ({ "--progress-color": color } as CSSProperties) : undefined}
    >
      <div className="progress__fill" style={{ width: `${safe}%` }} />
    </div>
  );
}
