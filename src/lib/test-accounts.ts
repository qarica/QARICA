/**
 * Tài khoản kiểm thử nội bộ (email qarica.test.*, họ tên bắt đầu bằng "TEST ")
 * vẫn cần hoạt động để kiểm thử, nhưng không được xuất hiện trong các danh sách
 * chọn người phụ trách / người được giao việc của nghiệp vụ thật.
 * Trang quản trị người dùng vẫn hiển thị đầy đủ, không dùng bộ lọc này.
 */
export type PersonLike = { email?: string | null; full_name?: string | null };

export function isTestAccount(p: PersonLike | null | undefined): boolean {
  if (!p) return false;
  const email = String(p.email || "").trim().toLowerCase();
  if (email.startsWith("qarica.test.")) return true;
  const name = String(p.full_name || "").trim();
  return /^TEST\s/.test(name);
}

export function withoutTestAccounts<T extends PersonLike>(rows: T[] | null | undefined): T[] {
  return (rows ?? []).filter((r) => !isTestAccount(r));
}
