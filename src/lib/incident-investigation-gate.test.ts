import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { rpcErrorMessage } from "@/lib/rpc-compat";

// Rà soát 25/12: "Hoàn tất điều tra" báo lỗi chung chung vì RPC đòi ít nhất 1
// yếu tố góp phần đã lưu, trong khi màn hình vẫn báo "đủ gate RCA".
describe("hoàn tất điều tra sự cố", () => {
  it("dịch lỗi RPC thiếu yếu tố góp phần / RCA chưa đủ sang câu cụ thể", () => {
    expect(rpcErrorMessage({ message: "RCA requires at least one structured contributing factor before investigation completion" }, "x")).toContain("yếu tố góp phần");
    expect(rpcErrorMessage({ message: "Structured RCA gate incomplete: Timeline >=1, Fishbone >=1, Root Cause >=1; Five Why optional but >=3 when used" }, "x")).toContain("nguyên nhân gốc");
  });

  it("nút Hoàn tất điều tra chỉ mở khi đã lưu yếu tố góp phần và RCA đủ", () => {
    const client = readFileSync("src/components/incident-workflow-client.tsx", "utf8");
    expect(client).toContain("const rcaGateReady=!rcaRequired||(rcaReady&&factorCount>=1);");
    expect(client).toContain("onSavedCountChange={setFactorCount}");
    expect(client).toContain("disabled={busy||refreshing||!rcaGateReady||!conclusion.trim()}");
  });

  it("người tạo CAPA thấy nút phê duyệt bị khóa kèm lý do", () => {
    const client = readFileSync("src/components/capa-workflow-client.tsx", "utf8");
    expect(client).toContain("disabled={busy||refreshing||isCreator}");
  });
});
