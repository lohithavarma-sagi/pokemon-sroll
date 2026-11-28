import type { AvatarConfig } from "../../types";

/**
 * Trainer Studio owns the real option IDs (skins, hairstyles, outfits,
 * accessories). Replace these neutral defaults with the final set and keep
 * the export name so the rest of the app picks them up.
 */
export const DEFAULT_AVATAR: AvatarConfig = {
  skin: "default",
  hair: "default",
  shirt: "default",
  pants: "default",
  accessory: "none",
};
