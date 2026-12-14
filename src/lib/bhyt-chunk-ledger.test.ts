import { E } from "./bhyt-rule-evidence-fixture";
import { describe, expect, it } from "vitest";
import { ChunkLedger } from "./bhyt-chunk-ledger";
import { buildRunReport } from "./bhyt-run-report";

describe("ChunkLedger", () => {
  it("đủ phần → complete", () => {
    const l = new ChunkLedger({ local: 3, cross: 1 });
    for (let i = 0; i < 3; i++) l.record("local", i);
    l.record("cross", 0);
    expect(l.verify()).toMatchObject({ complete: true, received: 4, expected: 4, missing: [] });
  });
  it("thiếu phần (trình duyệt không gửi / bị ngắt) → incomplete, nêu phần thiếu", () => {
    const l = new ChunkLedger({ local: 3 });
    l.record("local", 0); l.record("local", 2);
    const v = l.verify();
    expect(v.complete).toBe(false); expect(v.missing).toEqual([1]); expect(v.reason).toContain("2/3");
  });
  it("gửi lại cùng phần: chỉ lần đầu được cộng, đếm số lần gửi lại", () => {
    const l = new ChunkLedger({ local: 2 });
    expect(l.record("local", 0)).toBe(true); expect(l.record("local", 0)).toBe(false); l.record("local", 1);
    expect(l.verify()).toMatchObject({ complete: true, resent: 1, received: 2 });
  });
});

describe("báo cáo phạm vi khi lô chưa đủ dữ liệu", () => {
  it("không còn PASS nào; quy tắc không có phát hiện chuyển INSUFFICIENT_DATA, có lý do", () => {
    const ev = { LAB_INTERVAL_HBA1C_90D: E({ applicable: 3, evaluated: 3, passed: 3 }) };
    const ok = buildRunReport({ byRule: {}, coverage: null, evaluated: ev });
    expect(ok.statuses.PASS).toBeGreaterThan(0);
    const bad = buildRunReport({ byRule: {}, coverage: null, integrity: { complete: false, reason: "Mới xử lý 2/3 phần" }, evaluated: ev });
    expect(bad.statuses.PASS).toBe(0);
    expect(bad.rules.every((r) => r.status !== "PASS")).toBe(true);
    expect(bad.rules.find((r) => r.status === "INSUFFICIENT_DATA")!.reason).toContain("2/3");
    expect(bad.integrity?.complete).toBe(false);
  });
});
