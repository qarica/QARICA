import { describe, expect, it } from "vitest";
import { isTestAccount, withoutTestAccounts } from "./test-accounts";

describe("isTestAccount", () => {
  it("nhận diện email kiểm thử", () => {
    expect(isTestAccount({ email: "qarica.test.verify@qarica.com", full_name: "Ai đó" })).toBe(true);
    expect(isTestAccount({ email: "QARICA.TEST.KHOA@qarica.com" })).toBe(true);
  });
  it("nhận diện họ tên bắt đầu bằng TEST", () => {
    expect(isTestAccount({ full_name: "TEST VERIFY QC" })).toBe(true);
    expect(isTestAccount({ full_name: "  TEST KHOA BHYT QC" })).toBe(true);
  });
  it("không loại nhầm người thật", () => {
    expect(isTestAccount({ email: "qlcl01@qarica.com", full_name: "Nguyễn Văn A" })).toBe(false);
    expect(isTestAccount({ full_name: "Testa Nguyễn" })).toBe(false);
    expect(isTestAccount({ email: "test@benhvien.vn", full_name: "Lê Thị Test" })).toBe(false);
    expect(isTestAccount(null)).toBe(false);
  });
  it("lọc danh sách", () => {
    const rows = [{ full_name: "TEST DMKT QC" }, { full_name: "Trần B" }, { email: "qarica.test.x@qarica.com", full_name: "X" }];
    expect(withoutTestAccounts(rows)).toEqual([{ full_name: "Trần B" }]);
    expect(withoutTestAccounts(null)).toEqual([]);
  });
});
