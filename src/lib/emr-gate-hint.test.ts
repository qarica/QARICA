import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { gateMissingSteps, lockReason } from "./emr-gate-hint";

describe("GateHint EMR (chỉ giải thích, không đổi gate)", () => {
  it("liệt kê đủ 3 điều kiện còn thiếu cho gate mới tạo", () => {
    expect(gateMissingSteps({ is_go_live_gate: true, status: "TODO", evidence_url: "", verified: false })).toHaveLength(3);
  });
  it("chỉ còn xác minh khi đã DONE + có minh chứng", () => {
    expect(gateMissingSteps({ is_go_live_gate: true, status: "DONE", evidence_url: "https://x", verified: false })).toEqual(["Người có quyền xác minh hoàn thành dựa trên minh chứng"]);
  });
  it("không còn gì khi đủ DONE + minh chứng + xác minh; không phải gate thì rỗng", () => {
    expect(gateMissingSteps({ is_go_live_gate: true, status: "DONE", evidence_url: "https://x", verified: true })).toEqual([]);
    expect(gateMissingSteps({ is_go_live_gate: false, status: "TODO", evidence_url: "", verified: false })).toEqual([]);
  });
  it("lý do khoá nút theo quyền / chưa phát hành", () => {
    expect(lockReason({ canManage: false, scopeLocked: false })).toContain("quyền");
    expect(lockReason({ canManage: true, scopeLocked: true })).toContain("phát hành");
    expect(lockReason({ canManage: true, scopeLocked: false })).toBeNull();
  });
  it("component chỉ hiển thị: file không gọi API và không đụng tới verified_at/verified_by", () => {
    const src = readFileSync("src/components/gate-hint.tsx", "utf8") + readFileSync("src/lib/emr-gate-hint.ts", "utf8");
    expect(src).not.toMatch(/fetch\(|verified_by|verified_at\s*[:=]/);
  });
});
