import { describe, expect, it } from "vitest";
import { runStaffScopeChecksDetailed, type StaffScopeDeps } from "./bhyt-staff-scope";
import type { ReviewLine } from "./bhyt-review-engine";

// Toàn bộ dữ liệu là tổng hợp, không có thông tin nhân sự thật.
const L = (o: Partial<ReviewLine> = {}) => ({ case_ref: "C1", patient_code: "P1", department: "K1", item_code: "t1", item_name: "Kỹ thuật A", amount: 100, order_date: "2026-03-10", performing_staff: "S1", ordering_staff: "O1", ...o } as ReviewLine);
const deps = (status: string, over: Partial<StaffScopeDeps> = {}): StaffScopeDeps => ({
  resolvePractitioner: (c) => (c ? `pid-${c}` : null), pl1Of: new Map([["t1", "pl1"]]), catalogId: new Map([["pl1", "tid1"]]),
  checkScope: async (_p, ids) => ids.map((technique_id) => ({ technique_id, status })), ...over,
});

describe("T06 phạm vi hành nghề — không bỏ qua âm thầm", () => {
  it("OUT_OF_SCOPE sinh phát hiện; IN_SCOPE thì không; có văn bản cho phép thì không", async () => {
    expect((await runStaffScopeChecksDetailed([L()], deps("OUT_OF_SCOPE"))).findings).toHaveLength(1);
    expect((await runStaffScopeChecksDetailed([L()], deps("IN_SCOPE"))).findings).toHaveLength(0);
    const r = await runStaffScopeChecksDetailed([L()], deps("OUT_OF_SCOPE", { hasAuthorization: () => true }));
    expect(r.findings).toHaveLength(0); expect(r.coverage.byReason.AUTHORIZED_BY_DOCUMENT).toBe(1);
  });
  it("chỉ xét người thực hiện (NGUOI_THUC_HIEN), không lấy người chỉ định thay thế; thiếu thì ghi MISSING_PERFORMER", async () => {
    const r = await runStaffScopeChecksDetailed([L({ performing_staff: "" }), L({ performing_staff: "", ordering_staff: "", case_ref: "C2" })], deps("OUT_OF_SCOPE"));
    expect(r.findings).toHaveLength(0);
    expect(r.coverage.byReason.MISSING_PERFORMER).toBe(2);
  });
  it("mã người thực hiện theo đặc tả: GPHN.HD./.CG. và GPHN.CCCD 12 số → lấy GPHN gốc; nhiều người cách ';' — một người trong phạm vi là đạt", async () => {
    const seen: string[] = [];
    const ck = (st: (p: string) => string) => deps("IN_SCOPE", { checkScope: async (p, ids) => { seen.push(p); return ids.map((technique_id) => ({ technique_id, status: st(p) })); } });
    await runStaffScopeChecksDetailed([L({ performing_staff: "G1.HD.12345;G2.079123456789" })], ck(() => "IN_SCOPE"));
    expect(seen.sort()).toEqual(["pid-G1", "pid-G2"]);
    expect((await runStaffScopeChecksDetailed([L({ performing_staff: "G1;G2" })], ck((p) => (p === "pid-G2" ? "IN_SCOPE" : "OUT_OF_SCOPE")))).findings).toHaveLength(0);
    const f = (await runStaffScopeChecksDetailed([L({ performing_staff: "G1;G2" })], ck(() => "OUT_OF_SCOPE"))).findings;
    expect(f).toHaveLength(1); expect(f[0].amount_at_risk).toBe(0); expect(f[0].risk_level).toBe("MEDIUM");
  });
  it("người thực hiện được ưu tiên hơn người chỉ định", async () => {
    const seen: string[] = [];
    await runStaffScopeChecksDetailed([L()], deps("IN_SCOPE", { checkScope: async (p, ids) => { seen.push(p); return ids.map((technique_id) => ({ technique_id, status: "IN_SCOPE" })); } }));
    expect(seen).toEqual(["pid-S1"]);
  });
  it("không ánh xạ nhân sự / mã trùng / không ánh xạ kỹ thuật → có lý do, không phải ngoài phạm vi", async () => {
    const r = await runStaffScopeChecksDetailed([L({ performing_staff: "X" }), L({ performing_staff: "DUP" }), L({ item_code: "t1" })],
      deps("OUT_OF_SCOPE", { resolvePractitioner: (c) => (c === "X" ? null : `pid-${c}`), isAmbiguous: (c) => c === "DUP", catalogId: new Map() }));
    expect(r.findings).toHaveLength(0);
    expect(r.coverage.byReason).toMatchObject({ PRACTITIONER_UNMAPPED: 1, PRACTITIONER_AMBIGUOUS: 1, TECHNIQUE_UNMAPPED: 1 });
    expect(r.coverage.notAssessed).toBe(3); expect(r.coverage.referenceMissing.length).toBeGreaterThan(0);
  });
  it("thiếu danh mục phạm vi (NO_DATA / NO_SCOPE_CONFIG) → REFERENCE_MISSING, không kết luận", async () => {
    for (const [st, reason] of [["NO_DATA", "SCOPE_CATALOG_MISSING"], ["NO_SCOPE_CONFIG", "SCOPE_NOT_CONFIGURED"]] as const) {
      const r = await runStaffScopeChecksDetailed([L()], deps(st));
      expect(r.findings).toHaveLength(0); expect(r.coverage.byReason[reason]).toBe(1); expect(r.coverage.referenceMissing).toHaveLength(1);
    }
  });
  it("GPHN hết hạn so với NGÀY THỰC HIỆN, không dùng ngày hiện tại; thiếu ngày thì không kết luận", async () => {
    const mk = (exp: string) => deps("OUT_OF_SCOPE", { licenseExpiry: () => exp });
    expect((await runStaffScopeChecksDetailed([L({ order_date: "2026-03-10" })], mk("2026-03-01"))).coverage.byReason.LICENSE_EXPIRED_AT_SERVICE).toBe(1);
    expect((await runStaffScopeChecksDetailed([L({ order_date: "2026-03-10" })], mk("2099-01-01"))).findings).toHaveLength(1);
    expect((await runStaffScopeChecksDetailed([L({ order_date: "2026-03-10" })], mk("2026-03-10"))).findings).toHaveLength(1); // đúng ngày hết hạn vẫn còn hiệu lực
    const r = await runStaffScopeChecksDetailed([L({ order_date: null })], mk("2099-01-01"));
    expect(r.findings).toHaveLength(0); expect(r.coverage.byReason.LICENSE_DATE_UNKNOWN).toBe(1);
  });
  it("chưa xác định đăng ký KCB BHYT được ghi nhận, không chặn đánh giá", async () => {
    const r = await runStaffScopeChecksDetailed([L()], deps("IN_SCOPE", { bhytRegistered: () => null }));
    expect(r.coverage.byReason.BHYT_REGISTRATION_UNKNOWN).toBe(1); expect(r.coverage.byReason.IN_SCOPE).toBe(1);
    expect(r.coverage.referenceMissing).toContain("Đăng ký KCB BHYT của người hành nghề");
  });
  it("RPC thiếu technique ID → lỗi bắt đầu bằng 'Không' (route trả nguyên văn)", async () => {
    await expect(runStaffScopeChecksDetailed([L()], deps("x", { checkScope: async () => [] }))).rejects.toThrow(/^Không /);
  });
  it("trạng thái lạ hoặc mâu thuẫn không bị coi là ngoài phạm vi", async () => {
    expect((await runStaffScopeChecksDetailed([L()], deps("WEIRD"))).coverage.byReason.UNRECOGNIZED_STATUS).toBe(1);
    const r = await runStaffScopeChecksDetailed([L()], deps("x", { checkScope: async () => [{ technique_id: "tid1", status: "IN_SCOPE" }, { technique_id: "tid1", status: "OUT_OF_SCOPE" }] }));
    expect(r.findings).toHaveLength(0); expect(r.coverage.byReason.UNRECOGNIZED_STATUS).toBe(1);
  });
  it("dòng không phải kỹ thuật không bị tính là thiếu dữ liệu", async () => {
    const r = await runStaffScopeChecksDetailed([L({ item_code: "thuoc1" })], deps("OUT_OF_SCOPE"));
    expect(r.coverage.byReason.NOT_TECHNIQUE_LINE).toBe(1); expect(r.coverage.notAssessed).toBe(0);
  });
  it("401 người, mỗi người một dòng trong danh mục 301 kỹ thuật: mọi dòng được xét", async () => {
    const lines = Array.from({ length: 401 }, (_, i) => L({ case_ref: `c${i}`, performing_staff: `s${i}`, item_code: `t${i % 301}` }));
    const r = await runStaffScopeChecksDetailed(lines, deps("OUT_OF_SCOPE", { pl1Of: new Map(Array.from({ length: 301 }, (_, i) => [`t${i}`, `p${i}`])), catalogId: new Map(Array.from({ length: 301 }, (_, i) => [`p${i}`, `k${i}`])) }));
    expect(r.findings).toHaveLength(401); expect(r.coverage.assessed).toBe(401);
  });
});

