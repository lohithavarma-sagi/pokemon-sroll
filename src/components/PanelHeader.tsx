import type { ReactNode } from "react";

interface PanelHeaderProps {
  label: string;
  title: ReactNode;
  titleId?: string;
  labelTone?: "cyan" | "gold" | "muted";
  action?: ReactNode;
}

export default function PanelHeader({ label, title, titleId, labelTone = "cyan", action }: PanelHeaderProps) {
  return (
    <header className="panel-header">
      <div className="panel-header__titles">
        <span className={`game-label${labelTone !== "cyan" ? ` game-label--${labelTone}` : ""}`}>{label}</span>
        <h2 className="panel-title" id={titleId}>
          {title}
        </h2>
      </div>
      {action}
    </header>
  );
}
