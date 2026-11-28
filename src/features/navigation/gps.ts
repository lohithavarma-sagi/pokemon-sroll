export function gpsQuality(accuracy: number | null): { label: string; tone: "good" | "fair" | "weak" | "none" } {
  if (accuracy === null) return { label: "No GPS", tone: "none" };
  if (accuracy <= 20) return { label: `GPS ±${Math.round(accuracy)} m`, tone: "good" };
  if (accuracy <= 50) return { label: `GPS ±${Math.round(accuracy)} m`, tone: "fair" };
  return { label: `Weak GPS ±${Math.round(accuracy)} m`, tone: "weak" };
}
