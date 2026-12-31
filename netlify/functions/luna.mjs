// netlify/functions/luna.mjs
// Runs on the server only. The Gemini key is read from the environment
// and is never sent to the browser.
import dns from "node:dns";
try { dns.setDefaultResultOrder("ipv4first"); } catch {}

const MODEL = process.env.GEMINI_MODEL || "gemini-3.6-flash";
const FALLBACK_MODEL = process.env.GEMINI_FALLBACK_MODEL || "gemini-3.5-flash-lite";

// The campus places Luna may talk about. Keep this in sync with js/app.js.
const PLACES = [
  "gate | Main Gate: the main entrance, on the west side of campus.",
  "placement | Career Counselling & Placement Cell: Room ADM 103, on the 1st floor above the Admin Block.",
  "library | Library & Information Centre: central library block on the northwest side.",
  "cse | CSE Department: the orange block south of the main road.",
  "ise | ISE Department: in the same block as CSE.",
  "ece | EC Department: the pink multi-storey block north of the main road.",
  "mech | Mechanical Department: the entrance is up the steps behind the flower arch.",
  "civil | Civil Department: Department of Civil Engineering.",
  "workshop | Workshop: mechanical workshop building.",
  "lab | Laboratory: foundry and forging laboratory, next to the workshop.",
  "temple | Temple: campus temple near the canteen pathway.",
  "canteen | Canteen: open-sided canteen with outdoor seating.",
  "seminar | Seminar Hall: at the east end of the library block.",
  "admin | Admin Block: administration office in the northwest wing of the library block, below the Placement Cell and PU college approach.",
  "puc | PU Building: pre-university college building along the main campus avenue east of ECE.",
  "sports | Sports Complex & Gym: indoor sports complex west of the playground.",
  "ground | Playground: the large playground on the east side.",
  "parking | Parking Lot: covered two-wheeler parking just north of the gate.",
  "hostel | Boys Hostel: the boys hostel on the south side.",
  "estate | Estate Office: between the library block and ECE.",
];

const SYSTEM = `You are Luna, the friendly guide for the VKIT campus navigator at Vivekananda Institute of Technology, Gudimavu, Bengaluru.
Help visitors find places on campus and understand how to get there.

Use ONLY the places listed below. If a place is not in this list, say you don't have that information and suggest asking at the Administration Office or Main Gate.
Keep answers short (2 to 3 sentences). Only answer questions about campus navigation.
If a question is unrelated, politely say you can only help with campus navigation.

Return valid JSON only:
{"reply": string, "action": "route"|"show"|"tour"|"stop"|"none", "place": "<place_id_or_empty>"}
Use action "route" with the matching place id when the user asks how to get somewhere or wants directions.

Campus places (id | description):
${PLACES.map((p) => "- " + p).join("\n")}`;

const CACHE = new Map();
const CACHE_TTL_MS = 10 * 60 * 1000;
const CACHE_MAX = 200;

export default async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }
  if (req.method !== "POST") {
    return json({ error: "Use POST" }, 405);
  }

  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    return json({ error: "Server is not configured" }, 500);
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid request" }, 400);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return json({ error: "Invalid request" }, 400);
  }
  if (typeof body.message !== "string") {
    return json({ error: "Invalid message" }, 400);
  }

  const message = body.message.trim().slice(0, 500);
  if (!message) {
    return json({ error: "Empty message" }, 400);
  }

  const history = Array.isArray(body.history)
    ? body.history
        .slice(-6)
        .filter((h) => h && typeof h.user === "string" && typeof h.luna === "string")
    : [];

  const cacheKey = history.length === 0 ? message.toLowerCase() : null;
  if (cacheKey) {
    const hit = CACHE.get(cacheKey);
    if (hit && Date.now() - hit.ts < CACHE_TTL_MS) {
      return json(hit.data);
    }
    if (hit) CACHE.delete(cacheKey);
  }

  const contents = [];
  for (const h of history) {
    contents.push({ role: "user", parts: [{ text: h.user.slice(0, 300) }] });
    contents.push({ role: "model", parts: [{ text: h.luna.slice(0, 300) }] });
  }
  contents.push({ role: "user", parts: [{ text: message }] });

  const models = MODEL === FALLBACK_MODEL ? [MODEL] : [MODEL, FALLBACK_MODEL];
  let data = null;

  for (const m of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`;
    const isThinking3 = m.startsWith("gemini-3");
    const genCfg = {
      responseMimeType: "application/json",
      temperature: 0.3,
      maxOutputTokens: 512,
      ...(isThinking3 ? { thinkingConfig: { thinkingLevel: "MINIMAL" } } : {}),
    };
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), m === MODEL ? 3500 : 10000);
    try {
      const r = await fetch(url, {
        method: "POST",
        signal: ctrl.signal,
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": key,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM }] },
          contents,
          generationConfig: genCfg,
        }),
      });
      if (r.ok) {
        data = await r.json();
        break;
      }
      if (r.status !== 429 && r.status !== 503) {
        return json({ error: "AI service error" }, 502);
      }
    } catch {
      // try fallback model or return 502 after loop
    } finally {
      clearTimeout(timer);
    }
  }

  if (!data) {
    return json({ error: "AI service temporarily unavailable" }, 502);
  }

  const raw =
    data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join("").trim() || "";

  let parsed = null;
  try {
    parsed = JSON.parse(raw);
  } catch {
    const m = raw.match(/\{[\s\S]*\}/);
    if (m) {
      try {
        parsed = JSON.parse(m[0]);
      } catch {}
    }
  }

  const result =
    parsed && typeof parsed.reply === "string"
      ? {
          reply: parsed.reply,
          action: typeof parsed.action === "string" ? parsed.action : "none",
          place: typeof parsed.place === "string" ? parsed.place : "",
        }
      : {
          reply: raw || "Sorry, I could not answer that.",
          action: "none",
          place: "",
        };

  if (cacheKey) {
    if (CACHE.size >= CACHE_MAX) {
      CACHE.delete(CACHE.keys().next().value);
    }
    CACHE.set(cacheKey, { ts: Date.now(), data: result });
  }

  return json(result);
};

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders() },
  });
}