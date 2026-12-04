export type HealthCounts = { usersNoDepartment: number; departmentsNoStaff: number; docsOverdue: number };
export type DigestCounts = { openSerious: number; capaOverdue: number; docsOverdue: number; emrGateOpen: number };

export function healthSummary(c: HealthCounts) {
  const parts = [
    c.usersNoDepartment ? `${c.usersNoDepartment} tài khoản chưa gán khoa/đơn vị` : "",
    c.departmentsNoStaff ? `${c.departmentsNoStaff} khoa đang hoạt động chưa có nhân sự` : "",
    c.docsOverdue ? `${c.docsOverdue} công văn quá hạn chưa hoàn thành` : "",
  ].filter(Boolean);
  return parts.length ? parts.join("; ") : null;
}

export function digestSummary(c: DigestCounts) {
  const parts = [
    c.openSerious ? `${c.openSerious} sự cố nghiêm trọng đang mở` : "",
    c.capaOverdue ? `${c.capaOverdue} CAPA quá hạn thực hiện` : "",
    c.docsOverdue ? `${c.docsOverdue} công văn quá hạn` : "",
    c.emrGateOpen ? `${c.emrGateOpen} hạng mục EMR Go-live gate chưa PASS` : "",
  ].filter(Boolean);
  return parts.length ? parts.join("; ") : "Không có điểm nóng nào trong tuần này.";
}
