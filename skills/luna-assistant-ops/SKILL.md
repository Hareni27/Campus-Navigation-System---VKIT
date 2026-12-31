---
name: luna-assistant-ops
description: Maintain, test, and troubleshoot the Luna Gemini AI campus guide backend (netlify/functions/luna.mjs) and its frontend integration in js/app.js.
---

# Luna Assistant Operations

Use this skill when modifying Luna's system prompt, place list, Gemini model configuration, caching, or frontend chat behavior.

## Architecture
- **Frontend (`js/app.js`)**: `ask()` routes simple local commands directly to `rules()` and sends natural-language campus questions to `POST /.netlify/functions/luna` with a 25s `AbortController` timeout, falling back to `rules()` if the endpoint fails.
- **Backend (`netlify/functions/luna.mjs`)**: Server-only Netlify Function reading `GEMINI_API_KEY` and `GEMINI_MODEL` from environment variables.
  - Forces `ipv4first` DNS resolution to prevent IPv6 `TimeoutError` stalls on Windows/Node.
  - Sets `thinkingConfig: { thinkingLevel: "MINIMAL" }` for `gemini-3*` models for low latency.
  - Falls back automatically from `GEMINI_MODEL` (`gemini-3.6-flash`) to `GEMINI_FALLBACK_MODEL` (`gemini-3.5-flash-lite`) on `429`, `503`, or timeout.
  - Caches single-turn responses in memory (`CACHE_MAX = 200`, 10-minute TTL) to absorb traffic spikes.

## Verification Checklist
1. Run `node --env-file=.env test-luna.mjs` and confirm HTTP `200` with valid JSON `{"reply": ..., "action": ..., "place": ...}`.
2. Verify fuzz resilience:
   - `OPTIONS` returns `204` with CORS headers.
   - `POST` with `"null"`, `[]`, or non-string `message` returns `400` (never `500`).
3. Confirm `PLACES` in `netlify/functions/luna.mjs` matches `PL` in `js/app.js`.
4. Never expose `GEMINI_API_KEY` in client JS (`js/`) or `dist/`.
