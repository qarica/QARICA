import { afterAll, beforeAll } from "vitest";
import { __setMaNhomTableForTest, type MaNhomKind } from "./bhyt-ma-nhom";

/** Bảng MA_NHOM GIẢ ĐỊNH chỉ dùng để kiểm logic của từng rule khi nhóm đã được cấu hình (KHÔNG phải căn cứ pháp lý). */
export const ASSUMED_FOR_RULE_TESTS: Record<string, { kind: MaNhomKind }> = {
  "1": { kind: "LAB" }, "2": { kind: "IMAGING" }, "3": { kind: "DRUG" }, "5": { kind: "DRUG" }, "4": { kind: "DRUG" },
  "7": { kind: "PROCEDURE" }, "8": { kind: "PROCEDURE" }, "9": { kind: "SUPPLY" }, "10": { kind: "SUPPLY" }, "14": { kind: "BED" }, "15": { kind: "BED" }, "17": { kind: "OTHER" },
};
export function applyAssumedMaNhom() { beforeAll(() => __setMaNhomTableForTest(ASSUMED_FOR_RULE_TESTS)); afterAll(() => __setMaNhomTableForTest(null)); }
