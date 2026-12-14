/* eslint-disable @typescript-eslint/no-require-imports, @typescript-eslint/no-unused-vars */
// E2E BHYT (Playwright, dữ liệu giả lập). Mỗi bước in PASS:/FAIL:; có FAIL → thoát mã 1.
const { chromium } = require("playwright");
const BASE = process.env.E2E_BASE; let fails = 0, passes = 0;
const ok = (n, c, extra = "") => { if (c) { passes++; console.log("PASS:", n); } else { fails++; console.log("FAIL:", n, extra); } };
async function login(browser, email, password = "E2e-pass-1") {
  const ctx = await browser.newContext(); const page = await ctx.newPage();
  await page.goto(BASE + "/login"); const inputs = page.locator("input"); 
  await page.fill('input[name="login"], input[type="text"], input[type="email"]', email); await page.fill('input[type="password"]', password);
  await Promise.all([page.waitForResponse((r) => r.url().includes("/api/auth/login")).catch(() => null), page.click('button[type="submit"]')]);
  await page.waitForTimeout(1500); return { ctx, page };
}
(async () => {
  const browser = await chromium.launch(); const consoleErrs = [];
  const m = await login(browser, "manager@e2e.local");
  ok("đăng nhập manager (rời /login)", !m.page.url().includes("/login"), m.page.url());
  const bad = await login(browser, "manager@e2e.local", "sai-mat-khau");
  ok("sai mật khẩu bị từ chối (ở lại /login)", bad.page.url().includes("/login"));
  const R = m.ctx.request;
  const csv = (rows) => Buffer.from(rows.map((r) => r.join(",")).join("\n"), "utf8");
  const H = ["Mã LK", "Mã dịch vụ", "Tên dịch vụ", "Khoa", "Số lượng", "Đơn giá", "Thành tiền BH", "Ngày chỉ định", "Mã ICD"];
  const v2 = csv([H, ["LK1", "XN001", "Xét nghiệm giả lập A", "Khoa Nội thử nghiệm", "1", "100000", "100000", "2026-01-05", "J18"], ["LK1", "XN001", "Xét nghiệm giả lập A", "Khoa Nội thử nghiệm", "1", "100000", "100000", "2026-01-05", "J18"], ["LK2", "XN002", "Xét nghiệm giả lập B", "Khoa Nội thử nghiệm", "1", "50000", "50000", "2026-01-06", "J18"]]);
  const json = async (r) => { try { return await r.json(); } catch { return {}; } };
  let r = await R.post(BASE + "/api/bhyt-review/batches", { data: { kind: "SELF_CHECK", label: "E2E tự kiểm tra" } });
  const b1 = (await json(r)).id; ok("tạo lô SELF_CHECK", r.ok() && !!b1, r.status() + " " + (await r.text()));
  r = await R.post(BASE + "/api/bhyt-review/import", { multipart: { mode: "commit", batch_id: b1, file: { name: "v2.csv", mimeType: "text/csv", buffer: v2 } } });
  let j = await json(r); ok("nhập file V2 (commit) có phát hiện", r.ok() && (j.findings ?? j.inserted ?? 0) >= 1, JSON.stringify(j).slice(0, 300));
  r = await R.post(BASE + "/api/bhyt-review/batches", { data: { kind: "PRE_NOTICE", label: "E2E BHXH gửi trước", period: "2026-Q1" } });
  const b2 = (await json(r)).id; ok("tạo lô PRE_NOTICE (BHXH)", r.ok() && !!b2, r.status());
  const ins = csv([["Mã LK", "Mã dịch vụ", "Tên dịch vụ", "Khoa", "Số lượng", "Đơn giá", "Thành tiền BH", "Tiền BHYT từ chối"], [process.env.E2E_NEGATIVE === "nooverlap" ? "LK7" : "LK1", "XN001", "Xét nghiệm giả lập A", "Khoa Nội thử nghiệm", "1", "100000", "100000", "100000"], ["LK9", "XN009", "Xét nghiệm giả lập Z", "Khoa Nội thử nghiệm", "1", "70000", "70000", "70000"]]);
  r = await R.post(BASE + "/api/bhyt-review/import", { multipart: { mode: "commit", kind: "INSURER", topic: "Xét nghiệm lặp", batch_id: b2, file: { name: "bhxh.csv", mimeType: "text/csv", buffer: ins } } });
  j = await json(r); ok("nhập file BHXH nêu (INSURER)", r.ok() && (j.inserted ?? j.findings ?? 0) >= 1, JSON.stringify(j).slice(0, 300));
  r = await R.get(BASE + "/api/bhyt-review"); j = await json(r);
  ok("danh sách trả 200 và có filtered", r.ok() && !!j.filtered, r.status() + JSON.stringify(j).slice(0, 200));
  ok("filtered.overlap_amount > 0 (ca LK1 có cả BHXH và V2)", (j.filtered?.overlap_amount ?? 0) > 0, JSON.stringify(j.filtered));
  ok("amount_distinct = amount - overlap", j.filtered && Math.abs(j.filtered.amount - j.filtered.overlap_amount - j.filtered.amount_distinct) < 1e-6);
  r = await R.get(BASE + "/api/bhyt-review/report"); j = await json(r);
  ok("báo cáo có risk_totals với overlap", r.ok() && (j.report?.risk_totals ?? j.risk_totals)?.overlap_amount > 0, r.status() + JSON.stringify(j).slice(0, 300));
  r = await R.get(BASE + "/api/bhyt-review/export"); const buf = await r.body();
  require("fs").writeFileSync("/tmp/e2e_export.xlsx", buf);
  const txt = require("child_process").execSync("python3 -I - <<'PY'\nimport zipfile,re\nz=zipfile.ZipFile('/tmp/e2e_export.xlsx')\nprint(' '.join(re.findall(r'<t[^>]*>([^<]*)</t>', z.read('xl/sharedStrings.xml').decode()) if 'xl/sharedStrings.xml' in z.namelist() else z.read('xl/worksheets/sheet1.xml').decode()))\nPY").toString();
  ok("Excel xuất được, có cột 'Chồng lấn' và dòng chồng lấn", r.ok() && txt.includes("Chồng lấn BHXH/hệ thống") && txt.includes("Có thể chồng lấn"), txt.slice(0, 200));
  ok("Excel ghi 'tham khảo' ở cột tiền", txt.includes("Tiền nguy cơ (tham khảo)"));
  m.page.on("response", async (x) => { if (x.url().includes("/api/") || x.status() >= 400) consoleErrs.push("API " + x.status() + " " + x.url().slice(BASE.length) + " " + (await x.text().catch(() => "")).slice(0, 100)); });
  m.page.on("pageerror", (e) => consoleErrs.push(String(e).slice(0, 300))); await m.page.goto(BASE + "/bhyt-review"); await m.page.waitForFunction(() => document.body.innerText.includes("cộng tất cả các trang"), null, { timeout: 20000 }).catch(() => null);
  const body = await m.page.innerText("body");
  const probe = await m.page.evaluate(async () => { const r = await fetch("/api/bhyt-review?page=1"); const t = await r.text(); return r.status + " " + t.slice(0, 120); });
  consoleErrs.push("probe " + probe);
  ok("UI hiển thị 'không phải số xuất toán' và phần chồng lấn", body.includes("không phải số xuất toán") && body.includes("chồng lấn"), body.replace(/\n+/g," | ").slice(-300) + " | pageerrors: " + consoleErrs.join(" ; "));
  // Phân quyền
  const v = await login(browser, "viewer@e2e.local");
  r = await v.ctx.request.get(BASE + "/api/bhyt-review"); ok("viewer xem được danh sách", r.status() === 200, r.status());
  r = await v.ctx.request.post(BASE + "/api/bhyt-review/batches", { data: { kind: "SELF_CHECK", label: "x" } }); ok("viewer KHÔNG tạo được lô (403)", r.status() === 403, r.status());
  r = await v.ctx.request.post(BASE + "/api/bhyt-review/import", { multipart: { mode: "preview", file: { name: "v2.csv", mimeType: "text/csv", buffer: v2 } } }); ok("viewer KHÔNG nhập được file (403)", r.status() === 403, r.status());
  const nb = await login(browser, "nobody@e2e.local");
  r = await nb.ctx.request.get(BASE + "/api/bhyt-review"); ok("tài khoản không quyền bị chặn (403)", r.status() === 403, r.status());
  const un = await (await browser.newContext()).request.get(BASE + "/api/bhyt-review"); ok("chưa đăng nhập bị chặn (401)", un.status() === 401, un.status());
  const ot = await login(browser, "other@e2e.local");
  r = await ot.ctx.request.get(BASE + "/api/bhyt-review"); j = await json(r); ok("tổ chức khác không thấy dữ liệu tổ chức A", r.ok() && (j.total ?? j.items?.length ?? 0) === 0 && (j.filtered?.count ?? 0) === 0, JSON.stringify(j.filtered));
  const dp = await login(browser, "dept@e2e.local");
  r = await dp.ctx.request.get(BASE + "/api/bhyt-review"); j = await json(r); ok("tài khoản khoa chưa được gửi ca → không thấy ca chưa gửi", r.ok() && (j.filtered?.count ?? 0) === 0, JSON.stringify(j.filtered));
  r = await dp.ctx.request.post(BASE + "/api/bhyt-review/import", { multipart: { mode: "preview", file: { name: "v2.csv", mimeType: "text/csv", buffer: v2 } } }); ok("tài khoản khoa KHÔNG nhập được (403)", r.status() === 403, r.status());
  await browser.close();
  console.log(`\nKẾT QUẢ: ${passes} PASS, ${fails} FAIL`); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error("LỖI E2E", e); process.exit(1); });
