import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { addDaysIso, buildPeriods, journalLabel, journalSummary, periodRange, LEDGER_EPOCH } from "./lab-supplies-period";
import { fmtDateTime } from "./lab-supplies";

const read = (p: string) => readFileSync(p, "utf8");

// Báo cáo thực tế: "sau khi chốt kỳ không xem lại được sổ đã chốt / nhật ký sổ" và phiếu nhập Excel mang ngày sau ngày chốt.
describe("Kỳ sổ kho: đã chốt vẫn xem lại được", () => {
  const closing = { id: "c1", period_start: "2026-10-26", period_end: "2026-11-25", note: "Chốt Tháng 11/2026", created_at: "2026-11-29T13:32:27Z", created_by_name: "Thủ kho" };

  it("addDaysIso qua cuối tháng/năm", () => {
    expect(addDaysIso("2026-11-25", 1)).toBe("2026-11-26");
    expect(addDaysIso("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("kỳ đang mở bắt đầu ngay sau kỳ chốt gần nhất; kỳ đã chốt giữ ngày bắt đầu đã lưu", () => {
    const ps = buildPeriods([closing], "2026-11-29");
    expect(ps.map((p) => p.key)).toEqual(["open", "closed:c1"]);
    expect(ps[0]).toMatchObject({ from: "2026-11-26", to: "2026-11-29", closed: false });
    expect(ps[1]).toMatchObject({ from: "2026-10-26", to: "2026-11-25", closed: true });
    expect(ps[1].label).toContain("26/10/2026 → 25/11/2026");
    expect(ps[1].label).toContain("đã chốt");
  });

  it("kỳ chốt đầu tiên chưa có ngày bắt đầu = từ đầu sổ; kỳ sau nối liền kỳ trước", () => {
    const first = { ...closing, id: "a", period_start: null, period_end: "2026-10-25" };
    const second = { ...closing, id: "b", period_start: null, period_end: "2026-11-25" };
    const ps = buildPeriods([second, first], "2026-11-29");
    const closed = ps.filter((p) => p.closed);
    expect(closed[0].closing?.id).toBe("b");
    expect(closed[0].from).toBe("2026-10-26");
    expect(closed[1].from).toBeNull();
    expect(periodRange(closed[1])).toEqual({ from: LEDGER_EPOCH, to: "2026-10-25" });
  });

  it("chưa chốt kỳ nào: chỉ có kỳ đang mở từ đầu sổ", () => {
    const ps = buildPeriods([], "2026-11-29");
    expect(ps).toHaveLength(1);
    expect(ps[0]).toMatchObject({ key: "open", from: null, closed: false });
  });
});

describe("Nhật ký sổ", () => {
  it("có nhãn tiếng Việt cho các sự kiện chính, sự kiện lạ vẫn đọc được", () => {
    expect(journalLabel("LAB_SUPPLY_CLOSE_PERIOD")).toBe("Chốt kỳ");
    expect(journalLabel("LAB_SUPPLY_REOPEN_PERIOD")).toBe("Mở lại kỳ");
    expect(journalLabel("LAB_SUPPLY_SOMETHING_NEW")).toBe("something new");
  });
  it("mô tả: chốt kỳ, mở lại kỳ có lý do, chuẩn hóa ngày", () => {
    expect(journalSummary("LAB_SUPPLY_CLOSE_PERIOD", null, { period_end: "2026-11-25" }, null)).toBe("Chốt kỳ đến hết ngày 25/11/2026");
    expect(journalSummary("LAB_SUPPLY_REOPEN_PERIOD", null, { reopened_period_end: "2026-11-25", reason: "Chốt nhầm ngày" }, "x")).toBe("Mở lại kỳ đến hết ngày 25/11/2026 - lý do: Chốt nhầm ngày");
    expect(journalSummary("LAB_SUPPLY_IMPORT_REDATE", null, { count: 433, opening_date: "2026-10-25", period_total_date: "2026-11-25" }, null)).toContain("433 phiếu");
  });
  it("chuyển mặt hàng sang kho khác hiện rõ nhóm cũ → nhóm mới", () => {
    expect(journalLabel("LAB_SUPPLY_ITEM_RECLASSIFY")).toBe("Chuyển mặt hàng sang kho khác");
    expect(journalSummary("LAB_SUPPLY_ITEM_RECLASSIFY", { code: "ACL0002", category: "CONSUMABLE" }, { code: "ACL0002", category: "REAGENT" }, null)).toBe("ACL0002: Vật tư tiêu hao → Hóa chất / thuốc thử");
  });
  it("fmtDateTime theo giờ Việt Nam", () => {
    expect(fmtDateTime("2026-11-29T13:32:27Z")).toBe("29/11/2026 20:32");
    expect(fmtDateTime(null)).toBe("-");
  });
});

describe("Migration và giao diện", () => {
  it("migration thêm period_start, chuẩn hóa ngày phiếu Excel về kỳ 26/10–25/11 và bật lại trigger bất biến", () => {
    const sql = read("supabase/migrations/20261203000003_lab_supply_closed_period_ledger_v1.sql");
    expect(sql).toContain("add column if not exists period_start date");
    for (const ref of ["TON-DAU-T10-2026", "TON-DAU-T11-2026", "NHAP-TONG-T11-2026", "XUAT-TONG-T11-2026"]) expect(sql).toContain(ref);
    expect(sql).toContain("date '2026-10-25'");
    expect(sql).toContain("date '2026-11-25'");
    expect(sql).toContain("enable trigger lab_supply_movements_immutable");
    expect(sql).toContain("enable trigger lab_supply_closings_immutable");
    expect(sql).toContain("LAB_SUPPLY_IMPORT_REDATE");
    expect(sql).toContain("p_period_start date default null");
  });

  it("sổ phiếu phân trang ở máy chủ theo kỳ, không còn cắt 300 phiếu gần nhất", () => {
    const route = read("src/app/api/lab-supplies/movements/route.ts");
    expect(route).toContain("pagedLedger");
    expect(route).toContain("fetchAllPages");
    const ledger = read("src/components/lab-supplies-ledger.tsx");
    expect(ledger).toContain("/api/lab-supplies/movements?");
    expect(ledger).not.toContain("Hiển thị 300 phiếu gần nhất");
    for (const label of [">Kỳ đã chốt</button>", ">Nhật ký sổ</button>"]) expect(ledger).toContain(label);
  });

  it("nhật ký sổ chỉ đọc từ audit_logs của Kho; danh sách kỳ có cả lịch sử mở lại", () => {
    const journal = read("src/app/api/lab-supplies/journal/route.ts");
    expect(journal).toContain('.like("action_type", "LAB_SUPPLY_%")');
    expect(journal).not.toMatch(/\.(delete|update|insert)\(/);
    const closings = read("src/app/api/lab-supplies/closings/route.ts");
    expect(closings).toContain("lab_supply_period_reopenings");
    expect(closings).toContain("period_start");
  });

  it("chốt kỳ đầu tiên hỏi ngày bắt đầu kỳ", () => {
    const s = read("src/components/lab-supplies-stocktake.tsx");
    expect(s).toContain("Kỳ bắt đầu từ ngày");
    expect(s).toContain("period_start: lastClosing ? undefined : closeStart || undefined");
  });
});

describe("Dòng Chốt kỳ thẳng hàng", () => {
  it("thanh chốt kỳ căn đáy để ô ngày (có nhãn phía trên) ngang ô ghi chú và các nút", () => {
    expect(read("src/components/lab-supplies-stocktake.tsx")).toContain('className="ls-bar ls-bar-end ls-bar-bottom"');
    expect(read("src/components/lab-supplies-client.tsx")).toContain(".lab-supplies .ls-bar.ls-bar-bottom{align-items:flex-end}");
  });
});
