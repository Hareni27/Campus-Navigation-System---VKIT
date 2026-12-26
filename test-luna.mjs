// Quick test: calls the Luna function directly, without Netlify dev.
// Run with: node --env-file=.env test-luna.mjs
import luna from "./netlify/functions/luna.mjs";

const request = new Request("http://localhost/luna", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ message: "Where is the canteen?" }),
});

const response = await luna(request);
console.log("Status:", response.status);
console.log(await response.text());