import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_CRITERIA, applicableCriteria, buildAppendixSheet, buildChecklistSheet, buildSchedule, buildScheduleSheet, councilCapacity, councilOrder, distributeToCouncils,
  isoToVnParts, matchDepartment, normalizeCriteria, parseItemInfo, parsePastedList, parseRoundInput, renderRequirement, sanitizeChecks, suggestConclusion,
  suggestDeadlineCheck, summarizeChecks, validateConclusion, vnDateTimeToIso, type ItemRow,
} from "./research-acceptance";

const ROUND = { submit_deadline: "2026-12-15", submit_deadline_time: "17:00", supplement_deadline: "2026-12-21", supplement_deadline_time: "17:00", registration_decision_ref: "5316/QĐ/KHTH-HĐIII ngày 26/05/2026", day_start: "08:00", day_end: "17:00", lunch_start: "11:30", lunch_end: "13:30", present_minutes: 15, discuss_minutes: 15 };
const allDat = (type: "NCKH" | "SKCT") => Object.fromEntries(applicableCriteria(DEFAULT_CRITERIA, type).map((c) => [c.key, "DAT"])) as Record<string, "DAT">;

describe("phiếu kiểm tra mặc định đúng mẫu Tổ QLCL", () => {
  it("có 4 tiêu chí hình thức, 4 NCKH, 5 SKCT, 3 thẩm định nội dung", () => {
    const count = (s: string) => DEFAULT_CRITERIA.filter((c) => c.section === s).length;
    expect([count("FORM"), count("NCKH"), count("SKCT"), count("CONTENT")]).toEqual([4, 4, 5, 3]);
    expect(applicableCriteria(DEFAULT_CRITERIA, "NCKH")).toHaveLength(11);
    expect(applicableCriteria(DEFAULT_CRITERIA, "SKCT")).toHaveLength(12);
  });
  it("tiêu chí thẩm định nội dung chỉ có Đạt / Không đạt", () => {
    for (const c of DEFAULT_CRITERIA.filter((x) => x.section === "CONTENT")) expect(c.options).toEqual(["DAT", "KHONG_DAT"]);
    for (const c of DEFAULT_CRITERIA.filter((x) => x.section !== "CONTENT")) expect(c.options).toEqual(["DAT", "KHONG_DAT", "CAN_BS"]);
  });
  it("điền mốc của đợt vào yêu cầu", () => {
    const f1 = DEFAULT_CRITERIA.find((c) => c.key === "F1")!;
    expect(renderRequirement(f1.requirement, ROUND)).toBe("Nộp đủ bản điện tử & bản giấy trước 17h00 ngày 15/12/2026. (Nộp từ 16/12/2026 đến 21/12/2026 ghi nhận là nộp bổ sung/muộn).");
    const c1 = DEFAULT_CRITERIA.find((c) => c.key === "C1")!;
    expect(renderRequirement(c1.requirement, ROUND)).toContain("Quyết định 5316/QĐ/KHTH-HĐIII ngày 26/05/2026");
    expect(renderRequirement(f1.requirement, {})).toContain("ngày …");
  });
  it("bộ tiêu chí hỏng trên đợt thì về mặc định, dòng hỏng bị bỏ", () => {
    expect(normalizeCriteria(null)).toBe(DEFAULT_CRITERIA);
    expect(normalizeCriteria([{ key: "X", section: "FORM", title: "A", options: ["DAT", "SAI"] }, { key: "X", section: "FORM" }, { key: "Y", section: "LẠ" }])).toEqual([{ key: "X", section: "FORM", title: "A", requirement: "", options: ["DAT"] }]);
  });
});

