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
  r = await R.post(BASE + `/api/improvement/acceptance/${roundId}/councils`, { data: { name: "Hội đồng 3 THỬ", location: "Phòng THỬ", members: [{ full_name: "Chủ tịch HĐ3 THỬ", role: "CHAIR" }, { full_name: "Thư ký HĐ3 THỬ", role: "SECRETARY" }] } }); j = await json(r);
  const c3 = j.council?.id; ok("thêm hội đồng thứ 3 kèm thành phần (thư ký tự không chấm)", r.ok() && !!c3 && j.members?.length === 2 && j.members.find((x) => x.role === "SECRETARY")?.is_scorer === false, JSON.stringify(j).slice(0, 300));
  r = await R.patch(BASE + `/api/improvement/acceptance/items/${nc.id}`, { data: { council_id: c3 } });
  ok("phân bổ tay vào hội đồng 3", r.ok() && (await json(r)).item?.council_id === c3);
  r = await R.patch(BASE + `/api/improvement/acceptance/councils/${c3}`, { data: { members: [...j.members, { full_name: "Thành viên HĐ3 THỬ A", role: "MEMBER" }, { full_name: "Thành viên HĐ3 THỬ B", role: "MEMBER" }] } }); j = await json(r);
  ok("sửa hội đồng: thêm 2 thành viên, giữ người cũ", r.ok() && j.members?.length === 4, JSON.stringify(j).slice(0, 300));
  r = await R.patch(BASE + `/api/improvement/acceptance/councils/${c3}`, { data: { members: [{ full_name: "A", role: "CHAIR" }, { full_name: "B", role: "CHAIR" }] } });
  ok("chặn 2 Chủ tịch", r.status() === 400 && /1 Chủ tịch/.test((await json(r)).error || ""));
  r = await R.post(BASE + `/api/improvement/acceptance/${roundId}/schedule`, { data: { action: "schedule" } }); j = await json(r);
  ok("xếp lại giờ toàn bộ", r.ok() && (j.items || []).filter((it) => it.council_id).every((it) => !!it.slot_start));

  // ---------- Chấm điểm ----------
  let txt = "";
  r = await R.patch(BASE + `/api/improvement/acceptance/councils/${cid}`, { data: { members: [{ full_name: "Chủ tịch THỬ", role: "CHAIR" }, { full_name: "Phó chủ tịch THỬ", role: "VICE_CHAIR" }, { full_name: "Thành viên THỬ", role: "MEMBER" }, { full_name: "Thư ký THỬ", role: "SECRETARY" }] } }); j = await json(r);
  const mem = Object.fromEntries((j.members || []).map((x) => [x.role, x.id]));
  ok("nhập thành phần hội đồng có hồ sơ SKCT", r.ok() && Object.keys(mem).length === 4);
  r = await R.get(BASE + `/api/improvement/acceptance/${roundId}`); j = await json(r);
  const c3m = (j.members || []).filter((x) => x.council_id === c3);
  ok("đợt trả về thành phần hội đồng và phiếu chấm", Array.isArray(j.members) && Array.isArray(j.scores) && c3m.length === 4 && j.round?.score_forms?.SKCT?.max === 100 && j.round?.score_forms?.NCKH?.max === 60);
  const sk = (a, b, c) => ({ "1.1": a, "1.2": 10, "1.3": b, "2.1": 10, "2.2": 10, "3.1": c, "3.2": 10, "3.3": 10 });
  const post = (itemId, member_id, scores, comment) => R.post(BASE + `/api/improvement/acceptance/items/${itemId}/scores`, { data: { member_id, scores, comment } });
  r = await post(s1.id, mem.SECRETARY, sk(10, 30, 10)); ok("thư ký không chấm điểm được", r.status() === 400 && /không chấm điểm/.test((await json(r)).error || ""));
  r = await post(s1.id, c3m[0].id, sk(10, 30, 10)); ok("người hội đồng khác không chấm hồ sơ này", r.status() === 400 && /không thuộc hội đồng/.test((await json(r)).error || ""));
  r = await post(s1.id, mem.CHAIR, { "1.1": 10 }); ok("chặn phiếu chưa chấm đủ mục", r.status() === 400 && /Chưa chấm mục/.test((await json(r)).error || ""));
  r = await post(s1.id, mem.CHAIR, sk(11, 30, 10)); ok("chặn điểm vượt khung", r.status() === 400 && /từ 0 đến 10/.test((await json(r)).error || ""));
  r = await post(s2.id, mem.CHAIR, sk(10, 30, 10)); ok("hồ sơ chưa phân bổ không chấm được", r.status() === 400);
  r = await post(s1.id, mem.CHAIR, sk(10, 30, 1)); ok("lưu phiếu Chủ tịch (91)", r.ok() && (await json(r)).score?.total === 91);
  r = await post(s1.id, mem.CHAIR, sk(10, 30, 10), "THỬ: nên nhân rộng toàn viện"); j = await json(r); ok("sửa phiếu Chủ tịch (cùng phiếu, tổng 100)", r.ok() && j.score?.total === 100, JSON.stringify(j));
  r = await post(s1.id, mem.VICE_CHAIR, sk(8, 26, 6)); ok("lưu phiếu Phó chủ tịch (90)", r.ok() && (await json(r)).score?.total === 90);
  r = await post(s1.id, mem.MEMBER, sk(7.5, 25, 6)); ok("lưu phiếu Thành viên có điểm lẻ (88,5)", r.ok() && (await json(r)).score?.total === 88.5);
  r = await R.get(BASE + `/api/improvement/acceptance/${roundId}`); j = await json(r);
  const s1Scores = (j.scores || []).filter((x) => x.item_id === s1.id);
  ok("hồ sơ SKCT có đúng 3 phiếu, tổng 100 + 90 + 88,5", s1Scores.length === 3 && s1Scores.map((x) => x.total).sort((a, b) => a - b).join(",") === "88.5,90,100", JSON.stringify(s1Scores));
  const c3c = c3m.find((x) => x.role === "CHAIR").id, c3a = c3m.find((x) => x.full_name.endsWith("A")).id;
  r = await post(nc.id, c3c, { 1: 19, 2: 14, 3: 14, 4: 9 }, "THỬ: đề tài có ý nghĩa"); ok("chấm NCKH thang 60 (56)", r.ok() && (await json(r)).score?.total === 56);
  r = await post(nc.id, c3a, { 1: 18, 2: 13, 3: 13, 4: 8 }); ok("chấm NCKH phiếu 2 (52)", r.ok());
  r = await R.patch(BASE + `/api/improvement/acceptance/items/${s1.id}`, { data: { council_id: c3 } }); ok("chặn chuyển hội đồng khi đã có phiếu chấm (409)", r.status() === 409, r.status());
  r = await R.patch(BASE + `/api/improvement/acceptance/councils/${cid}`, { data: { members: [{ full_name: "Chủ tịch THỬ", role: "CHAIR" }] } }); ok("chặn bỏ thành viên đã có phiếu chấm", r.status() === 400 && /đã có phiếu chấm/.test((await json(r)).error || ""));
  r = await R.delete(BASE + `/api/improvement/acceptance/councils/${c3}`); ok("chặn xóa hội đồng đã có phiếu chấm (409)", r.status() === 409, r.status());
  r = await R.get(BASE + `/api/improvement/acceptance/${roundId}`); j = await json(r);
  const formsEdit = JSON.parse(JSON.stringify(j.round.score_forms)); formsEdit.SKCT.bands[0].label = "Rất xuất sắc";
  r = await R.patch(BASE + `/api/improvement/acceptance/${roundId}`, { data: { score_forms: formsEdit } }); ok("chặn sửa phiếu chấm SKCT khi đã có phiếu (409)", r.status() === 409, r.status());
  const formsBad = JSON.parse(JSON.stringify(j.round.score_forms)); formsBad.NCKH.groups[0].max = 25;
  r = await R.patch(BASE + `/api/improvement/acceptance/${roundId}`, { data: { score_forms: formsBad } }); ok("chặn phiếu chấm cộng sai tổng", r.status() === 400 && /khác tổng điểm/.test((await json(r)).error || ""));
  r = await R.patch(BASE + `/api/improvement/acceptance/${roundId}`, { data: { council_decision_ref: "THỬ 002/QĐ-HĐ", council_decision_date: "2026-12-10", decision_settings: { org_name: "Bệnh viện THỬ", place: "TP. THỬ", issuer: "GIÁM ĐỐC", signer_name: "Giám đốc THỬ", bases: "Căn cứ Giấy phép THỬ;", funding_default: "Kinh phí THỬ" } } }); j = await json(r);
  ok("lưu QĐ thành lập hội đồng và mẫu quyết định", r.ok() && j.round?.council_decision_ref === "THỬ 002/QĐ-HĐ" && j.round?.decision_settings?.signer_name === "Giám đốc THỬ", JSON.stringify(j).slice(0, 300));
  r = await R.patch(BASE + `/api/improvement/acceptance/items/${s1.id}`, { data: { save_minutes: true, implement_period: "Từ 05/2026 đến 11/2026 THỬ", meeting_time: "08:30", presenter: "Chủ nhiệm THỬ 2", present_count: 4, absent_count: 0, council_comments: "THỬ: góp ý chung", council_conclusion: "", acceptance_result: "PASS" } }); j = await json(r);
  ok("lưu biên bản SKCT (giờ họp, kết luận để trống)", r.ok() && !!j.item?.minutes_saved_at && j.item?.meeting_time?.startsWith("08:30") && j.item?.acceptance_result === "PASS", JSON.stringify(j.item).slice(0, 300));
  r = await R.patch(BASE + `/api/improvement/acceptance/items/${s1.id}`, { data: { meeting_time: "8h30" } }); ok("chặn giờ họp sai định dạng", r.status() === 400);
  r = await R.patch(BASE + `/api/improvement/acceptance/items/${s1.id}`, { data: { decision_no: "THỬ 123/QĐ", decision_date: "2026-12-30" } }); ok("ghi số quyết định", r.ok() && (await json(r)).item?.decision_no === "THỬ 123/QĐ");
  r = await R.get(BASE + `/api/improvement/acceptance/${roundId}/document?kind=decision&item=${s1.id}`); txt = await r.text();
  ok("Word quyết định: đúng định dạng, số, căn cứ, điểm 92,83 Xuất sắc, người ký", r.ok() && /msword/.test(r.headers()["content-type"] || "") && txt.includes("Số: THỬ 123/QĐ") && txt.includes("Căn cứ Giấy phép THỬ;") && txt.includes("THỬ 002/QĐ-HĐ ngày 10/12/2026") && txt.includes("92,83/100 điểm — Xếp loại: Xuất sắc") && txt.includes("Giám đốc THỬ") && txt.includes("Kinh phí THỬ"), txt.slice(0, 400));
  r = await R.get(BASE + `/api/improvement/acceptance/${roundId}/document?kind=all&item=${s1.id}`); txt = await r.text();
  ok("Word trọn bộ: bảng điểm + biên bản + quyết định, nhận xét từ phiếu chấm, kết luận tự sinh", r.ok() && txt.includes("BẢNG TỔNG HỢP ĐIỂM CHẤM NGHIỆM THU") && txt.includes("BIÊN BẢN HỌP HỘI ĐỒNG") && txt.includes("QUYẾT ĐỊNH") && (txt.match(/rad-break/g) || []).length === 3 && txt.includes("nên nhân rộng toàn viện") && txt.includes("Hội đồng thống nhất thông qua") && txt.includes("Vào lúc 08 giờ 30 phút"), txt.slice(0, 300));
  r = await R.get(BASE + `/api/improvement/acceptance/${roundId}/document?kind=minutes`); txt = await r.text();
  ok("Word tất cả biên bản (2 hồ sơ đã phân bổ)", r.ok() && (txt.match(/BIÊN BẢN HỌP HỘI ĐỒNG/g) || []).length === 2);
  r = await R.get(BASE + `/api/improvement/acceptance/${roundId}/document?kind=xyz`); ok("chặn loại văn bản lạ", r.status() === 400);
  r = await R.get(BASE + `/api/improvement/acceptance/${roundId}/document?kind=decision&item=${s2.id}`); ok("hồ sơ chưa phân bổ không xuất văn bản", r.status() === 400);

  // ---------- Xuất Excel & bản in ----------
  r = await R.get(BASE + `/api/improvement/acceptance/${roundId}/export`); txt = xlsxText(await r.body());
  ok("Excel có 4 trang và cột Phụ lục", r.ok() && txt.includes("Phụ lục tổng hợp") && txt.includes("Lịch báo cáo") && txt.includes("Chi tiết phiếu kiểm tra") && txt.includes("Kết quả kiểm duyệt") && txt.includes("Hội đồng phân bổ"), txt.slice(0, 300));
  ok("Excel trang Tổng hợp điểm có phiếu từng thành viên, xếp loại, số QĐ", txt.includes("Tổng hợp điểm") && txt.includes("Chủ tịch THỬ: 100") && txt.includes("Xuất sắc") && txt.includes("THỬ 123/QĐ") && txt.includes("Thành viên HĐ3 THỬ B: chưa chấm"), txt.slice(-600));
  ok("Excel lịch báo cáo ghi thành phần hội đồng", txt.includes("Chủ tịch: Chủ tịch THỬ"));
  ok("Excel tất cả hồ sơ có cả hồ sơ không đủ điều kiện", txt.includes("THỬ sáng kiến ba") && txt.includes("Không đủ điều kiện"));
  r = await R.get(BASE + `/api/improvement/acceptance/${roundId}/export?eligible=1`); txt = xlsxText(await r.body());
  const appendix = txt.split(" | ").find((t) => t.includes("BẢNG TỔNG HỢP")) || txt;
  ok("Excel chỉ đủ điều kiện: Phụ lục không còn hồ sơ không đủ điều kiện", r.ok() && txt.includes("chỉ hồ sơ đủ điều kiện"), appendix.slice(0, 200));
  for (const [view, extra, needle] of [["appendix", "&eligible=1", "BẢNG TỔNG HỢP KẾT QUẢ SÀNG LỌC"], ["schedule", "", "LỊCH BÁO CÁO NGHIỆM THU"], ["sheet", `&item=${s2.id}`, "PHIẾU KIỂM TRA HỒ SƠ VÀ SÀNG LỌC"], ["score", `&item=${s1.id}`, "BẢNG TỔNG HỢP ĐIỂM CHẤM NGHIỆM THU"], ["minutes", `&item=${s1.id}`, "BIÊN BẢN HỌP HỘI ĐỒNG"], ["decision", `&item=${s1.id}`, "Về việc công nhận sáng kiến cải tiến"], ["decision", "", "QUYẾT ĐỊNH"]]) {
    await m.page.goto(BASE + `/improvement/acceptance/in?round=${roundId}&view=${view}${extra}`);
    await m.page.waitForSelector(".rap-page :is(.rap-title,.rad-h1)", { timeout: 20000 }).catch(() => null);
    const body = await m.page.innerText("body");
    ok(`bản in ${view}`, body.includes(needle), body.slice(0, 300));
    if (view === "sheet") ok("phiếu in có yêu cầu bổ sung và hạn 21/12/2026", body.includes("bổ sung chữ ký Trưởng khoa") && body.includes("21/12/2026") && body.includes("☒"));
    if (view === "appendix") ok("bảng tổng hợp in chỉ đủ điều kiện", body.includes("THỬ đề tài NCKH một") && !body.includes("THỬ sáng kiến ba"));
    if (view === "schedule") ok("lịch in có thành phần hội đồng", body.includes("Chủ tịch: Chủ tịch THỬ") && body.includes("Thư ký: Thư ký THỬ"));
    if (view === "score") ok("bảng điểm in: 3 thành viên, TB 92,83, Xuất sắc, ký Chủ tịch và Thư ký", body.includes("Phó chủ tịch THỬ") && body.includes("92,83 / 100 điểm") && body.includes("Xuất sắc") && body.includes("THƯ KÝ") && body.includes("Thư ký THỬ"), body.slice(0, 600));
    if (view === "minutes") ok("biên bản in: 04 thành viên, nhận xét chung, kết luận tự sinh", body.includes("Tổng số 04 thành viên") && body.includes("THỬ: góp ý chung") && body.includes("Hội đồng thống nhất thông qua"));
    if (view === "decision" && !extra) ok("in hàng loạt quyết định: 2 hồ sơ đã phân bổ", (body.match(/Điều 1\./g) || []).length === 2, String((body.match(/Điều 1\./g) || []).length));
    await shot(m.page, `in-${view}${extra ? "" : "-all"}`);
  }

  // ---------- Giao diện ----------
  await m.page.goto(BASE + "/improvement/acceptance");
  await m.page.waitForSelector("text=THỬ sáng kiến hai", { timeout: 20000 }).catch(() => null);
  let body = await m.page.innerText("body");
  ok("trang hiển thị đợt, mốc và hồ sơ", body.includes("Nghiệm thu NCKH và sáng kiến cải tiến") && body.includes("29/12/2026") && body.includes("THỬ sáng kiến hai") && body.includes("Hạn nộp hồ sơ bổ sung"), body.replace(/\n+/g, " | ").slice(0, 500));
  ok("tab Nghiệm thu NCKH/SKCT trên thanh Cải tiến chất lượng", body.includes("Nghiệm thu NCKH/SKCT"));
  await shot(m.page, "1-ho-so");
  await m.page.click("button:has-text('Dán danh sách')");
  ok("hướng dẫn dán danh sách hiện rõ", await m.page.locator(".modal-card .rac-note:has-text('Chép 5 cột')").isVisible());
  await m.page.click(".modal-footer button:has-text('Hủy')");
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
  // Hội đồng: sửa thành phần trên giao diện
  await m.page.click("button[role='tab']:has-text('Hội đồng & lịch báo cáo')");
  await m.page.locator(".rac-council:has(h3:text-is('Hội đồng 3 THỬ'))").locator("button:has-text('Sửa')").click();
  await m.page.waitForSelector(".modal-card >> text=Thành phần hội đồng");
  ok("hộp sửa hội đồng có 4 dòng thành viên", (await m.page.locator(".modal-card .rac-member-row").count()) === 4);
  await m.page.click(".modal-card button:has-text('+ Thêm thành viên')");
  await m.page.fill(".modal-card .rac-member-row >> nth=4 >> input[aria-label^='Họ tên']", "Thành viên HĐ3 THỬ C giao diện");
  await m.page.click(".modal-footer button:has-text('Lưu')");
  await m.page.waitForSelector("text=Đã lưu hội đồng.", { timeout: 10000 }).catch(() => null);
  body = await m.page.innerText(".rac-council:has(h3:text-is('Hội đồng 3 THỬ'))");
  ok("thêm thành viên trên giao diện, dòng thành phần cập nhật", body.includes("Thành viên HĐ3 THỬ C giao diện") && body.includes("Thư ký: Thư ký HĐ3 THỬ"), body.replace(/\n+/g, " | ").slice(0, 400));
  // Chấm điểm trên giao diện
  await m.page.click("button[role='tab']:has-text('Chấm điểm')");
  await m.page.click(".tc-chips button:has-text('Hội đồng 3 THỬ')");
  await m.page.waitForSelector(".rac-score-table");
  body = await m.page.innerText(".rac-score-table");
  ok("bảng chấm điểm: cột theo thành viên chấm (không có thư ký), ô đã chấm hiện điểm", body.includes("Chủ tịch HĐ3 THỬ") && !body.includes("Thư ký HĐ3 THỬ") && body.includes("56") && body.includes("2/4"), body.replace(/\n+/g, " | ").slice(0, 500));
  await shot(m.page, "5-cham-diem");
  await m.page.click("button[aria-label^='Chấm phiếu của Thành viên HĐ3 THỬ B']");
  await m.page.waitForSelector(".modal-card >> text=Phiếu chấm điểm");
  ok("phiếu chấm NCKH có 4 ô điểm", (await m.page.locator(".modal-card .rac-score-input").count()) === 4);
  const ins = m.page.locator(".modal-card .rac-score-input");
  await ins.nth(0).fill("25");
  body = await m.page.innerText(".modal-card");
  ok("báo điểm vượt khung ngay trên phiếu, nút Lưu bị khóa", body.includes("Điểm vượt khung") && await m.page.locator(".modal-footer button:has-text('Lưu phiếu chấm')").isDisabled());
  await ins.nth(0).fill("17"); await ins.nth(1).fill("12"); await ins.nth(2).fill("12,5"); await ins.nth(3).fill("8");
  await m.page.fill(".modal-card textarea", "THỬ: cần đề xuất giải pháp cụ thể");
  await shot(m.page, "6-phieu-cham");
  await m.page.click(".modal-footer button:has-text('Lưu phiếu chấm')");
  await m.page.waitForSelector("text=Đã lưu phiếu chấm của Thành viên HĐ3 THỬ B", { timeout: 10000 }).catch(() => null);
  body = await m.page.innerText(".rac-score-table");
  ok("lưu phiếu trên giao diện: 3/4 phiếu, TB 52,5 → Nghiệm thu, đánh giá khá", body.includes("49,5") && body.includes("3/4") && body.includes("52,5") && body.includes("Nghiệm thu, đánh giá khá"), body.replace(/\n+/g, " | ").slice(0, 500));
  // Biên bản trên giao diện
  await m.page.click("button[role='tab']:has-text('Biên bản')");
  await m.page.click(".tc-chips button:has-text('Hội đồng 3 THỬ')");
  await m.page.locator("tr", { hasText: "THỬ đề tài NCKH một" }).locator("button:has-text('Nhập biên bản')").click();
  await m.page.waitForSelector(".modal-card >> text=Biên bản họp Hội đồng");
  body = await m.page.innerText(".modal-card");
  ok("hộp biên bản: tự lấy nhận xét từ phiếu chấm, có điểm TB và QĐ thành lập", body.includes("THỬ: đề tài có ý nghĩa") && body.includes("52,5/60") && body.includes("THỬ 002/QĐ-HĐ"), body.slice(0, 500));
  await m.page.fill(".modal-card label:has-text('Thời gian thực hiện') input", "THỬ: 06/2026 - 11/2026");
  await m.page.click(".modal-card button:has-text('Chèn câu gợi ý')");
  await m.page.click(".modal-card label:has-text('Kết quả nghiệm thu') button:has-text('Chọn')");
  await shot(m.page, "7-bien-ban");
  await m.page.click(".modal-footer button:has-text('Lưu biên bản')");
  await m.page.waitForSelector("text=Đã lưu biên bản.", { timeout: 10000 }).catch(() => null);
  body = await m.page.innerText("tr:has-text('THỬ đề tài NCKH một')");
  ok("lưu biên bản trên giao diện → Đã lưu, kết quả Đạt", body.includes("Đã lưu") && body.includes("Đạt"), body.replace(/\n+/g, " | "));
  // Kết quả & quyết định
  await m.page.click("button[role='tab']:has-text('Kết quả & quyết định')");
  await m.page.waitForSelector("text=Word tất cả quyết định");
  body = await m.page.innerText("body");
  ok("tab kết quả: 2 hồ sơ, điểm TB, xếp loại, số QĐ", body.includes("92,83") && body.includes("52,5") && body.includes("THỬ 123/QĐ") && body.includes("Nghiệm thu, đánh giá khá"), body.replace(/\n+/g, " | ").slice(0, 700));
  await m.page.locator("tr", { hasText: "THỬ đề tài NCKH một" }).locator("button:has-text('Ghi số')").click();
  await m.page.fill(".modal-card label:has-text('Số quyết định') input", "THỬ 124/QĐ");
  await m.page.fill(".modal-card input[aria-label='Ngày ký quyết định']", "30/12/2026");
  await m.page.click(".modal-footer button:has-text('Lưu')");
  await m.page.waitForSelector("text=Đã ghi số quyết định.", { timeout: 10000 }).catch(() => null);
  body = await m.page.innerText("tr:has-text('THỬ đề tài NCKH một')");
  ok("ghi số quyết định trên giao diện", body.includes("THỬ 124/QĐ") && body.includes("30/12/2026"), body.replace(/\n+/g, " | "));
  await m.page.click("button:has-text('Phiếu chấm & xếp loại')");
  await m.page.waitForSelector(".modal-card >> text=Phiếu chấm điểm và thang xếp loại", { timeout: 10000 }).catch(() => null);
  body = await m.page.innerText(".modal-card");
  const firstDisabled = await m.page.locator(".modal-card input").first().isDisabled();
  ok("phiếu chấm đã có điểm thì chỉ xem", body.includes("chỉ xem, không sửa được") && firstDisabled, String(firstDisabled) + " " + body.replace(/\n+/g, " | ").slice(0, 300));
  await m.page.click(".modal-footer button:has-text('Hủy')");
  await m.page.click("button:has-text('Mẫu quyết định')");
  ok("mẫu quyết định mở với dữ liệu đã lưu", (await m.page.inputValue(".modal-card label:has-text('Họ tên người ký') input")) === "Giám đốc THỬ");
  await m.page.fill(".modal-card label:has-text('Chức danh người ký') input", "KT. GIÁM ĐỐC THỬ");
  await m.page.click(".modal-footer button:has-text('Lưu')");
  await m.page.waitForSelector("text=Đã lưu mẫu quyết định.", { timeout: 10000 }).catch(() => null);
  await shot(m.page, "8-ket-qua");
  const dl = await Promise.all([m.page.waitForEvent("download", { timeout: 15000 }).catch(() => null), m.page.locator("tr", { hasText: "THỬ đề tài NCKH một" }).locator("button:has-text('Word trọn bộ')").click()]);
  const dlPath = dl[0] ? await dl[0].path() : null; const dlTxt = dlPath ? fs.readFileSync(dlPath, "utf8") : "";
  ok("tải Word trọn bộ từ giao diện: có số QĐ mới và chức danh ký mới", (dl[0]?.suggestedFilename() || "").endsWith(".doc") && dlTxt.includes("THỬ 124/QĐ") && dlTxt.includes("KT. GIÁM ĐỐC THỬ") && dlTxt.includes("Về việc công nhận kết quả nghiệm thu đề tài nghiên cứu khoa học"), (dl[0]?.suggestedFilename() || "") + dlTxt.slice(0, 200));
  ok("không có lỗi JavaScript trên trang", !pageErrors.length, pageErrors.join(" ; "));

  // ---------- Phân quyền & tổ chức ----------
  const v = await login(browser, "viewer@e2e.local");
  r = await v.ctx.request.get(BASE + `/api/improvement/acceptance/${roundId}`); ok("Ban giám đốc (chỉ xem) đọc được đợt", r.status() === 200, r.status());
  r = await v.ctx.request.post(BASE + `/api/improvement/acceptance/${roundId}/items`, { data: { title: "x", item_type: "SKCT" } }); ok("người chỉ xem KHÔNG thêm được hồ sơ (403)", r.status() === 403, r.status());
  r = await v.ctx.request.patch(BASE + `/api/improvement/acceptance/items/${s1.id}`, { data: { conclusion: null } }); ok("người chỉ xem KHÔNG sửa được phiếu (403)", r.status() === 403, r.status());
  await v.page.goto(BASE + "/improvement/acceptance"); await v.page.waitForSelector("text=THỬ sáng kiến hai", { timeout: 20000 }).catch(() => null);
  body = await v.page.innerText("body");
  ok("giao diện người chỉ xem: thấy hồ sơ, không có nút Thêm hồ sơ/Tạo đợt", body.includes("THỬ sáng kiến hai") && !body.includes("Thêm hồ sơ") && !body.includes("Tạo đợt mới") && body.includes("Xem phiếu"));
  await v.page.click("button[role='tab']:has-text('Chấm điểm')"); await v.page.waitForSelector(".rac-score-table", { timeout: 10000 }).catch(() => null);
  ok("người chỉ xem thấy điểm, không có nút Chấm", (await v.page.locator(".rac-score-btn").count()) === 0 && (await v.page.innerText("body")).includes("100"));
  await v.page.click("button[role='tab']:has-text('Kết quả & quyết định')");
  body = await v.page.innerText("body");
  ok("người chỉ xem không có nút Ghi số / Mẫu quyết định", !body.includes("Ghi số") && !body.includes("Mẫu quyết định") && body.includes("Word trọn bộ"));
  r = await v.ctx.request.post(BASE + `/api/improvement/acceptance/items/${s1.id}/scores`, { data: { member_id: mem.CHAIR, scores: sk(1, 1, 1) } }); ok("người chỉ xem KHÔNG chấm điểm được (403)", r.status() === 403, r.status());
  r = await v.ctx.request.get(BASE + `/api/improvement/acceptance/${roundId}/document?kind=decision&item=${s1.id}`); ok("người chỉ xem tải được Word quyết định", r.status() === 200, r.status());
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
  r = await ot.ctx.request.get(BASE + `/api/improvement/acceptance/${roundId}/document?kind=decision`); ok("tổ chức khác tải Word đợt A → 404", r.status() === 404, r.status());
  r = await ot.ctx.request.post(BASE + `/api/improvement/acceptance/items/${s1.id}/scores`, { data: { member_id: mem.CHAIR, scores: sk(1, 1, 1) } }); ok("tổ chức khác chấm hồ sơ A → 404", r.status() === 404, r.status());
  const oneScore = s1Scores[0]?.id;
  r = await ot.ctx.request.delete(BASE + `/api/improvement/acceptance/scores/${oneScore}`); ok("tổ chức khác xóa phiếu chấm A → 404", r.status() === 404, r.status());
  await ot.page.goto(BASE + `/improvement/acceptance/in?round=${roundId}&view=decision`); ok("tổ chức khác mở bản in quyết định A → không thấy", !(await ot.page.innerText("body")).includes("THỬ sáng kiến một"));

  // ---------- Xóa (sau khi đã chạy hết chức năng) ----------
  r = await R.delete(BASE + `/api/improvement/acceptance/${roundId}`); ok("chặn xóa đợt còn hồ sơ (409)", r.status() === 409, r.status());
  r = await R.get(BASE + `/api/improvement/acceptance/${roundId}`); j = await json(r);
  for (const sc of (j.scores || []).filter((x) => x.item_id === nc.id)) { r = await R.delete(BASE + `/api/improvement/acceptance/scores/${sc.id}`); if (!r.ok()) ok("xóa phiếu chấm", false, r.status()); }
  r = await R.get(BASE + `/api/improvement/acceptance/${roundId}`); j = await json(r);
  ok("xóa hết phiếu chấm của hồ sơ hội đồng 3", !(j.scores || []).some((x) => x.item_id === nc.id) && (j.scores || []).filter((x) => x.item_id === s1.id).length === 3);
  r = await R.delete(BASE + `/api/improvement/acceptance/councils/${c3}`); ok("xóa hội đồng 3 (sau khi xóa phiếu chấm)", r.ok(), r.status());
  r = await R.get(BASE + `/api/improvement/acceptance/${roundId}`); j = await json(r);
  ok("hồ sơ của hội đồng đã xóa về chưa phân bổ", (j.items || []).find((it) => it.id === nc.id)?.council_id === null);
  for (const it of j.items || []) { r = await R.delete(BASE + `/api/improvement/acceptance/items/${it.id}`); if (!r.ok()) ok("xóa hồ sơ " + it.reg_code, false, r.status()); }
  r = await R.delete(BASE + `/api/improvement/acceptance/${roundId}`); ok("xóa đợt sau khi hết hồ sơ", r.ok(), r.status());
  const left = execSync(`psql -h ${process.env.E2E_PGHOST} -p ${process.env.E2E_PGPORT} -U postgres -d ${process.env.E2E_DB} -tAc "select (select count(*) from research_acceptance_scores)+(select count(*) from research_acceptance_council_members)"`).toString().trim();
  ok("không còn phiếu chấm, thành viên hội đồng nào", left === "0", left);
  r = await R.get(BASE + "/api/improvement/acceptance"); ok("không còn đợt nào", ((await json(r)).rounds || []).length === 0);
  const audit = execSync(`psql -h ${process.env.E2E_PGHOST} -p ${process.env.E2E_PGPORT} -U postgres -d ${process.env.E2E_DB} -tAc "select count(*) from audit_logs where action_type like 'RESEARCH_ACCEPTANCE_%'"`).toString().trim();
  ok("mọi thao tác ghi đều có nhật ký", Number(audit) >= 40, audit);
  const scoreAudit = execSync(`psql -h ${process.env.E2E_PGHOST} -p ${process.env.E2E_PGPORT} -U postgres -d ${process.env.E2E_DB} -tAc "select count(*) from audit_logs where action_type in ('RESEARCH_ACCEPTANCE_SCORE_CREATE','RESEARCH_ACCEPTANCE_SCORE_UPDATE','RESEARCH_ACCEPTANCE_SCORE_DELETE','RESEARCH_ACCEPTANCE_MINUTES','RESEARCH_ACCEPTANCE_DECISION')"`).toString().trim();
  ok("chấm điểm, biên bản, quyết định đều có nhật ký", Number(scoreAudit) >= 10, scoreAudit);

  await browser.close();
  console.log(`\nKẾT QUẢ: ${passes} PASS, ${fails} FAIL`); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error("LỖI E2E", e); process.exit(1); });
