// Supabase Edge Function: select-checkpoints
//
// Ranks real, already-found checkpoints with Gemini. The client sends places it
// got from OpenStreetMap; Gemini may only choose among their IDs. Coordinates
// never pass through the model, so it cannot invent locations.
//
// Deploy:   supabase functions deploy select-checkpoints
// Secret:   supabase secrets set GEMINI_API_KEY=...   (never in the browser bundle)
// Optional: supabase secrets set GEMINI_MODEL=gemini-2.5-flash

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface Candidate {
  id: string;
  name: string;
  category: string;
  types: string[];
  description: string;
  walkingDistanceM: number;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

function clean(input: unknown): Candidate[] {
  if (!Array.isArray(input)) return [];
  return input
    .slice(0, 30)
    .filter((c) => c && typeof c.id === "string" && typeof c.name === "string")
    .map((c) => ({
      id: String(c.id).slice(0, 120),
      name: String(c.name).slice(0, 120),
      category: String(c.category ?? "other").slice(0, 40),
      types: Array.isArray(c.types) ? c.types.slice(0, 6).map((t: unknown) => String(t).slice(0, 40)) : [],
      description: String(c.description ?? "").slice(0, 200),
      walkingDistanceM: Number.isFinite(c.walkingDistanceM) ? Math.round(c.walkingDistanceM) : 0,
    }));
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const key = Deno.env.get("GEMINI_API_KEY");
  if (!key) return json({ error: "GEMINI_API_KEY is not configured" }, 503);
  const model = Deno.env.get("GEMINI_MODEL") ?? "gemini-2.5-flash";

  let body: { radiusM?: number; candidates?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }
  const candidates = clean(body.candidates);
  if (candidates.length < 2) return json({ picks: candidates.map((c) => ({ id: c.id, reason: "" })) });

  const prompt = [
    "You choose walking checkpoints for a location-based exploration game.",
    `The player walks within about ${Number(body.radiusM) || 250} metres.`,
    "From the candidate list ONLY, pick up to 8 that are the most interesting, publicly accessible and pleasant to walk to.",
    "Prefer parks, gardens, libraries, plazas, viewpoints, public art and landmarks. Avoid anything that sounds private, unsafe or restricted.",
    "Return ids exactly as given. Never add places that are not in the list. Give a short, friendly reason (max 90 characters) for each.",
    "Candidates (JSON):",
    JSON.stringify(candidates),
  ].join("\n");

  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.4,
        responseMimeType: "application/json",
        responseSchema: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: { id: { type: "STRING" }, reason: { type: "STRING" } },
            required: ["id", "reason"],
          },
        },
      },
    }),
  });
  if (!response.ok) return json({ error: `Gemini request failed (${response.status})` }, 502);

  const result = await response.json();
  const text: string = result?.candidates?.[0]?.content?.parts?.[0]?.text ?? "[]";
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return json({ error: "Gemini returned unreadable output" }, 502);
  }

  // Keep only IDs that were in the list, once each.
  const allowed = new Set(candidates.map((c) => c.id));
  const seen = new Set<string>();
  const picks = (Array.isArray(raw) ? raw : [])
    .filter((p) => p && typeof p.id === "string" && allowed.has(p.id) && !seen.has(p.id) && seen.add(p.id))
    .slice(0, 8)
    .map((p) => ({ id: p.id as string, reason: String(p.reason ?? "").slice(0, 120) }));

  return json({ picks });
});
