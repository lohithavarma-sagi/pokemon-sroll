import type { AvatarConfig } from "../../types";

/**
 * Option IDs understood by the placeholder renderer. Trainer Studio may replace
 * this file with its final option set — keep the exported names stable.
 * Any field may also hold a raw hex colour (e.g. "#FF6978").
 */

export const SKIN_TONES: Record<string, string> = {
  "tone-1": "#FBE0CC",
  "tone-2": "#F1C6A5",
  "tone-3": "#D9A07A",
  "tone-4": "#B97850",
  "tone-5": "#8D5634",
  "tone-6": "#5E3A22",
};

export type HairShape = "short" | "long" | "curly" | "bun" | "spiky" | "buzz";

export const HAIR_STYLES: Record<string, { shape: HairShape; color: string }> = {
  "short-dark": { shape: "short", color: "#2A1E1A" },
  "short-blonde": { shape: "short", color: "#E8C26A" },
  "long-brown": { shape: "long", color: "#6B4128" },
  "long-black": { shape: "long", color: "#1C1A22" },
  "curly-auburn": { shape: "curly", color: "#8E3B22" },
  "bun-black": { shape: "bun", color: "#1C1A22" },
  "spiky-blue": { shape: "spiky", color: "#2C6BD9" },
  "buzz-dark": { shape: "buzz", color: "#2A1E1A" },
};

export type ShirtShape = "jacket" | "hoodie" | "tee";

export const SHIRTS: Record<string, { shape: ShirtShape; color: string }> = {
  "jacket-blue": { shape: "jacket", color: "#2589FF" },
  "jacket-purple": { shape: "jacket", color: "#9967F5" },
  "hoodie-green": { shape: "hoodie", color: "#2FBF83" },
  "hoodie-red": { shape: "hoodie", color: "#E5566A" },
  "tee-gold": { shape: "tee", color: "#F2B33D" },
  "tee-white": { shape: "tee", color: "#E6EEF9" },
};

export type PantsShape = "long" | "shorts";

export const PANTS: Record<string, { shape: PantsShape; color: string }> = {
  "cargo-navy": { shape: "long", color: "#1E2F4D" },
  "jeans-blue": { shape: "long", color: "#3A6FB5" },
  "joggers-charcoal": { shape: "long", color: "#3A3F4A" },
  "shorts-khaki": { shape: "shorts", color: "#B59B6B" },
};

export const ACCESSORIES = ["none", "cap", "beanie", "glasses", "headphones", "backpack"] as const;
export type AccessoryId = (typeof ACCESSORIES)[number];

export const DEFAULT_AVATAR: AvatarConfig = {
  skin: "tone-3",
  hair: "short-dark",
  shirt: "jacket-blue",
  pants: "cargo-navy",
  accessory: "cap",
};
