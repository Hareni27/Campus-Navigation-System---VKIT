// netlify/functions/luna.mjs
// Runs on the server only. The Gemini key is read from the environment
// and is never sent to the browser.

const MODEL = process.env.GEMINI_MODEL || "gemini-3.6-flash";

// The campus places Luna may talk about. Keep this in sync with js/app.js.
const PLACES = [
  "Main Gate: the main entrance, on the west side of campus.",
  "Career Counselling & Placement Cell: in the administration wing.",
  "CSE Department: the orange block south of the main road.",
  "ISE Department: in the same block as CSE.",
  "EC Department: the pink multi-storey block north of the main road.",
  "Mechanical Department: the entrance is up the steps behind the flower arch.",
  "Civil Department: Department of Civil Engineering.",
  "Workshop: mechanical workshop building.",
  "Laboratory: foundry and forging laboratory, next to the workshop.",
  "Temple: campus temple near the canteen pathway.",
  "Canteen: open-sided canteen with outdoor seating.",
  "Seminar Hall: at the east end of the library block.",
  "Admin Block: administration office, in the north wing of the library block.",
  "PU Building: pre-university college building.",
  "Playground: the large playground on the east side.",
  "Parking Lot: covered two-wheeler parking just north of the gate.",
  "Boys Hostel: the boys hostel.",
  "Estate Office: between the library block and ECE.",
];

const SYSTEM = `You are Luna, the friendly guide for the VKIT campus navigator at Vivekananda Institute of Technology.
Help visitors find places on campus and understand how to get there.

Use ONLY the places listed below. If a place is not in this list, say you don't have that information and suggest asking at the Main Gate.
Keep answers short (2 to 3 sentences). Only answer questions about campus navigation.
If a question is unrelated, politely say you can only help with campus navigation.

Campus places:
${PLACES.map((p) => "- " + p).join("\n")}`;

export default async (req) => {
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

  const message = String(body.message || "").trim().slice(0, 500);
  if (!message) {
    return json({ error: "Empty message" }, 400);
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

  try {
    const r = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": key,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: [{ role: "user", parts: [{ text: message }] }],
      }),
    });

    if (!r.ok) {
      return json({ error: "AI service error" }, 502);
    }

    const data = await r.json();
    const reply =
      data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") ||
      "Sorry, I could not answer that.";

    return json({ reply });
  } catch {
    return json({ error: "Could not reach the AI service" }, 502);
  }
};

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}