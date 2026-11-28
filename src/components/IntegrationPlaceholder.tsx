import type { ReactNode } from "react";
import { Puzzle } from "lucide-react";
import WorldBackdrop from "./WorldBackdrop";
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
    <section className="placeholder bleed" aria-labelledby="placeholder-title">
      <WorldBackdrop variant="flat" />
      <div className="placeholder__inner">
        <div className="placeholder__body">
          <span className="caps">{label}</span>
          <h1 id="placeholder-title" className="placeholder__title">
            {title}
          </h1>
          <p className="placeholder__description">{description}</p>
          <p className="placeholder__status">
            <Puzzle size={14} aria-hidden="true" />
            <span>
              Module not connected · <code>{modulePath}</code>
            </span>
          </p>
          {children}
        </div>
        {art && (
          <div className="placeholder__art" aria-hidden="true">
            {art}
          </div>
        )}
      </div>
    </section>
  );
}
