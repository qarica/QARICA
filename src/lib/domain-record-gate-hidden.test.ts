import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const page = readFileSync("src/components/domain-record-page.tsx", "utf8");

describe("Trang chi tiết hồ sơ không còn khung Gate nghiệp vụ từ tài liệu nguồn", () => {
  it("không vẽ khung gate tĩnh", () => {
    expect(page).not.toContain("GATE NGHIỆP VỤ TỪ TÀI LIỆU NGUỒN");
    expect(page).not.toContain("<OperatingGate");
  });
});