describe("T06 – văn bản cho phép/phân quyền kỹ thuật theo ngày hiệu lực", () => {
  const auth = (from: string | null, to: string | null) => (_p: string, _t: string, d: string | null) => (!d ? "UNKNOWN_DATE" as const : (from === null || from <= d) && (to === null || d < to));
  it("phân quyền còn hiệu lực tại ngày thực hiện → không báo; trước ngày cấp hoặc sau ngày thu hồi → vẫn báo", async () => {
    expect((await runStaffScopeChecksDetailed([L({ order_date: "2026-03-10" })], deps("OUT_OF_SCOPE", { hasAuthorization: auth("2026-01-01", null) }))).findings).toHaveLength(0);
    expect((await runStaffScopeChecksDetailed([L({ order_date: "2026-03-10" })], deps("OUT_OF_SCOPE", { hasAuthorization: auth("2026-04-01", null) }))).findings).toHaveLength(1);
    expect((await runStaffScopeChecksDetailed([L({ order_date: "2026-03-10" })], deps("OUT_OF_SCOPE", { hasAuthorization: auth("2026-01-01", "2026-03-01") }))).findings).toHaveLength(1);
  });
  it("thiếu ngày thực hiện: không kết luận (ghi rõ lý do), không coi là được phép hay vi phạm", async () => {
    const r = await runStaffScopeChecksDetailed([L({ order_date: null })], deps("OUT_OF_SCOPE", { hasAuthorization: auth("2026-01-01", null) }));
    expect(r.findings).toHaveLength(0); expect(r.coverage.byReason.AUTHORIZATION_DATE_UNKNOWN).toBe(1);
  });
});

