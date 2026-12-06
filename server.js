"use strict";
// Tiny zero-dependency static server for the Cinemax API test site.
const http = require("http");
const fs = require("fs");
const path = require("path");
const PORT = process.env.PORT || 3000;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon" };
const ALLOWED = /(^|\.)(hakunaymatata\.com|aoneroom\.com)$/i;
// The provider's video CDN refuses direct browser playback (hotlink
// protection) — the Cinemax app routes these hosts through its server
// for the same reason. This proxy does that for the web player: it
// fetches with provider headers and pipes the bytes back, Range included.
async function proxy(req, res, target) {
  let u;
  try { u = new URL(target); } catch { res.writeHead(400); return res.end("bad url"); }
  if (!ALLOWED.test(u.hostname)) { res.writeHead(403); return res.end("host not allowed"); }
  const headers = {
    "User-Agent": "Mozilla/5.0 (Linux; Android 14; SM-A065F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36",
    "Referer": "https://h5.aoneroom.com/",
  };
  if (req.headers.range) headers.Range = req.headers.range;
  try {
    const up = await fetch(u, { headers, redirect: "follow" });
    const out = { "Content-Type": up.headers.get("content-type") || "video/mp4", "Accept-Ranges": "bytes", "Cache-Control": "no-store" };
    for (const h of ["content-length", "content-range"]) if (up.headers.get(h)) out[h] = up.headers.get(h);
    res.writeHead(up.status, out);
    if (!up.body) return res.end();
    const reader = up.body.getReader();
    for (;;) { const { done, value } = await reader.read(); if (done) break; if (!res.write(Buffer.from(value))) await new Promise((r) => res.once("drain", r)); }
    res.end();
  } catch (e) { if (!res.headersSent) res.writeHead(502); res.end("proxy error"); }
}
http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]);
  if (p === "/proxy") {
    const target = new URL(req.url, "http://x").searchParams.get("url") || "";
    return void proxy(req, res, target);
  }
  if (p === "/") p = "/index.html";
  const file = path.join(__dirname, p);
  if (!file.startsWith(__dirname) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404, { "Content-Type": "text/plain" }); return res.end("Not found");
  }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
}).listen(PORT, "0.0.0.0", () => console.log("cinemax-web listening on", PORT));
