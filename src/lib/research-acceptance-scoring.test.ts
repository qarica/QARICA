import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { ItemRow } from "./research-acceptance";
import {
  DEFAULT_DECISION_SETTINGS, DEFAULT_SCORE_FORMS, autoConclusion, bandsText, buildScoreSheet, fmtScore, gradeFor, groupTotal, longDate, membersLine,
  normalizeDecisionSettings, normalizeScoreForms, parseMembersInput, parseMinutesInput, parseScoreFormsInput, scoreLeaves, scorersOf, summarizeItemScores,
  validateScoreForm, validateScores, type MemberRow, type ScoreRow,
} from "./research-acceptance-scoring";
import { docFileName, docItems, esc, renderDecision, renderMinutes, renderScoreSheet, wordDocument, type DocContext } from "./research-acceptance-docs";

const F = DEFAULT_SCORE_FORMS;
const item = (o: Partial<ItemRow> = {}): ItemRow => ({ id: "i1", item_type: "SKCT", reg_code: "SK-THU.2026", title: "Sáng kiến THỬ", department_id: null, department_text: "Khoa THỬ", lead_name: "Chủ nhiệm THỬ", members: null, submitted_at: null, submit_email: false, submit_paper: false, checks: {}, check_note: null, conclusion: "ELIGIBLE", supplement_request: null, ineligible_reason: null, checked_by_name: null, checked_on: null, council_id: "c1", present_order: 1, slot_start: null, slot_end: null, acceptance_result: null, acceptance_note: null, ...o });
const members: MemberRow[] = [
  { id: "m1", council_id: "c1", full_name: "Chủ tịch THỬ", role: "CHAIR", is_scorer: true, sort_order: 1 },
  { id: "m2", council_id: "c1", full_name: "Thành viên THỬ", role: "MEMBER", is_scorer: true, sort_order: 3 },
  { id: "m3", council_id: "c1", full_name: "Phó chủ tịch THỬ", role: "VICE_CHAIR", is_scorer: true, sort_order: 2 },
  { id: "m4", council_id: "c1", full_name: "Thư ký THỬ", role: "SECRETARY", is_scorer: false, sort_order: 4 },
  { id: "x1", council_id: "c2", full_name: "Người hội đồng khác", role: "CHAIR", is_scorer: true, sort_order: 1 },
];
const full = (total: number) => { const out: Record<string, number> = {}; let left = total; for (const l of scoreLeaves(F.SKCT)) { const v = Math.min(l.max, left); out[l.key] = v; left -= v; } return out; };
const sheet = (id: string, member: string, total: number, comment: string | null = null): ScoreRow => ({ id, item_id: "i1", member_id: member, scores: full(total), total, comment });

describe("phiếu chấm mặc định theo mẫu Hội đồng", () => {
  it("SKCT 3 tiêu chuẩn 50/20/30 = 100, 8 mục chấm; NCKH 4 tiêu chuẩn 20/15/15/10 = 60", () => {
    expect(F.SKCT.groups.map((g) => g.max)).toEqual([50, 20, 30]);
    expect(scoreLeaves(F.SKCT)).toHaveLength(8);
    expect(F.NCKH.groups.map((g) => g.max)).toEqual([20, 15, 15, 10]);
    expect(scoreLeaves(F.NCKH).map((l) => l.key)).toEqual(["1", "2", "3", "4"]);
    expect(validateScoreForm(F.SKCT)).toBeNull();
    expect(validateScoreForm(F.NCKH)).toBeNull();
  });
  it("thang xếp loại đúng ngưỡng", () => {
    expect([88.67, 80, 79.99, 65, 55, 54.9].map((s) => gradeFor(F.SKCT, s)?.label)).toEqual(["Xuất sắc", "Xuất sắc", "Tốt", "Tốt", "Hoàn thành", "Không công nhận"]);
    expect([56.33, 55, 53.33, 40, 39, 29].map((s) => gradeFor(F.NCKH, s)?.label)).toEqual(["Nghiệm thu, đánh giá tốt", "Nghiệm thu, đánh giá tốt", "Nghiệm thu, đánh giá khá", "Nghiệm thu, đánh giá khá", "Nghiệm thu, đánh giá đạt", "Không nghiệm thu"]);
    expect(gradeFor(F.SKCT, 40)?.pass).toBe(false);
    expect(bandsText(F.SKCT)).toBe("80–100: Xuất sắc | 65 đến dưới 80: Tốt | 55 đến dưới 65: Hoàn thành | Dưới 55: Không công nhận");
  });
  it("đợt chưa thiết lập dùng phiếu mặc định; dữ liệu hỏng cũng về mặc định", () => {
    expect(normalizeScoreForms({})).toEqual(F);
    expect(normalizeScoreForms({ SKCT: { max: 100, groups: [{ key: "I", title: "x", max: 10, items: [] }], bands: [] } }).SKCT).toEqual(F.SKCT);
  });
  it("kiểm tra phiếu khi sửa thiết lập", () => {
    const bad = JSON.parse(JSON.stringify(F));
    bad.SKCT.groups[0].items[0].max = 15;
    expect(parseScoreFormsInput(bad).error).toMatch(/cộng 55 điểm, khác điểm tối đa 50/);
    const noZero = JSON.parse(JSON.stringify(F));
    noZero.NCKH.bands = noZero.NCKH.bands.filter((b: any) => b.min !== 0);
    expect(parseScoreFormsInput(noZero).error).toMatch(/ngưỡng 0/);
    expect(parseScoreFormsInput(F).forms).toEqual(F);
  });
});