describe("chấm phiếu và gợi ý kết luận", () => {
  it("chỉ giữ tiêu chí áp dụng và giá trị hợp lệ", () => {
    expect(sanitizeChecks({ F1: "DAT", N1: "DAT", S1: "DAT", C1: "CAN_BS", F2: "BẬY" }, DEFAULT_CRITERIA, "SKCT")).toEqual({ F1: "DAT", S1: "DAT" });
  });
  it("chưa chấm đủ thì chưa gợi ý; đủ Đạt thì đủ điều kiện", () => {
    expect(suggestConclusion(DEFAULT_CRITERIA, { F1: "DAT" }, "SKCT")).toBeNull();
    expect(suggestConclusion(DEFAULT_CRITERIA, allDat("SKCT"), "SKCT")).toBe("ELIGIBLE");
    expect(suggestConclusion(DEFAULT_CRITERIA, allDat("NCKH"), "NCKH")).toBe("ELIGIBLE");
  });
  it("hình thức/thành phần chưa đạt → cần bổ sung; thẩm định nội dung không đạt → không đủ điều kiện (kể cả chưa chấm hết)", () => {
    expect(suggestConclusion(DEFAULT_CRITERIA, { ...allDat("SKCT"), F3: "CAN_BS" }, "SKCT")).toBe("NEEDS_SUPPLEMENT");
    expect(suggestConclusion(DEFAULT_CRITERIA, { ...allDat("SKCT"), S2: "KHONG_DAT" }, "SKCT")).toBe("NEEDS_SUPPLEMENT");
    expect(suggestConclusion(DEFAULT_CRITERIA, { C2: "KHONG_DAT" }, "NCKH")).toBe("INELIGIBLE");
  });
  it("tóm tắt đếm đúng", () => {
    const s = summarizeChecks(DEFAULT_CRITERIA, { F1: "DAT", F2: "CAN_BS", C1: "KHONG_DAT" }, "NCKH");
    expect(s).toMatchObject({ total: 11, answered: 3, passed: 1, supplement: ["F2"], failing: ["C1"], contentFail: ["C1"] });
    expect(s.missing).toHaveLength(8);
  });
  it("chặn kết luận đủ điều kiện khi còn mục chưa chấm hoặc chưa Đạt; buộc ghi nội dung bổ sung / lý do", () => {
    const base = { criteria: DEFAULT_CRITERIA, type: "SKCT" as const };
    expect(validateConclusion({ ...base, conclusion: "ELIGIBLE", checks: { F1: "DAT" } })).toMatch(/chưa kiểm tra/);
    expect(validateConclusion({ ...base, conclusion: "ELIGIBLE", checks: { ...allDat("SKCT"), F4: "CAN_BS" } })).toMatch(/F4/);
    expect(validateConclusion({ ...base, conclusion: "ELIGIBLE", checks: allDat("SKCT") })).toBeNull();
    expect(validateConclusion({ ...base, conclusion: "NEEDS_SUPPLEMENT", checks: {} })).toMatch(/bổ sung/);
    expect(validateConclusion({ ...base, conclusion: "NEEDS_SUPPLEMENT", checks: {}, supplement_request: "Bổ sung slide" })).toBeNull();
    expect(validateConclusion({ ...base, conclusion: "INELIGIBLE", checks: {}, ineligible_reason: "  " })).toMatch(/lý do/);
    expect(validateConclusion({ ...base, conclusion: null, checks: {} })).toBeNull();
  });
});

describe("thời hạn nộp", () => {
  it("đúng hạn 17h00 15/12 → Đạt; 16–21/12 → Cần bổ sung; sau 17h00 21/12 → Không đạt", () => {
    expect(suggestDeadlineCheck("2026-12-15T16:59:00+07:00", ROUND)).toBe("DAT");
    expect(suggestDeadlineCheck("2026-12-15T17:00:00+07:00", ROUND)).toBe("DAT");
    expect(suggestDeadlineCheck("2026-12-15T17:01:00+07:00", ROUND)).toBe("CAN_BS");
    expect(suggestDeadlineCheck("2026-12-21T17:00:00+07:00", ROUND)).toBe("CAN_BS");
    expect(suggestDeadlineCheck("2026-12-21T17:30:00+07:00", ROUND)).toBe("KHONG_DAT");
    expect(suggestDeadlineCheck(null, ROUND)).toBeNull();
    expect(suggestDeadlineCheck("2026-12-15T10:00:00+07:00", {})).toBeNull();
  });
  it("ghép ngày giờ Việt Nam ↔ ISO", () => {
    const iso = vnDateTimeToIso("2026-12-15", "16:30")!;
    expect(iso).toBe("2026-12-15T09:30:00.000Z");
    expect(isoToVnParts(iso)).toEqual({ date: "2026-12-15", time: "16:30" });
    expect(isoToVnParts(null)).toEqual({ date: "", time: "" });
  });
});

