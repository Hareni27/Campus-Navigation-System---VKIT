// Local production preview server: serves built dist/ assets and /.netlify/functions/luna on port 3500.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const APP_ROOT = import.meta.dirname;
const DIST_ROOT = path.join(APP_ROOT, "dist");
const PORT = Number(process.env.PORT || 3500);

function getLanIp() {
  for (const list of Object.values(os.networkInterfaces())) {
    for (const iface of list || []) {
      if (iface.family === "IPv4" && !iface.internal && !iface.address.startsWith("169.254.")) {
        return iface.address;
      }
    }
  }
  return null;
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

const { default: luna } = await import(
  "file:///" + path.join(APP_ROOT, "netlify/functions/luna.mjs").replace(/\\/g, "/")
);

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || "/").split("?")[0];

  if (urlPath === "/api/lan-ip") {
    const ip = getLanIp();
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ url: ip ? `http://${ip}:${PORT}` : null }));
    return;
  }

  if (urlPath === "/.netlify/functions/luna") {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = Buffer.concat(chunks);
    const webReq = new Request(`http://localhost:${PORT}${req.url}`, {
      method: req.method,
      headers: req.headers,
      body: ["GET", "HEAD"].includes(req.method) ? undefined : body,
    });
    try {
      const webRes = await luna(webReq);
      res.writeHead(webRes.status, Object.fromEntries(webRes.headers.entries()));
      res.end(await webRes.text());
    } catch (err) {
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }

  let rel = decodeURIComponent(urlPath).replace(/^\/+/, "");
  if (!rel) rel = "index.html";
  const filePath = path.resolve(DIST_ROOT, rel);
  if (!filePath.startsWith(DIST_ROOT)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    fs.createReadStream(filePath).pipe(res);
  });
});

server.listen(PORT, "0.0.0.0", () => {
  const ip = getLanIp();
  console.log(`VKIT Campus Navigator running at http://localhost:${PORT}` + (ip ? ` and http://${ip}:${PORT}` : ""));
});