describe("chấm điểm một phiếu", () => {
  it("phải chấm đủ mọi mục, trong khung điểm", () => {
    expect(validateScores(F.NCKH, { 1: 18, 2: 14, 3: 13 }).error).toMatch(/Chưa chấm mục 4/);
    expect(validateScores(F.NCKH, { 1: 21, 2: 14, 3: 13, 4: 9 }).error).toMatch(/từ 0 đến 20/);
    expect(validateScores(F.NCKH, { 1: 18.333, 2: 14, 3: 13, 4: 9 }).error).toMatch(/2 chữ số/);
    expect(validateScores(F.NCKH, { 1: "18,5", 2: 14, 3: 13, 4: 9 })).toMatchObject({ error: null, total: 54.5 });
  });
  it("cộng điểm từng tiêu chuẩn", () => {
    const s = full(91);
    expect(groupTotal(F.SKCT.groups[0], s)).toBe(50);
    expect(groupTotal(F.SKCT.groups[2], s)).toBe(21);
    expect(groupTotal(F.SKCT.groups[2], { "3.1": 5 })).toBeNull();
  });
});

describe("thành phần hội đồng và điểm trung bình", () => {
  it("thư ký không có cột chấm, thứ tự Chủ tịch → Phó chủ tịch → Thành viên", () => {
    expect(scorersOf(members, "c1").map((m) => m.id)).toEqual(["m1", "m3", "m2"]);
    expect(membersLine(members, "c1")).toBe("Chủ tịch: Chủ tịch THỬ · Phó chủ tịch: Phó chủ tịch THỬ · Thành viên: Thành viên THỬ · Thư ký: Thư ký THỬ");
  });
  it("trung bình 3/3 phiếu: 84, 91, 91 → 88,67 Xuất sắc", () => {
    const sum = summarizeItemScores(item(), members, [sheet("s1", "m1", 91), sheet("s2", "m2", 84), sheet("s3", "m3", 91)], F);
    expect(sum).toMatchObject({ expected: 3, count: 3, complete: true, average: 88.67 });
    expect(sum.grade?.label).toBe("Xuất sắc");
    expect(fmtScore(sum.average)).toBe("88,67");
  });
  it("phiếu của người ngoài hội đồng không được tính; thiếu phiếu thì chưa đủ", () => {
    const sum = summarizeItemScores(item(), members, [sheet("s1", "m1", 70), { ...sheet("s9", "x1", 10) }], F);
    expect(sum).toMatchObject({ expected: 3, count: 1, complete: false, average: 70 });
  });
  it("đọc danh sách thành viên: bỏ dòng trống, 1 Chủ tịch, 1 Thư ký, thư ký mặc định không chấm", () => {
    const ok = parseMembersInput([{ full_name: " A " , role: "CHAIR" }, { full_name: "" }, { full_name: "B", role: "SECRETARY" }, { full_name: "C", role: "LẠ" }]);
    expect(ok.error).toBeNull();
    expect(ok.members.map((m) => [m.full_name, m.role, m.is_scorer, m.sort_order])).toEqual([["A", "CHAIR", true, 1], ["B", "SECRETARY", false, 3], ["C", "MEMBER", true, 4]]);
    expect(parseMembersInput([{ full_name: "A", role: "CHAIR" }, { full_name: "B", role: "CHAIR" }]).error).toMatch(/1 Chủ tịch/);
    expect(parseMembersInput("x").error).toBeTruthy();
  });
  it("câu kết luận tự sinh theo loại hình và xếp loại", () => {
    expect(autoConclusion("SKCT", F.SKCT, 88.67, gradeFor(F.SKCT, 88.67))).toBe("Hội đồng thống nhất thông qua và đề nghị Giám đốc ra Quyết định công nhận sáng kiến cải tiến với điểm trung bình 88,67/100 điểm, xếp loại: Xuất sắc.");
    expect(autoConclusion("NCKH", F.NCKH, 53.33, gradeFor(F.NCKH, 53.33))).toContain("xếp loại kiến nghị: Nghiệm thu, đánh giá khá");
    expect(autoConclusion("SKCT", F.SKCT, 40, gradeFor(F.SKCT, 40))).toMatch(/không thông qua/);
    expect(autoConclusion("SKCT", F.SKCT, null, null)).toBe("");
  });
});