describe("xếp lịch hội đồng", () => {
  it("mỗi hồ sơ 30 phút từ 08:00, không cắt ngang nghỉ trưa 11:30–13:30", () => {
    const slots = buildSchedule(Array.from({ length: 9 }, (_, i) => `x${i}`), ROUND);
    expect(slots.map((s) => s.start)).toEqual(["08:00", "08:30", "09:00", "09:30", "10:00", "10:30", "11:00", "13:30", "14:00"]);
    expect(slots[6].end).toBe("11:30");
    expect(slots.every((s) => !s.overflow)).toBe(true);
  });
  it("đánh dấu hồ sơ kết thúc sau giờ kết thúc buổi; sức chứa 14 hồ sơ/hội đồng với khung mặc định", () => {
    const slots = buildSchedule(Array.from({ length: 15 }, (_, i) => `x${i}`), ROUND);
    expect(slots[13]).toMatchObject({ start: "16:30", end: "17:00", overflow: false });
    expect(slots[14]).toMatchObject({ start: "17:00", overflow: true });
    expect(councilCapacity(ROUND)).toBe(14);
    expect(councilCapacity({ ...ROUND, lunch_start: null, lunch_end: null })).toBe(18);
  });
  it("hồ sơ chạm giờ nghỉ được đẩy sang sau nghỉ", () => {
    const s = buildSchedule(["a", "b"], { ...ROUND, day_start: "11:10", present_minutes: 10, discuss_minutes: 10 });
    expect(s.map((x) => x.start)).toEqual(["11:10", "13:30"]);
    expect(buildSchedule(["a"], { ...ROUND, day_start: "11:15", present_minutes: 10, discuss_minutes: 10 })[0].start).toBe("13:30");
  });
  it("chia đều: NCKH trước, vào hội đồng ít hồ sơ nhất; giữ hồ sơ đã phân bổ", () => {
    const items = [
      { id: "s1", item_type: "SKCT" as const, council_id: null, reg_code: "S1" },
      { id: "n1", item_type: "NCKH" as const, council_id: null, reg_code: "N1" },
      { id: "s2", item_type: "SKCT" as const, council_id: "A", reg_code: "S2" },
      { id: "s3", item_type: "SKCT" as const, council_id: null, reg_code: "S3" },
    ];
    expect(distributeToCouncils(items, ["A", "B"])).toEqual([{ id: "n1", council_id: "B" }, { id: "s1", council_id: "A" }, { id: "s3", council_id: "B" }]);
    expect(distributeToCouncils(items, [])).toEqual([]);
  });
  it("thứ tự trong hội đồng theo present_order, chưa có thì theo loại/mã", () => {
    const rows = [
      { id: "1", present_order: null, reg_code: "S2", item_type: "SKCT" as const, title: "b" },
      { id: "2", present_order: 2, reg_code: "S9", item_type: "SKCT" as const, title: "c" },
      { id: "3", present_order: 1, reg_code: "S5", item_type: "SKCT" as const, title: "d" },
      { id: "4", present_order: null, reg_code: "N1", item_type: "NCKH" as const, title: "a" },
    ];
    expect(councilOrder(rows).map((r) => r.id)).toEqual(["3", "2", "4", "1"]);
  });
});

