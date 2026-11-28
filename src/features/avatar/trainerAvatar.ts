import type { AvatarConfig } from "../../types";
import { DEFAULT_AVATAR, itemById, type Avatar, type Slot } from "./aubrey/avatar";

/**
 * Adapter between the shared AvatarConfig contract (five strings, stored in
 * Supabase / demo storage) and Trainer Studio's avatar model.
 *
 * Each field holds an item ID with an optional colour: "sunny|#d44770".
 * "none" means no item; `skin` holds the body colour ("default" = original).
 */

const HEX = /^#[0-9a-f]{6}$/i;

function decode(value: string, slot: Exclude<Slot, "body">): { id: string | null; color: string | null } {
  const [rawId = "", rawColor = ""] = value.split("|");
  const id = rawId && itemById(slot, rawId) ? rawId : null;
  const color = HEX.test(rawColor) ? rawColor : null;
  return { id, color };
}

function encode(id: string | null, color: string | null | undefined): string {
  return color ? `${id ?? "none"}|${color}` : (id ?? "none");
}

export function toTrainerAvatar(config: AvatarConfig): Avatar {
  const hair = decode(config.hair, "hair");
  const top = decode(config.shirt, "top");
  const bottom = decode(config.pants, "bottom");
  const accessory = decode(config.accessory, "accessory");
  return {
    ...DEFAULT_AVATAR,
    hair: hair.id,
    top: top.id,
    bottom: bottom.id,
    accessory: accessory.id,
    colors: {
      body: HEX.test(config.skin) ? config.skin : null,
      hair: hair.color,
      top: top.color,
      bottom: bottom.color,
      accessory: accessory.color,
    },
  };
}

export function fromTrainerAvatar(avatar: Avatar): AvatarConfig {
  return {
    skin: avatar.colors.body ?? "default",
    hair: encode(avatar.hair, avatar.colors.hair),
    shirt: encode(avatar.top, avatar.colors.top),
    pants: encode(avatar.bottom, avatar.colors.bottom),
    accessory: encode(avatar.accessory, avatar.colors.accessory),
  };
}