describe("biên bản và quyết định", () => {
  it("đọc thông tin biên bản", () => {
    expect(parseMinutesInput({ meeting_date: "2026-13-01" }).error).toMatch(/Ngày/);
    expect(parseMinutesInput({ meeting_time: "8h30" }).error).toMatch(/Giờ/);
    expect(parseMinutesInput({ present_count: 60 }).error).toMatch(/thành viên/);
    expect(parseMinutesInput({ meeting_time: "08:30", present_count: "4", decision_no: " 12/QĐ " }).patch).toEqual({ meeting_time: "08:30", present_count: 4, decision_no: "12/QĐ" });
  });
  it("mẫu quyết định: chỉ nhận chữ, giữ mặc định cho khóa thiếu", () => {
    expect(normalizeDecisionSettings({ signer_name: " BS THỬ ", bases: 5, lạ: "x" })).toEqual({ ...DEFAULT_DECISION_SETTINGS, signer_name: "BS THỬ" });
    expect(longDate("2026-12-10")).toBe("ngày 10 tháng 12 năm 2026");
    expect(longDate(null)).toBe("ngày ... tháng ... năm ...");
  });

  const ctx = (o: Partial<DocContext> = {}): DocContext => ({
    round: { work_year: 2026, registration_decision_ref: "QĐ-THỬ-01", council_decision_ref: "QĐ-THỬ-02", council_decision_date: "2026-12-10", session_date: "2026-12-29", day_start: "08:30:00", score_forms: F, decision_settings: { ...DEFAULT_DECISION_SETTINGS, org_name: "Bệnh viện THỬ", signer_name: "Giám đốc THỬ", bases: "Căn cứ văn bản THỬ;" } },
    orgName: "Tổ chức QARICA", item: item(), council: { id: "c1", name: "Hội đồng 1", location: "Phòng họp THỬ", sort_order: 1 }, members,
    scores: [sheet("s1", "m1", 91, "Ý kiến <b>THỬ</b>"), sheet("s2", "m2", 84), sheet("s3", "m3", 91)], deptName: "Khoa THỬ", ...o,
  });
  it("bảng điểm có từng thành viên, điểm tiêu chuẩn, trung bình, xếp loại", () => {
    const html = renderScoreSheet(ctx());
    expect(html).toContain("BẢNG TỔNG HỢP ĐIỂM CHẤM NGHIỆM THU");
    expect(html).toContain("Chủ tịch THỬ");
    expect(html).not.toContain("<td>Thư ký THỬ</td>");
    expect(html).toContain("ĐIỂM TRUNG BÌNH CỘNG (3/3 phiếu)");
    expect(html).toContain("88,67 / 100 điểm");
    expect(html).toContain("Xếp loại:</b> Xuất sắc");
    expect(html).toContain("Ý kiến &lt;b&gt;THỬ&lt;/b&gt;");
    expect(html).not.toMatch(/<h1/);
  });
  it("biên bản: giờ, địa điểm, QĐ thành lập, 4 thành viên, nhận xét từ phiếu chấm, kết luận tự sinh khi để trống", () => {
    const html = renderMinutes(ctx());
    expect(html).toContain("Vào lúc 08 giờ 30 phút, ngày 29 tháng 12 năm 2026, tại Phòng họp THỬ (theo Quyết định thành lập Hội đồng số QĐ-THỬ-02 ngày 10/12/2026)");
    expect(html).toContain("Tổng số 04 thành viên (Có mặt: 04 thành viên; Vắng mặt: 00 thành viên)");
    expect(html).toContain("Thư ký THỬ</b> — Thư ký (không chấm điểm)");
    expect(html).toContain("Số phiếu chấm hợp lệ: 3/3");
    expect(html).toContain("Hội đồng thống nhất thông qua và đề nghị Giám đốc ra Quyết định công nhận");
    const own = renderMinutes(ctx({ item: item({ council_conclusion: "Kết luận riêng THỬ", meeting_time: "14:00:00", present_count: 3, absent_count: 1 }) }));
    expect(own).toContain("Kết luận riêng THỬ");
    expect(own).toContain("Vào lúc 14 giờ 00 phút");
    expect(own).toContain("Có mặt: 03 thành viên; Vắng mặt: 01 thành viên");
  });
  it("quyết định: căn cứ từ thiết lập + căn cứ tự động, Điều 1 có điểm và xếp loại, người ký", () => {
    const html = renderDecision(ctx({ item: item({ decision_no: "99/QĐ-THỬ", decision_date: "2026-12-30" }) }));
    expect(html).toContain("Số: 99/QĐ-THỬ");
    expect(html).toContain("ngày 30 tháng 12 năm 2026");
    expect(html).toContain("GIÁM ĐỐC BỆNH VIỆN THỬ");
    expect(html).toContain("Căn cứ văn bản THỬ;");
    expect(html).toContain("thành lập theo Quyết định số QĐ-THỬ-02 ngày 10/12/2026");
    expect(html).toContain("Căn cứ Quyết định số QĐ-THỬ-01");
    expect(html).toContain("88,67/100 điểm — Xếp loại: Xuất sắc.");
    expect(html).toContain("Giám đốc THỬ");
    expect(renderDecision(ctx({ item: item({ item_type: "NCKH" }), scores: [] }))).toContain("Về việc công nhận kết quả nghiệm thu đề tài nghiên cứu khoa học");
  });
  it("file Word: mỗi văn bản sang trang mới, tên file an toàn", () => {
    const doc = wordDocument("x", ["<p>A</p>", "<p>B</p>"]);
    expect(doc.match(/rad-break/g)?.length).toBe(2);
    expect(docFileName("decision", "SK 01/2026", 2026)).toBe("quyet-dinh-SK_01_2026-2026.doc");
    expect(docFileName("all", null, 2026)).toBe("ho-so-nghiem-thu-2026.doc");
    expect(esc(`<a href="x">'&`)).toBe("&lt;a href=&quot;x&quot;&gt;&#39;&amp;");
  });
  it("in hàng loạt chỉ lấy hồ sơ đã phân bổ, theo hội đồng rồi thứ tự", () => {
    const councils = [{ id: "c2", name: "HĐ2", location: null, sort_order: 2 }, { id: "c1", name: "HĐ1", location: null, sort_order: 1 }];
    const rows = [item({ id: "a", council_id: "c2", present_order: 1 }), item({ id: "b", council_id: null }), item({ id: "c", council_id: "c1", present_order: 2 }), item({ id: "d", council_id: "c1", present_order: 1 })];
    expect(docItems(rows, councils).map((r) => r.id)).toEqual(["d", "c", "a"]);
    expect(docItems(rows, councils, "c2").map((r) => r.id)).toEqual(["a"]);
  });
  it("trang Excel tổng hợp điểm", () => {
    const s = buildScoreSheet({ items: [item()], councils: [{ id: "c1", name: "Hội đồng 1", location: null, sort_order: 1 }], members, scores: [sheet("s1", "m1", 91), sheet("s2", "m2", 84)], forms: F, deptName: () => "Khoa THỬ" });
    const header = s.data[0].map((c: any) => c.value);
    expect(header).toEqual(["STT", "Hội đồng", "Mã số", "Loại", "Tên đề tài / sáng kiến", "Khoa / Phòng", "Chủ nhiệm", "Thành viên 1", "Thành viên 2", "Thành viên 3", "Số phiếu", "Điểm TB", "Thang", "Xếp loại", "Biên bản", "Số quyết định", "Ngày quyết định"]);
    const row = s.data[1].map((c: any) => c.value);
    expect(row.slice(7, 14)).toEqual(["Chủ tịch THỬ: 91", "Phó chủ tịch THỬ: chưa chấm", "Thành viên THỬ: 84", "2/3", 87.5, 100, "Xuất sắc"]);
  });
});

describe("migration phần chấm điểm", () => {
  const sql = readFileSync(join(process.cwd(), "supabase/migrations/20261230120000_research_acceptance_scoring_v1.sql"), "utf8");
  it("bật RLS, chỉ cho đọc, thu quyền ghi; phiếu chấm không mất khi xóa thành viên (restrict)", () => {
    for (const t of ["research_acceptance_council_members", "research_acceptance_scores"]) {
      expect(sql).toContain(`alter table public.${t} enable row level security`);
      expect(sql).toMatch(new RegExp(`create policy research_acceptance_select on public\\.${t} for select to authenticated`));
    }
    expect(sql).toContain("revoke insert, update, delete on public.research_acceptance_council_members, public.research_acceptance_scores from anon, authenticated");
    expect(sql).not.toMatch(/for (insert|update|delete|all) to authenticated/);
    expect(sql).toContain("references public.research_acceptance_council_members(id) on delete restrict");
    expect(sql).toContain("unique (item_id, member_id)");
  });
  it("chuyển dữ liệu chữ cũ sang bảng thành viên trước khi bỏ cột", () => {
    expect(sql.indexOf("insert into public.research_acceptance_council_members")).toBeLessThan(sql.indexOf("drop column if exists chair_name"));
  });
});
