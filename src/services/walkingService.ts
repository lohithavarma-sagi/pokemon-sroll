import { config } from "../config";
import { requireSupabase } from "../lib/supabase";

export interface WalkingSession {
  distanceKm: number;
  recordedAt: string;
}

export interface GoalErrors {
  daily?: string;
  weekly?: string;
}

/** Parses user input like "3", "2.5" or "2,5". Returns null for anything that isn't a finite number. */
export function parseKilometres(input: string): number | null {
  const normalized = input.trim().replace(",", ".");
  if (!/^\d*\.?\d+$/.test(normalized)) return null;
  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

export function validateGoals(daily: number | null, weekly: number | null): GoalErrors {
  const { minKm, maxDailyKm, maxWeeklyKm } = config.goalLimits;
  const errors: GoalErrors = {};

  if (daily === null || !Number.isFinite(daily)) errors.daily = "Enter a distance in kilometres, like 3 or 2.5.";
  else if (daily < minKm) errors.daily = `Daily goal must be at least ${minKm} km.`;
  else if (daily > maxDailyKm) errors.daily = `Daily goal can be at most ${maxDailyKm} km.`;

  if (weekly === null || !Number.isFinite(weekly)) errors.weekly = "Enter a distance in kilometres, like 15.";
  else if (weekly < minKm) errors.weekly = `Weekly goal must be at least ${minKm} km.`;
  else if (weekly > maxWeeklyKm) errors.weekly = `Weekly goal can be at most ${maxWeeklyKm} km.`;
  else if (daily !== null && !errors.daily && weekly < daily) errors.weekly = "Weekly goal should be at least your daily goal.";

  return errors;
}

export function assertValidGoals(daily: number, weekly: number): void {
  const errors = validateGoals(daily, weekly);
  const message = errors.daily ?? errors.weekly;
  if (message) throw new Error(message);
}

export function assertValidSession(distanceKm: number): void {
  if (!Number.isFinite(distanceKm) || distanceKm <= 0 || distanceKm > config.maxSessionKm) {
    throw new Error(`A walking session must be between 0 and ${config.maxSessionKm} km.`);
  }
}

/** Visual progress, capped at 100%. Safe when the goal is zero. */
export function progressPercent(value: number, goal: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(goal) || goal <= 0) return 0;
  return Math.min(100, Math.max(0, (value / goal) * 100));
}

export function formatKm(value: number): string {
  if (!Number.isFinite(value)) return "0";
  return value >= 100 ? Math.round(value).toString() : (Math.round(value * 10) / 10).toString();
}

/** Local midnight today. */
export function startOfDay(now: Date = new Date()): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/** Local midnight on the most recent Monday. */
export function startOfWeek(now: Date = new Date()): Date {
  const day = startOfDay(now);
  const daysSinceMonday = (day.getDay() + 6) % 7;
  day.setDate(day.getDate() - daysSinceMonday);
  return day;
}

export function summarizeSessions(sessions: readonly WalkingSession[], now: Date = new Date()) {
  const dayStart = startOfDay(now).getTime();
  const weekStart = startOfWeek(now).getTime();
  let daily = 0;
  let weekly = 0;
  let total = 0;
  for (const session of sessions) {
    const time = Date.parse(session.recordedAt);
    if (!Number.isFinite(session.distanceKm) || session.distanceKm <= 0 || Number.isNaN(time)) continue;
    total += session.distanceKm;
    if (time >= weekStart) weekly += session.distanceKm;
    if (time >= dayStart) daily += session.distanceKm;
  }
  return { daily, weekly, total };
}

// ---- Supabase ----

export async function fetchWalkingTotals() {
  const client = requireSupabase();
  const { data, error } = await client.rpc("walking_totals", {
    p_day_start: startOfDay().toISOString(),
    p_week_start: startOfWeek().toISOString(),
  });
  if (error) throw new Error(`Couldn't load exploration distance: ${error.message}`);
  const row = (Array.isArray(data) ? data[0] : data) as Record<string, unknown> | undefined;
  return {
    daily: Number(row?.daily_km ?? 0) || 0,
    weekly: Number(row?.weekly_km ?? 0) || 0,
    total: Number(row?.total_km ?? 0) || 0,
  };
}

export async function saveWalkingSessionToSupabase(userId: string, distanceKm: number): Promise<void> {
  assertValidSession(distanceKm);
  const client = requireSupabase();
  const { error } = await client.from("walking_sessions").insert({ user_id: userId, distance_km: distanceKm });
  if (error) throw new Error(`Couldn't save your walk: ${error.message}`);
}

export async function updateGoalsInSupabase(userId: string, daily: number, weekly: number): Promise<void> {
  assertValidGoals(daily, weekly);
  const client = requireSupabase();
  const { error } = await client
    .from("walking_goals")
    .upsert(
      { user_id: userId, daily_goal_km: daily, weekly_goal_km: weekly, updated_at: new Date().toISOString() },
      { onConflict: "user_id" },
    );
  if (error) throw new Error(`Couldn't save your goals: ${error.message}`);
}