describe("T06 – chia lô RPC cho cùng một người hành nghề", () => {
  const codes = Array.from({ length: 601 }, (_, i) => "t" + i);
  const lines = codes.map(item_code => L({ case_ref: item_code, item_code }));
  const mapping = new Map(codes.map(code => [code, code] as const));
  const catalog = { pl1Of: mapping, catalogId: mapping };

  it("gửi mỗi mã một lần, giữ cả hai hồ sơ ngoài phạm vi ở lô cuối", async () => {
    const batches: string[][] = [];
    const result = await runStaffScopeChecksDetailed([...lines, L({ case_ref: "repeat", item_code: "t600" })],
      deps("IN_SCOPE", { ...catalog, checkScope: async (_, ids) => {
        batches.push([...ids]);
        return ids.map(technique_id => ({ technique_id, status: technique_id === "t600" ? "OUT_OF_SCOPE" : "IN_SCOPE" })).reverse();
      } }));
    expect(batches.map(batch => batch.length)).toEqual([300, 300, 1]);
    expect(batches.flat()).toEqual(codes);
    expect(result.coverage.assessed).toBe(602);
    expect(result.coverage.byReason.IN_SCOPE).toBe(600);
    expect(result.findings.map(f => f.case_ref).sort()).toEqual(["repeat", "t600"]);
  });

  it("không trả báo cáo một phần khi RPC lô cuối trả nhầm mã của lô đầu", async () => {
    await expect(runStaffScopeChecksDetailed(lines, deps("IN_SCOPE", {
      ...catalog, checkScope: async (_, ids) => ids.map(id => ({
        technique_id: id === "t600" ? "t0" : id, status: "IN_SCOPE",
      })),
    }))).rejects.toThrow(/thiếu kỹ thuật được yêu cầu/);
  });
});
