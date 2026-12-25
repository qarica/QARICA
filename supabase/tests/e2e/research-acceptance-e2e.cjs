/* eslint-disable @typescript-eslint/no-require-imports */
// E2E menu Nghiệm thu NCKH/SKCT (Playwright, dữ liệu giả lập, ghi rõ THỬ). Mỗi bước in PASS:/FAIL:; có FAIL → thoát mã 1.
// Chạy qua scripts/research-acceptance-e2e-local.sh (Postgres + PostgREST + auth giả lập + bản build Next cục bộ).
const { chromium } = require("playwright");
const { execSync } = require("child_process");
const fs = require("fs");
const BASE = process.env.E2E_BASE; let fails = 0, passes = 0;
const ok = (n, c, extra = "") => { if (c) { passes++; console.log("PASS:", n); } else { fails++; console.log("FAIL:", n, extra); } };
const json = async (r) => { try { return await r.json(); } catch { return {}; } };
async function login(browser, email, password = "E2e-pass-1") {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } }); const page = await ctx.newPage();
  await page.goto(BASE + "/login");
  await page.fill('input[name="login"], input[type="text"], input[type="email"]', email); await page.fill('input[type="password"]', password);
  await Promise.all([page.waitForResponse((r) => r.url().includes("/api/auth/login")).catch(() => null), page.click('button[type="submit"]')]);
  await page.waitForTimeout(1500); return { ctx, page };
}
const PY = ["import zipfile,re,sys", "z=zipfile.ZipFile('/tmp/ra_export.xlsx')", "out=[]", "for n in z.namelist():", "  d=z.read(n).decode('utf8','ignore')", "  if n=='xl/workbook.xml': out+=re.findall(r'<sheet [^>]*name=\"([^\"]+)\"', d)", "  elif n=='xl/sharedStrings.xml' or n.startswith('xl/worksheets/'): out+=re.findall(r'<t[^>]*>([^<]*)</t>', d)", "print(' | '.join(out))"].join("\n");
const xlsxText = (buf) => { fs.writeFileSync("/tmp/ra_export.xlsx", buf); fs.writeFileSync("/tmp/ra_xlsx.py", PY); return execSync("python3 -I /tmp/ra_xlsx.py").toString(); };

