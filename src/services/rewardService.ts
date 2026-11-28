import { requireSupabase } from "../lib/supabase";

/**
 * Reward and Reel Pass operations. Every balance change happens inside
 * SECURITY DEFINER database functions (see supabase/migrations) — the client
 * can never write reel_passes directly.
 */

export function assertValidLocation(destinationId: string, latitude: number, longitude: number, accuracy: number): void {
  if (typeof destinationId !== "string" || !destinationId.trim()) throw new Error("Missing Discovery Point.");
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) throw new Error("Invalid latitude.");
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) throw new Error("Invalid longitude.");
  if (!Number.isFinite(accuracy) || accuracy < 0) throw new Error("Invalid location accuracy.");
}

/** Verifies arrival server-side. Awards exactly one creature and one Reel Pass. Returns the creature ID. */
export async function completeDestinationInSupabase(
  destinationId: string,
  latitude: number,
  longitude: number,
  accuracy: number,
  requestedCreatureId?: string,
): Promise<string> {
  assertValidLocation(destinationId, latitude, longitude, accuracy);
  const client = requireSupabase();
  const { data, error } = await client.rpc("complete_destination", {
    p_destination_id: destinationId,
    p_latitude: latitude,
    p_longitude: longitude,
    p_accuracy_m: accuracy,
    p_creature_id: requestedCreatureId ?? null,
  });
  if (error) throw new Error(error.message || "Arrival couldn't be verified.");
  const row = (Array.isArray(data) ? data[0] : data) as Record<string, unknown> | undefined;
  const creatureId = row?.creature_id;
  if (typeof creatureId !== "string") throw new Error("The reward response was incomplete. Please refresh.");
  return creatureId;
}

export async function getReelPassBalance(): Promise<number> {
  const client = requireSupabase();
  const { data, error } = await client.rpc("get_reel_pass_balance");
  if (error) throw new Error(error.message);
  return Number(data) || 0;
}

/**
 * Atomically spends one pass. `requestId` makes retries idempotent, so two
 * tabs or a double click can never spend the same pass twice.
 * Intended for the Chrome extension.
 */
export async function consumeReelPass(requestId: string): Promise<{ granted: boolean; remaining: number }> {
  const client = requireSupabase();
  const { data, error } = await client.rpc("consume_reel_pass", { p_request_id: requestId });
  if (error) throw new Error(error.message);
  const row = (Array.isArray(data) ? data[0] : data) as Record<string, unknown> | undefined;
  return { granted: row?.granted === true, remaining: Number(row?.remaining ?? 0) || 0 };
}
