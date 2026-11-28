import type { HTMLAttributes, ReactNode } from "react";

type Accent = "cyan" | "gold" | "green" | "purple";

interface GamePanelProps extends HTMLAttributes<HTMLElement> {
  as?: "section" | "article" | "div" | "aside";
  accent?: Accent;
  flush?: boolean;
  children: ReactNode;
}

export default function GamePanel({ as: Tag = "section", accent = "cyan", flush, className, children, ...rest }: GamePanelProps) {
  const classes = ["game-panel", accent !== "cyan" && `game-panel--${accent}`, flush && "game-panel--flush", className]
    .filter(Boolean)
    .join(" ");
  return (
    <Tag className={classes} {...rest}>
      {children}
    </Tag>
  );
}
