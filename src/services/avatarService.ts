import { ACCESSORIES, DEFAULT_AVATAR, HAIR_STYLES, PANTS, SHIRTS, SKIN_TONES } from "../features/avatar/avatarOptions";
import { requireSupabase } from "../lib/supabase";
import type { AvatarConfig } from "../types";

const HEX_COLOR = /^#[0-9a-f]{6}$/i;
const MAX_FIELD_LENGTH = 64;

function cleanField(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  return trimmed && trimmed.length <= MAX_FIELD_LENGTH ? trimmed : fallback;
}

/**
 * Coerces anything (backend rows, local storage, editor output) into a valid
 * AvatarConfig. Unknown option IDs are kept so Trainer Studio can introduce new
 * options; the placeholder renderer resolves them to safe defaults.
 */
export function sanitizeAvatar(value: unknown): AvatarConfig {
  const source = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  return {
    skin: cleanField(source.skin, DEFAULT_AVATAR.skin),
    hair: cleanField(source.hair, DEFAULT_AVATAR.hair),
    shirt: cleanField(source.shirt, DEFAULT_AVATAR.shirt),
    pants: cleanField(source.pants, DEFAULT_AVATAR.pants),
    accessory: cleanField(source.accessory, DEFAULT_AVATAR.accessory),
  };
}

/** Resolved, render-ready values for the placeholder renderer. */
export function resolveAvatarAppearance(avatar: AvatarConfig) {
  const safe = sanitizeAvatar(avatar);
  const skin = SKIN_TONES[safe.skin] ?? (HEX_COLOR.test(safe.skin) ? safe.skin : SKIN_TONES[DEFAULT_AVATAR.skin]!);
  const hair =
    HAIR_STYLES[safe.hair] ??
    (HEX_COLOR.test(safe.hair) ? { shape: "short" as const, color: safe.hair } : HAIR_STYLES[DEFAULT_AVATAR.hair]!);
  const shirt =
    SHIRTS[safe.shirt] ??
    (HEX_COLOR.test(safe.shirt) ? { shape: "jacket" as const, color: safe.shirt } : SHIRTS[DEFAULT_AVATAR.shirt]!);
  const pants =
    PANTS[safe.pants] ??
    (HEX_COLOR.test(safe.pants) ? { shape: "long" as const, color: safe.pants } : PANTS[DEFAULT_AVATAR.pants]!);
  const accessory = (ACCESSORIES as readonly string[]).includes(safe.accessory) ? safe.accessory : "none";
  return { skin, hair, shirt, pants, accessory };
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
