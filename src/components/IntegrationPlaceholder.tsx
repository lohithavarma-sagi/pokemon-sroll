import type { ReactNode } from "react";
import { Puzzle } from "lucide-react";
import "./integration-placeholder.css";

interface IntegrationPlaceholderProps {
  label: string;
  title: string;
  description: string;
  /** Path where the finished module goes, shown to developers. */
  modulePath: string;
  art?: ReactNode;
  children?: ReactNode;
}

/** Shared frame for routes whose final module hasn't been merged yet. */
export default function IntegrationPlaceholder({ label, title, description, modulePath, art, children }: IntegrationPlaceholderProps) {
  return (
    <section className="placeholder" aria-labelledby="placeholder-title">
      {art && (
        <div className="placeholder__art" aria-hidden="true">
          {art}
        </div>
      )}
      <div className="placeholder__body">
        <span className="game-label">{label}</span>
        <h1 id="placeholder-title" className="placeholder__title">
          {title}
        </h1>
        <p className="placeholder__description">{description}</p>
        <p className="placeholder__status">
          <Puzzle size={16} aria-hidden="true" />
          <span>
            Module awaiting integration · <code>{modulePath}</code>
          </span>
        </p>
        {children}
      </div>
    </section>
  );
}