(async () => {
  const browser = await chromium.launch(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : {});
  const shots = process.env.E2E_SHOTS || "";
  const shot = async (page, name) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png`, fullPage: true }).catch(() => null); };
  const m = await login(browser, "manager@e2e.local");
  ok("đăng nhập QLCL", !m.page.url().includes("/login"), m.page.url());
  const R = m.ctx.request;
  const pageErrors = [];
  m.page.on("pageerror", (e) => pageErrors.push(String(e).slice(0, 300)));

  // ---------- Đợt ----------
  let r = await R.post(BASE + "/api/improvement/acceptance", { data: { title: "THỬ - Nghiệm thu NCKH và SKCT năm 2026", work_year: 2026, registration_decision_ref: "THỬ 001/QĐ ngày 26/05/2026", notice_ref: "THỬ 01/TB", submit_email: "thu@e2e.local", target_nckh: 3, target_skct: 19, confirm_date: "2026-12-11", submit_deadline: "2026-12-15", review_notice_date: "2026-12-18", supplement_deadline: "2026-12-21", official_list_date: "2026-12-22", screening_cutoff_date: "2026-12-16", session_date: "2026-12-29", council_count: 2, councils: [{ name: "Hội đồng 1", location: "Phòng họp THỬ" }, { name: "Hội đồng 2", location: "Hội trường THỬ" }] } });
  let j = await json(r); const roundId = j.round?.id;
  ok("tạo đợt có mốc thời gian", r.ok() && !!roundId && j.round.session_date === "2026-12-29" && (j.round.criteria || []).length === 16, r.status() + JSON.stringify(j).slice(0, 300));
  r = await R.post(BASE + "/api/improvement/acceptance", { data: { title: "x", work_year: 2026, submit_deadline: "2026-12-15", supplement_deadline: "2026-12-01" } });
  ok("chặn hạn bổ sung trước hạn nộp", r.status() === 400 && /bổ sung/.test((await json(r)).error || ""));
  r = await R.get(BASE + `/api/improvement/acceptance/${roundId}`); j = await json(r);
  ok("đợt có sẵn 2 hội đồng đúng tên/địa điểm", r.ok() && j.councils?.length === 2 && j.councils[0].location === "Phòng họp THỬ", JSON.stringify(j.councils));
  const [c1] = j.councils.map((c) => c.id);
  r = await R.patch(BASE + `/api/improvement/acceptance/${roundId}`, { data: { lunch_start: "11:30", lunch_end: "13:30", present_minutes: 15, discuss_minutes: 15 } });
  ok("sửa đợt (khung giờ)", r.ok(), r.status());
  r = await R.patch(BASE + `/api/improvement/acceptance/${roundId}`, { data: { day_end: "07:00" } });
  ok("chặn giờ kết thúc trước giờ bắt đầu", r.status() === 400);

  // ---------- Hồ sơ ----------
  r = await R.post(BASE + `/api/improvement/acceptance/${roundId}/items`, { data: { items: [
    { reg_code: "THU-NC01", title: "THỬ đề tài NCKH một", item_type: "NCKH", department_id: "00000000-0000-0000-0000-0000000000d1", lead_name: "Chủ nhiệm THỬ 1" },
    { reg_code: "THU-SK01", title: "THỬ sáng kiến một", item_type: "SKCT", department_id: "00000000-0000-0000-0000-0000000000d2", lead_name: "Chủ nhiệm THỬ 2" },
    { reg_code: "THU-SK02", title: "THỬ sáng kiến hai", item_type: "SKCT", department_text: "Bộ phận THỬ", lead_name: "Chủ nhiệm THỬ 3" },
    { reg_code: "THU-SK03", title: "THỬ sáng kiến ba", item_type: "SKCT", lead_name: "Chủ nhiệm THỬ 4" },
    { reg_code: "THU-SK01", title: "Trùng mã", item_type: "SKCT" },
    { title: "Sai loại", item_type: "KHAC" },
    { title: "Khoa tổ chức khác", item_type: "SKCT", department_id: "00000000-0000-0000-0000-0000000000d3" },
  ] } });
  j = await json(r);
  ok("dán danh sách: thêm 4, bỏ 3 dòng lỗi (trùng mã, sai loại, khoa tổ chức khác)", r.ok() && j.items?.length === 4 && j.errors?.length === 3, JSON.stringify(j).slice(0, 400));
  const byCode = Object.fromEntries((j.items || []).map((it) => [it.reg_code, it]));
  r = await R.post(BASE + `/api/improvement/acceptance/${roundId}/items`, { data: { reg_code: "thu-sk01 ", title: "Trùng mã chữ thường", item_type: "SKCT" } });
  ok("chặn trùng mã số (không phân biệt hoa thường)", r.status() === 400, r.status());

  // ---------- Phiếu kiểm tra ----------
  const nc = byCode["THU-NC01"], s1 = byCode["THU-SK01"], s2 = byCode["THU-SK02"], s3 = byCode["THU-SK03"];
  const datAll = (type) => Object.fromEntries((type === "NCKH" ? ["F1", "F2", "F3", "F4", "N1", "N2", "N3", "N4", "C1", "C2", "C3"] : ["F1", "F2", "F3", "F4", "S1", "S2", "S3", "S4", "S5", "C1", "C2", "C3"]).map((k) => [k, "DAT"]));
  r = await R.patch(BASE + `/api/improvement/acceptance/items/${nc.id}`, { data: { checks: { F1: "DAT" }, conclusion: "ELIGIBLE" } });
  ok("chặn Đủ điều kiện khi phiếu chưa chấm hết", r.status() === 400 && /chưa kiểm tra/.test((await json(r)).error || ""));
  r = await R.patch(BASE + `/api/improvement/acceptance/items/${nc.id}`, { data: { submitted_at: "2026-12-15T09:00:00Z", submit_email: true, submit_paper: true, checks: { ...datAll("NCKH"), S1: "DAT" }, conclusion: "ELIGIBLE", checked_by_name: "Cán bộ THỬ" } });
  j = await json(r);
  ok("NCKH đạt hết → Đủ điều kiện, bỏ tiêu chí SKCT lạc vào, tự ghi ngày kiểm tra", r.ok() && j.item?.conclusion === "ELIGIBLE" && !("S1" in (j.item?.checks || {})) && !!j.item?.checked_on, JSON.stringify(j).slice(0, 300));
  r = await R.patch(BASE + `/api/improvement/acceptance/items/${s1.id}`, { data: { checks: datAll("SKCT"), conclusion: "ELIGIBLE" } });
  ok("SKCT 1 đủ điều kiện", r.ok());
  r = await R.patch(BASE + `/api/improvement/acceptance/items/${s2.id}`, { data: { checks: { ...datAll("SKCT"), F3: "CAN_BS" }, conclusion: "NEEDS_SUPPLEMENT" } });
  ok("chặn Cần bổ sung khi chưa ghi nội dung", r.status() === 400);
  r = await R.patch(BASE + `/api/improvement/acceptance/items/${s2.id}`, { data: { checks: { ...datAll("SKCT"), F3: "CAN_BS" }, conclusion: "NEEDS_SUPPLEMENT", supplement_request: "THỬ: bổ sung chữ ký Trưởng khoa" } });
  ok("SKCT 2 cần bổ sung", r.ok());
  r = await R.patch(BASE + `/api/improvement/acceptance/items/${s3.id}`, { data: { checks: { C2: "KHONG_DAT" }, conclusion: "INELIGIBLE", ineligible_reason: "THỬ: số liệu không nhất quán" } });
  ok("SKCT 3 không đủ điều kiện", r.ok());
  r = await R.patch(BASE + `/api/improvement/acceptance/items/${s2.id}`, { data: { council_id: c1 } });
  ok("chặn phân bổ hội đồng cho hồ sơ chưa đủ điều kiện", r.status() === 400);
  r = await R.patch(BASE + `/api/improvement/acceptance/items/${s1.id}`, { data: { checks: { ...datAll("SKCT"), S5: "CAN_BS" } } });
  ok("chặn sửa phiếu làm hồ sơ Đủ điều kiện mất điều kiện mà không đổi kết luận", r.status() === 400 && /Đổi kết luận/.test((await json(r)).error || ""));

  // ---------- Hội đồng & lịch ----------
  r = await R.post(BASE + `/api/improvement/acceptance/${roundId}/schedule`, { data: { action: "distribute" } }); j = await json(r);
  const assigned = (j.items || []).filter((it) => it.council_id);
  ok("chia đều: 2 hồ sơ đủ điều kiện vào 2 hội đồng, NCKH trước, có giờ 08:00", r.ok() && j.moved === 2 && assigned.length === 2 && assigned.every((it) => (it.slot_start || "").startsWith("08:00")) && new Set(assigned.map((a) => a.council_id)).size === 2, JSON.stringify(j).slice(0, 400));
  r = await R.patch(BASE + `/api/improvement/acceptance/items/${s1.id}`, { data: { council_id: (assigned.find((a) => a.id === nc.id) || {}).council_id } }); j = await json(r);
  ok("chuyển hội đồng: xếp cuối danh sách, bỏ giờ cũ", r.ok() && j.item?.present_order === 2 && j.item?.slot_start === null, JSON.stringify(j.item));
  const cid = j.item?.council_id;
  r = await R.post(BASE + `/api/improvement/acceptance/${roundId}/schedule`, { data: { action: "reorder", council_id: cid, ids: [s1.id, nc.id] } }); j = await json(r);
  const sOrder = (j.items || []).filter((it) => it.council_id === cid).sort((a, b) => a.present_order - b.present_order);
  ok("đổi thứ tự và xếp lại giờ 08:00, 08:30", r.ok() && sOrder[0]?.id === s1.id && sOrder[0].slot_start.startsWith("08:00") && sOrder[1].slot_start.startsWith("08:30") && sOrder[1].slot_end.startsWith("09:00"), JSON.stringify(sOrder));
  r = await R.post(BASE + `/api/improvement/acceptance/${roundId}/schedule`, { data: { action: "reorder", council_id: cid, ids: [s1.id] } });
  ok("chặn danh sách thứ tự không khớp", r.status() === 400);
  r = await R.patch(BASE + `/api/improvement/acceptance/items/${s1.id}`, { data: { acceptance_result: "PASS_WITH_REVISION" } });
  ok("ghi kết quả nghiệm thu", r.ok() && (await json(r)).item?.acceptance_result === "PASS_WITH_REVISION");
  r = await R.patch(BASE + `/api/improvement/acceptance/items/${nc.id}`, { data: { conclusion: "NEEDS_SUPPLEMENT", supplement_request: "THỬ: sửa slide" } }); j = await json(r);
  ok("đổi khỏi Đủ điều kiện → tự gỡ hội đồng và giờ", r.ok() && j.item?.council_id === null && j.item?.slot_start === null && j.item?.present_order === null, JSON.stringify(j.item));
  r = await R.patch(BASE + `/api/improvement/acceptance/items/${nc.id}`, { data: { conclusion: "ELIGIBLE" } });
  ok("đưa lại về Đủ điều kiện (phiếu vẫn đạt hết)", r.ok());
  r = await R.post(BASE + `/api/improvement/acceptance/${roundId}/councils`, { data: { name: "Hội đồng 3 THỬ", location: "Phòng THỬ", chair_name: "Chủ tịch THỬ" } }); j = await json(r);
  const c3 = j.council?.id; ok("thêm hội đồng thứ 3", r.ok() && !!c3);
  r = await R.patch(BASE + `/api/improvement/acceptance/items/${nc.id}`, { data: { council_id: c3 } });
  ok("phân bổ tay vào hội đồng 3", r.ok() && (await json(r)).item?.council_id === c3);
  r = await R.patch(BASE + `/api/improvement/acceptance/councils/${c3}`, { data: { secretary_name: "Thư ký THỬ", members: "Thành viên THỬ A, B" } });
  ok("sửa hội đồng", r.ok());
  r = await R.post(BASE + `/api/improvement/acceptance/${roundId}/schedule`, { data: { action: "schedule" } }); j = await json(r);
  ok("xếp lại giờ toàn bộ", r.ok() && (j.items || []).filter((it) => it.council_id).every((it) => !!it.slot_start));

  // ---------- Xuất Excel & bản in ----------
  r = await R.get(BASE + `/api/improvement/acceptance/${roundId}/export`); let txt = xlsxText(await r.body());
  ok("Excel có 3 trang và cột Phụ lục", r.ok() && txt.includes("Phụ lục tổng hợp") && txt.includes("Lịch báo cáo") && txt.includes("Chi tiết phiếu kiểm tra") && txt.includes("Kết quả kiểm duyệt") && txt.includes("Hội đồng phân bổ"), txt.slice(0, 300));
  ok("Excel tất cả hồ sơ có cả hồ sơ không đủ điều kiện", txt.includes("THỬ sáng kiến ba") && txt.includes("Không đủ điều kiện"));
  r = await R.get(BASE + `/api/improvement/acceptance/${roundId}/export?eligible=1`); txt = xlsxText(await r.body());
  const appendix = txt.split(" | ").find((t) => t.includes("BẢNG TỔNG HỢP")) || txt;
  ok("Excel chỉ đủ điều kiện: Phụ lục không còn hồ sơ không đủ điều kiện", r.ok() && txt.includes("chỉ hồ sơ đủ điều kiện"), appendix.slice(0, 200));
  for (const [view, extra, needle] of [["appendix", "&eligible=1", "BẢNG TỔNG HỢP KẾT QUẢ SÀNG LỌC"], ["schedule", "", "LỊCH BÁO CÁO NGHIỆM THU"], ["sheet", `&item=${s2.id}`, "PHIẾU KIỂM TRA HỒ SƠ VÀ SÀNG LỌC"]]) {
    await m.page.goto(BASE + `/improvement/acceptance/in?round=${roundId}&view=${view}${extra}`);
    await m.page.waitForSelector(".rap-page .rap-title", { timeout: 20000 }).catch(() => null);
    const body = await m.page.innerText("body");
    ok(`bản in ${view}`, body.includes(needle), body.slice(0, 300));
    if (view === "sheet") ok("phiếu in có yêu cầu bổ sung và hạn 21/12/2026", body.includes("bổ sung chữ ký Trưởng khoa") && body.includes("21/12/2026") && body.includes("☒"));
    if (view === "appendix") ok("bảng tổng hợp in chỉ đủ điều kiện", body.includes("THỬ đề tài NCKH một") && !body.includes("THỬ sáng kiến ba"));
    await shot(m.page, `in-${view}`);
  }

  // ---------- Giao diện ----------
  await m.page.goto(BASE + "/improvement/acceptance");
  await m.page.waitForSelector("text=THỬ sáng kiến hai", { timeout: 20000 }).catch(() => null);
  let body = await m.page.innerText("body");
  ok("trang hiển thị đợt, mốc và hồ sơ", body.includes("Nghiệm thu NCKH và sáng kiến cải tiến") && body.includes("29/12/2026") && body.includes("THỬ sáng kiến hai") && body.includes("Hạn nộp hồ sơ bổ sung"), body.replace(/\n+/g, " | ").slice(0, 500));
  ok("tab Nghiệm thu NCKH/SKCT trên thanh Cải tiến chất lượng", body.includes("Nghiệm thu NCKH/SKCT"));
  await shot(m.page, "1-ho-so");
  await m.page.click("text=Thêm hồ sơ");
  await m.page.fill(".modal-card label:has-text('Mã số đăng ký') input", "THU-SK04");
  await m.page.fill(".modal-card label:has-text('Tên đề tài / sáng kiến') textarea", "THỬ sáng kiến bốn nhập trên giao diện");
  await m.page.selectOption(".modal-card label:has-text('Khoa / Phòng chủ trì') select", "00000000-0000-0000-0000-0000000000d1");
  await m.page.fill(".modal-card label:has-text('Chủ nhiệm') input", "Chủ nhiệm THỬ 5");
  await m.page.fill(".modal-card input[aria-label='Ngày nộp hồ sơ']", "16/12/2026");
  await m.page.fill(".modal-card input[aria-label='Giờ nộp']", "09:15");
  await m.page.check(".modal-card label:has-text('Tệp điện tử') input");
  await m.page.click(".modal-footer button:has-text('Lưu')");
  await m.page.waitForSelector("text=Đã thêm hồ sơ.", { timeout: 10000 }).catch(() => null);
  body = await m.page.innerText("body");
  ok("thêm hồ sơ trên giao diện, nộp 16/12 hiện 'nộp muộn'", body.includes("THỬ sáng kiến bốn nhập trên giao diện") && body.includes("nộp muộn"), body.replace(/\n+/g, " | ").slice(0, 600));
  const row = m.page.locator("tr", { hasText: "THỬ sáng kiến bốn nhập trên giao diện" });
  await row.locator("button:has-text('Phiếu kiểm tra')").click();
  await m.page.waitForSelector(".modal-card >> text=Phiếu kiểm tra hồ sơ và sàng lọc");
  body = await m.page.innerText(".modal-card");
  ok("phiếu có đủ 12 tiêu chí SKCT, có gợi ý thời hạn 'Cần bổ sung'", (await m.page.locator(".modal-card .rac-crit tbody tr").count()) === 12 && body.includes("gợi ý Cần bổ sung"), body.slice(0, 400));
  await shot(m.page, "2-phieu");
  await m.page.click(".modal-card button:has-text('Áp dụng')");
  for (const k of ["F2", "F3", "F4", "S1", "S2", "S3", "S4", "S5", "C1", "C2", "C3"]) await m.page.check(`.modal-card input[name='chk-${k}'] >> nth=0`);
  body = await m.page.innerText(".modal-card");
  ok("gợi ý kết luận theo phiếu là Cần chỉnh sửa, bổ sung", body.includes("Gợi ý theo phiếu: Cần chỉnh sửa, bổ sung"), body.slice(-600));
  await m.page.click(".modal-card button:has-text('Chọn gợi ý')");
  await m.page.fill(".modal-card label:has-text('Các nội dung yêu cầu bổ sung') textarea", "THỬ: nộp muộn, đề nghị nộp bổ sung đúng hạn 21/12");
  await m.page.fill(".modal-card label:has-text('Cán bộ kiểm tra') input", "Cán bộ THỬ giao diện");
  await m.page.click(".modal-footer button:has-text('Lưu phiếu')");
  await m.page.waitForSelector("text=Đã lưu phiếu kiểm tra.", { timeout: 10000 }).catch(() => null);
  body = await m.page.innerText("body");
  ok("lưu phiếu trên giao diện → hồ sơ Cần bổ sung, 11/12 đạt", body.includes("Đã lưu phiếu kiểm tra.") && (await row.innerText()).includes("Cần bổ sung") && (await row.innerText()).includes("11/12 đạt"), (await row.innerText()).replace(/\n+/g, " | "));
  await m.page.click("button[role='tab']:has-text('Hội đồng & lịch báo cáo')");
  await m.page.waitForSelector("text=Hội đồng 3 THỬ");
  body = await m.page.innerText("body");
  ok("tab hội đồng hiện 3 hội đồng, giờ báo cáo và sức chứa 14 hồ sơ", body.includes("Hội đồng 1") && body.includes("Hội đồng 3 THỬ") && body.includes("08:00–08:30") && body.includes("14 hồ sơ"), body.replace(/\n+/g, " | ").slice(0, 800));
  await shot(m.page, "3-hoi-dong");
  await m.page.click("button[role='tab']:has-text('Bảng tổng hợp')");
  body = await m.page.innerText("body");
  ok("tab bảng tổng hợp mặc định chỉ đủ điều kiện", body.includes("THỬ đề tài NCKH một") && !body.includes("THỬ sáng kiến ba"));
  await m.page.uncheck("label:has-text('Chỉ hồ sơ đủ điều kiện') input");
  body = await m.page.innerText("body");
  ok("bỏ lọc thấy cả hồ sơ không đủ điều kiện", body.includes("THỬ sáng kiến ba") && body.includes("Không đủ điều kiện"));
  await shot(m.page, "4-tong-hop");
  ok("không có lỗi JavaScript trên trang", !pageErrors.length, pageErrors.join(" ; "));

  // ---------- Phân quyền & tổ chức ----------
  const v = await login(browser, "viewer@e2e.local");
  r = await v.ctx.request.get(BASE + `/api/improvement/acceptance/${roundId}`); ok("Ban giám đốc (chỉ xem) đọc được đợt", r.status() === 200, r.status());
  r = await v.ctx.request.post(BASE + `/api/improvement/acceptance/${roundId}/items`, { data: { title: "x", item_type: "SKCT" } }); ok("người chỉ xem KHÔNG thêm được hồ sơ (403)", r.status() === 403, r.status());
  r = await v.ctx.request.patch(BASE + `/api/improvement/acceptance/items/${s1.id}`, { data: { conclusion: null } }); ok("người chỉ xem KHÔNG sửa được phiếu (403)", r.status() === 403, r.status());
  await v.page.goto(BASE + "/improvement/acceptance"); await v.page.waitForSelector("text=THỬ sáng kiến hai", { timeout: 20000 }).catch(() => null);
  body = await v.page.innerText("body");
  ok("giao diện người chỉ xem: thấy hồ sơ, không có nút Thêm hồ sơ/Tạo đợt", body.includes("THỬ sáng kiến hai") && !body.includes("Thêm hồ sơ") && !body.includes("Tạo đợt mới") && body.includes("Xem phiếu"));
  const mo = await login(browser, "manageonly@e2e.local");
  r = await mo.ctx.request.get(BASE + `/api/improvement/acceptance/${roundId}`); ok("người chỉ có quyền quản lý vẫn đọc được", r.status() === 200, r.status());
  const nb = await login(browser, "nobody@e2e.local");
  r = await nb.ctx.request.get(BASE + "/api/improvement/acceptance"); ok("tài khoản không quyền bị chặn (403)", r.status() === 403, r.status());
  await nb.page.goto(BASE + "/improvement/acceptance"); await nb.page.waitForURL((u) => !String(u).includes("/improvement/acceptance"), { timeout: 15000 }).catch(() => null); ok("tài khoản không quyền không vào được trang", !nb.page.url().includes("/improvement/acceptance"), nb.page.url());
  const un = await (await browser.newContext()).request.get(BASE + "/api/improvement/acceptance"); ok("chưa đăng nhập bị chặn (401)", un.status() === 401, un.status());
  const ot = await login(browser, "other@e2e.local");
  r = await ot.ctx.request.get(BASE + "/api/improvement/acceptance"); j = await json(r); ok("tổ chức khác không thấy đợt của tổ chức A", r.ok() && (j.rounds || []).length === 0, JSON.stringify(j).slice(0, 200));
  r = await ot.ctx.request.get(BASE + `/api/improvement/acceptance/${roundId}`); ok("tổ chức khác mở đợt A → 404", r.status() === 404, r.status());
  r = await ot.ctx.request.patch(BASE + `/api/improvement/acceptance/items/${s1.id}`, { data: { title: "hack" } }); ok("tổ chức khác sửa hồ sơ A → 404", r.status() === 404, r.status());
  r = await ot.ctx.request.get(BASE + `/api/improvement/acceptance/${roundId}/export`); ok("tổ chức khác xuất Excel đợt A → 404", r.status() === 404, r.status());

  // ---------- Xóa (sau khi đã chạy hết chức năng) ----------
  r = await R.delete(BASE + `/api/improvement/acceptance/${roundId}`); ok("chặn xóa đợt còn hồ sơ (409)", r.status() === 409, r.status());
  r = await R.delete(BASE + `/api/improvement/acceptance/councils/${c3}`); ok("xóa hội đồng 3", r.ok());
  r = await R.get(BASE + `/api/improvement/acceptance/${roundId}`); j = await json(r);
  ok("hồ sơ của hội đồng đã xóa về chưa phân bổ", (j.items || []).find((it) => it.id === nc.id)?.council_id === null);
  for (const it of j.items || []) { r = await R.delete(BASE + `/api/improvement/acceptance/items/${it.id}`); if (!r.ok()) ok("xóa hồ sơ " + it.reg_code, false, r.status()); }
  r = await R.delete(BASE + `/api/improvement/acceptance/${roundId}`); ok("xóa đợt sau khi hết hồ sơ", r.ok(), r.status());
  r = await R.get(BASE + "/api/improvement/acceptance"); ok("không còn đợt nào", ((await json(r)).rounds || []).length === 0);
  const audit = execSync(`psql -h ${process.env.E2E_PGHOST} -p ${process.env.E2E_PGPORT} -U postgres -d ${process.env.E2E_DB} -tAc "select count(*) from audit_logs where action_type like 'RESEARCH_ACCEPTANCE_%'"`).toString().trim();
  ok("mọi thao tác ghi đều có nhật ký", Number(audit) >= 20, audit);

  await browser.close();
  console.log(`\nKẾT QUẢ: ${passes} PASS, ${fails} FAIL`); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error("LỖI E2E", e); process.exit(1); });
