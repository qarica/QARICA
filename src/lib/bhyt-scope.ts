// Phạm vi xem sổ rà soát BHYT. Không gắn với bệnh viện/khoa cụ thể: chỉ dựa vào quyền và phạm vi tài khoản.
export type BhytScope = { all: boolean; departmentIds: string[] };

/**
 * Xem tất cả: có quyền bhyt_review.manage hoặc phạm vi toàn viện (HOSPITAL).
 * Còn lại: chỉ khoa/phòng của mình (khoa chính + khoa được gán vai trò đang hoạt động); không có khoa thì không thấy ca nào.
 */
export function departmentScopeOf(user: { permissions: string[]; scopeTypes: string[]; primaryDepartmentId: string | null }, roleDepartmentIds: string[]): BhytScope {
  if (user.permissions.includes("bhyt_review.manage") || user.scopeTypes.includes("HOSPITAL")) return { all: true, departmentIds: [] };
  return { all: false, departmentIds: [...new Set([user.primaryDepartmentId, ...roleDepartmentIds].filter((x): x is string => !!x))] };
}
