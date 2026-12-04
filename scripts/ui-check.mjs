// Kiểm tra giao diện tự động ở 360px (mobile) và 1280px (desktop): phát hiện tràn ngang trang.
// Cách dùng (cần Playwright cài sẵn, tài khoản test của môi trường cần kiểm):
//   QARICA_URL=https://<site> QARICA_USER=<tài khoản> QARICA_PASS=<mật khẩu> node scripts/ui-check.mjs [/dashboard /emr ...]
// Thoát mã 1 nếu có trang bị tràn ngang. Không ghi dữ liệu, chỉ mở trang và đo.
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const base = process.env.QARICA_URL;
const user = process.env.QARICA_USER;
const pass = process.env.QARICA_PASS;
if (!base || !user || !pass) { console.error("Thiếu QARICA_URL / QARICA_USER / QARICA_PASS"); process.exit(2); }
const pages = process.argv.slice(2).length ? process.argv.slice(2) : ["/dashboard", "/tasks", "/calendar", "/incoming-documents", "/emr", "/lab-supplies/hoa-chat", "/admin/users", "/tu-doc-hieu"];
const viewports = [{ name: "360", width: 360, height: 780, isMobile: true }, { name: "1280", width: 1280, height: 800, isMobile: false }];

const browser = await chromium.launch();
let bad = 0;
for (const vp of viewports) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: vp.isMobile, hasTouch: vp.isMobile });
  const p = await ctx.newPage();
  p.setDefaultNavigationTimeout(45000);
  await p.goto(`${base}/login`, { waitUntil: "networkidle" });
  await p.locator("input[type=text]").first().fill(user);
  await p.locator("input[type=password]").first().fill(pass);
  await p.keyboard.press("Enter");
  await p.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 45000 });
  for (const path of pages) {
    await p.goto(`${base}${path}`, { waitUntil: "domcontentloaded" });
    await p.waitForTimeout(4000);
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const ok = overflow <= 1;
    if (!ok) bad++;
    console.log(`${ok ? "OK  " : "LỖI"} ${vp.name}px ${path}${ok ? "" : ` tràn ngang ${overflow}px`}`);
  }
  await ctx.close();
}
await browser.close();
process.exit(bad ? 1 : 0);
