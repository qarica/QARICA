// GoTrue GIẢ LẬP tối thiểu cho E2E cục bộ (KHÔNG phải Supabase Auth thật): đăng nhập mật khẩu, /user, refresh, logout. Chỉ chạy với Postgres cục bộ.
import http from "node:http"; import crypto from "node:crypto"; import fs from "node:fs";
const SECRET = process.env.JWT_SECRET, PORT = Number(process.env.AUTH_PORT || 54399);
const users = JSON.parse(fs.readFileSync(process.env.AUTH_USERS, "utf8")); // [{id,email,password}]
const b64 = (o) => Buffer.from(typeof o === "string" ? o : JSON.stringify(o)).toString("base64url");
const sign = (p) => { const h = b64({ alg: "HS256", typ: "JWT" }), body = b64(p); return `${h}.${body}.${crypto.createHmac("sha256", SECRET).update(`${h}.${body}`).digest("base64url")}`; };
const verify = (t) => { const [h, b, s] = (t || "").split("."); if (!s) return null; const e = crypto.createHmac("sha256", SECRET).update(`${h}.${b}`).digest("base64url"); if (e !== s) return null; const p = JSON.parse(Buffer.from(b, "base64url").toString()); return p.exp * 1000 > Date.now() ? p : null; };
const userObj = (u) => ({ id: u.id, aud: "authenticated", role: "authenticated", email: u.email, app_metadata: {}, user_metadata: {}, created_at: "2026-01-01T00:00:00Z" });
const session = (u) => { const now = Math.floor(Date.now() / 1000), exp = now + 3600; const claims = { sub: u.id, email: u.email, role: "authenticated", aud: "authenticated", iat: now, exp }; return { access_token: sign(claims), token_type: "bearer", expires_in: 3600, expires_at: exp, refresh_token: sign({ ...claims, typ: "refresh", exp: now + 86400 }), user: userObj(u) }; };
http.createServer((req, res) => {
  let body = ""; req.on("data", (c) => (body += c)); req.on("end", () => {
    const url = new URL(req.url, "http://x"); const send = (c, o) => { res.writeHead(c, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
    let j = {}; try { j = JSON.parse(body || "{}"); } catch {}
    if (url.pathname === "/auth/v1/token" && url.searchParams.get("grant_type") === "password") { const u = users.find((x) => x.email === j.email && x.password === j.password); return u ? send(200, session(u)) : send(400, { error: "invalid_grant", error_description: "Invalid login credentials", code: "invalid_credentials" }); }
    if (url.pathname === "/auth/v1/token" && url.searchParams.get("grant_type") === "refresh_token") { const p = verify(j.refresh_token), u = p && users.find((x) => x.id === p.sub); return u ? send(200, session(u)) : send(400, { error: "invalid_grant", code: "refresh_token_not_found" }); }
    if (url.pathname === "/auth/v1/user") { const p = verify((req.headers.authorization || "").replace(/^Bearer /, "")), u = p && users.find((x) => x.id === p.sub); return u ? send(200, userObj(u)) : send(401, { code: 401, msg: "invalid JWT" }); }
    if (url.pathname === "/auth/v1/logout") { res.writeHead(204); return res.end(); }
    send(404, { msg: "not found" });
  });
}).listen(PORT, "127.0.0.1", () => console.log("auth-stub", PORT));
