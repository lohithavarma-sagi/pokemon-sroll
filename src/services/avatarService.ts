import { DEFAULT_AVATAR } from "../features/avatar/avatarOptions";
import { requireSupabase } from "../lib/supabase";
import type { AvatarConfig } from "../types";

const MAX_FIELD_LENGTH = 64;

function cleanField(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  return trimmed && trimmed.length <= MAX_FIELD_LENGTH ? trimmed : fallback;
}

/**
 * Coerces anything (backend rows, local storage, editor output) into a valid
 * AvatarConfig. Unknown option IDs are kept so Trainer Studio can introduce
 * new options freely; its renderer decides how to draw them.
 */
const COLOR_KEYS = ["body", "hair", "top", "bottom", "shoes", "accessory"] as const;

function cleanColors(value: unknown): AvatarConfig["colors"] {
  if (!value || typeof value !== "object") return undefined;
  const source = value as Record<string, unknown>;
  const colors: NonNullable<AvatarConfig["colors"]> = {};
  for (const key of COLOR_KEYS) {
    const hex = source[key];
    if (hex === null) colors[key] = null;
    else if (typeof hex === "string" && /^#[0-9a-fA-F]{6}$/.test(hex)) colors[key] = hex;
  }
  return Object.keys(colors).length > 0 ? colors : undefined;
}

export function sanitizeAvatar(value: unknown): AvatarConfig {
  const source = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const colors = cleanColors(source.colors);
  return {
    skin: cleanField(source.skin, DEFAULT_AVATAR.skin),
    hair: cleanField(source.hair, DEFAULT_AVATAR.hair),
    shirt: cleanField(source.shirt, DEFAULT_AVATAR.shirt),
    pants: cleanField(source.pants, DEFAULT_AVATAR.pants),
    accessory: cleanField(source.accessory, DEFAULT_AVATAR.accessory),
    shoes: cleanField(source.shoes, "none"),
    ...(colors ? { colors } : {}),
  };
}

export async function saveAvatarToSupabase(userId: string, avatar: AvatarConfig): Promise<void> {
  const client = requireSupabase();
  const safe = sanitizeAvatar(avatar);
  const { error } = await client.from("avatars").upsert(
    {
      user_id: userId,
      skin: safe.skin,
      hair: safe.hair,
      shirt: safe.shirt,
      pants: safe.pants,
      accessory: safe.accessory,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (error) throw new Error(`Couldn't save your trainer: ${error.message}`);
}