describe("nhập liệu", () => {
  it("dán danh sách tab hoặc |, bỏ dòng tiêu đề, nhận diện loại", () => {
    const rows = parsePastedList("Mã số\tTên đề tài\tLoại\tKhoa\tChủ nhiệm\nNC-01\tĐề tài THỬ\tNCKH\tKhoa Nội\tA\nSK-01 | Sáng kiến THỬ | sáng kiến cải tiến | Khoa Ngoại | B\nSK-02\t\tSKCT\nSK-03\tTên\tkhác");
    expect(rows).toHaveLength(4);
    expect(rows[0]).toMatchObject({ reg_code: "NC-01", item_type: "NCKH", department: "Khoa Nội", lead_name: "A", error: null });
    expect(rows[1]).toMatchObject({ reg_code: "SK-01", item_type: "SKCT", error: null });
    expect(rows[2].error).toMatch(/Thiếu tên/);
    expect(rows[3].error).toMatch(/NCKH hoặc SKCT/);
  });
  it("khớp khoa không dấu, chỉ nhận khi duy nhất", () => {
    const deps = [{ id: "1", name: "Khoa Nội tổng hợp" }, { id: "2", name: "Khoa Ngoại" }, { id: "3", name: "Khoa Ngoại thần kinh" }];
    expect(matchDepartment("khoa noi tong hop", deps)).toBe("1");
    expect(matchDepartment("Khoa Ngoại", deps)).toBe("2");
    expect(matchDepartment("Ngoại", deps)).toBeNull();
    expect(matchDepartment("", deps)).toBeNull();
  });
  it("kiểm tra dữ liệu đợt", () => {
    expect(parseRoundInput({ title: "", work_year: 2026 }, false).error).toMatch(/tên đợt/);
    expect(parseRoundInput({ title: "Đợt", work_year: 1990 }, false).error).toMatch(/Năm/);
    expect(parseRoundInput({ title: "Đợt", work_year: 2026, day_start: "17:00", day_end: "08:00" }, false).error).toMatch(/kết thúc/);
    expect(parseRoundInput({ title: "Đợt", work_year: 2026, lunch_start: "11:30", lunch_end: "" }, false).error).toMatch(/nghỉ trưa/);
    expect(parseRoundInput({ title: "Đợt", work_year: 2026, submit_deadline: "2026-12-15", supplement_deadline: "2026-12-10" }, false).error).toMatch(/bổ sung/);
    const ok = parseRoundInput({ title: " Đợt 2026 ", work_year: "2026", session_date: "2026-12-29", present_minutes: 10, lunch_start: "", lunch_end: "" }, false);
    expect(ok.error).toBeNull();
    expect(ok.patch).toMatchObject({ title: "Đợt 2026", work_year: 2026, session_date: "2026-12-29", present_minutes: 10, lunch_start: null, lunch_end: null });
    expect(parseRoundInput({ present_minutes: 0 }, true).error).toMatch(/phút/);
  });
  it("kiểm tra dữ liệu hồ sơ", () => {
    expect(parseItemInfo({ title: "x", item_type: "KHAC" }, false).error).toMatch(/NCKH hoặc SKCT/);
    expect(parseItemInfo({ title: " ", item_type: "NCKH" }, false).error).toMatch(/tên/);
    expect(parseItemInfo({ acceptance_result: "XYZ" }, true).error).toMatch(/Kết quả/);
    expect(parseItemInfo({ title: "x", item_type: "SKCT", submit_email: true, submitted_at: "2026-12-15T09:00:00Z" }, false).patch).toMatchObject({ submit_email: true, submitted_at: "2026-12-15T09:00:00.000Z" });
  });
});

