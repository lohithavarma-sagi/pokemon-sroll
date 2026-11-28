import { BookOpenText, Compass, Map, Shirt, type LucideIcon } from "lucide-react";

export interface NavItem {
  to: string;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { to: "/", label: "Adventure HQ", shortLabel: "HQ", icon: Compass },
  { to: "/explore", label: "Explore World", shortLabel: "Explore", icon: Map },
  { to: "/collection", label: "Creature Dex", shortLabel: "Dex", icon: BookOpenText },
  { to: "/avatar", label: "Trainer Studio", shortLabel: "Trainer", icon: Shirt },
];
