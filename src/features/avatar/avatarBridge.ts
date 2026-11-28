import type { AvatarConfig } from "../../types";
import { DEFAULT_AVATAR as STUDIO_DEFAULT, type Avatar as StudioAvatar } from "./studioAvatar";

function worn(value: string | undefined): string | null {
  if (!value || value === "none" || value === "default") return null;
  return value;
}

/** Shared dashboard avatar → Aubrey's trainer, so the 3D stage can draw it. */
export function configToStudio(config: AvatarConfig): StudioAvatar {
  return {
    ...STUDIO_DEFAULT,
    hair: worn(config.hair),
    top: worn(config.shirt),
    bottom: worn(config.pants),
    shoes: worn(config.shoes),
    accessory: worn(config.accessory),
    colors: {
      ...STUDIO_DEFAULT.colors,
      ...(config.skin && config.skin !== "default" ? { body: config.skin } : {}),
      ...config.colors,
    },
  };
}

/** Aubrey's trainer → the fields Adventure HQ, the nav, and Supabase share. */
export function studioToConfig(avatar: StudioAvatar): AvatarConfig {
  return {
    skin: avatar.colors.body ?? "default",
    hair: avatar.hair ?? "none",
    shirt: avatar.top ?? "none",
    pants: avatar.bottom ?? "none",
    accessory: avatar.accessory ?? "none",
    shoes: avatar.shoes ?? "none",
    colors: avatar.colors,
  };
}