describe("bảng Excel", () => {
  const item = (o: Partial<ItemRow>): ItemRow => ({ id: "i", item_type: "SKCT", reg_code: null, title: "T", department_id: null, department_text: "Khoa A", lead_name: "L", members: null, submitted_at: null, submit_email: false, submit_paper: false, checks: {}, check_note: null, conclusion: null, supplement_request: null, ineligible_reason: null, checked_by_name: null, checked_on: null, council_id: null, present_order: null, slot_start: null, slot_end: null, acceptance_result: null, acceptance_note: null, ...o });
  it("phụ lục đúng 7 cột như mẫu, NCKH trước", () => {
    const sheet = buildAppendixSheet({ roundTitle: "x", caption: "c", items: [item({ id: "a", reg_code: "SK-2" }), item({ id: "b", reg_code: "NC-1", item_type: "NCKH", conclusion: "ELIGIBLE", council_id: "h1" })], deptName: (it) => it.department_text ?? "", councilName: (id) => (id === "h1" ? "Hội đồng 1" : "") });
    expect(sheet.data[2].map((c) => c.value)).toEqual(["STT", "Mã số", "Tên Đề tài / Sáng kiến cải tiến", "Loại hình", "Khoa / Phòng chủ trì", "Kết quả kiểm duyệt", "Hội đồng phân bổ"]);
    expect(sheet.data[3].map((c) => c.value)).toEqual([1, "NC-1", "T", "NCKH", "Khoa A", "Đủ điều kiện", "Hội đồng 1"]);
    expect(sheet.data[4][5].value).toBe("Chưa kiểm tra");
  });
  it("lịch và chi tiết phiếu dựng được", () => {
    const sch = buildScheduleSheet({ councils: [{ id: "h1", name: "Hội đồng 1", location: "Phòng họp", chair_name: null, secretary_name: null, members: null, sort_order: 1 }], items: [item({ council_id: "h1", conclusion: "ELIGIBLE", present_order: 1, slot_start: "08:00:00", slot_end: "08:30:00" })], deptName: () => "", sessionLabel: "NGÀY 29/12/2026" });
    expect(sch.data[1][0].value).toBe("Hội đồng 1 - Phòng họp");
    expect(sch.data[3][1].value).toBe("08:00 - 08:30");
    const chk = buildChecklistSheet({ criteria: DEFAULT_CRITERIA, items: [item({ checks: { F1: "DAT", S1: "CAN_BS" } })], deptName: () => "" });
    const header = chk.data[0].map((c) => c.value);
    expect(header).toContain("F1. Thời hạn nộp hồ sơ nghiệm thu");
    const row = chk.data[1].map((c) => c.value);
    expect(row[header.indexOf("F1. Thời hạn nộp hồ sơ nghiệm thu")]).toBe("Đạt");
    expect(row[header.indexOf("N1. Cuốn Báo cáo kết quả NCKH")]).toBe("—");
    expect(row[header.indexOf("S1. Bản Báo cáo kết quả SKCT")]).toBe("Cần bổ sung");
  });
});

describe("bảo mật và ranh giới quyền", () => {
  const root = join(process.cwd(), "src/app/api/improvement/acceptance");
  const files: string[] = [];
  const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (f === "route.ts") files.push(p); } };
  walk(root);
  it("mọi route đọc dùng projects.view, mọi route ghi dùng projects.manage", () => {
    expect(files.length).toBeGreaterThanOrEqual(8);
    for (const f of files) {
      const src = readFileSync(f, "utf8");
      for (const m of src.matchAll(/export async function (GET|POST|PATCH|DELETE)\b[\s\S]*?acceptanceApiContext\("([^"]+)"\)/g)) {
        expect([f, m[1], m[2]]).toEqual([f, m[1], m[1] === "GET" ? "projects.view" : "projects.manage"]);
      }
      const handlers = [...src.matchAll(/export async function (GET|POST|PATCH|DELETE)\b/g)].length;
      expect([f, (src.match(/acceptanceApiContext\(/g) || []).length]).toEqual([f, handlers]);
    }
  });
  it("migration bật RLS cho 3 bảng, chỉ cho đọc, thu quyền ghi của anon/authenticated", () => {
    const sql = readFileSync(join(process.cwd(), "supabase/migrations/20261226100000_research_acceptance_v1.sql"), "utf8");
    for (const t of ["research_acceptance_rounds", "research_acceptance_councils", "research_acceptance_items"]) {
      expect(sql).toContain(`alter table public.${t} enable row level security`);
      expect(sql).toMatch(new RegExp(`create policy research_acceptance_select on public\\.${t} for select to authenticated`));
    }
    expect(sql).toContain("revoke insert, update, delete on public.research_acceptance_rounds, public.research_acceptance_councils, public.research_acceptance_items from anon, authenticated");
    expect(sql).not.toMatch(/for (insert|update|delete|all) to authenticated/);
    expect(sql).toContain("check (council_id is null or conclusion = 'ELIGIBLE')");
  });
});
