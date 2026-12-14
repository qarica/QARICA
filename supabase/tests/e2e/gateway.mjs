// Gộp /auth/v1 → auth-stub (54399) và /rest/v1 → PostgREST (54398) trên cổng 54397 (giống URL dự án Supabase).
import http from "node:http";
http.createServer((req, res) => {
  const [port, path] = req.url.startsWith("/auth/v1") ? [54399, req.url] : req.url.startsWith("/rest/v1") ? [54398, req.url.replace("/rest/v1", "")] : [0, ""];
  if (!port) { res.writeHead(404); return res.end("{}"); }
  const p = http.request({ host: "127.0.0.1", port, path: path || "/", method: req.method, headers: req.headers }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
  p.on("error", () => { res.writeHead(502); res.end("{}"); }); req.pipe(p);
}).listen(54397, "127.0.0.1");
