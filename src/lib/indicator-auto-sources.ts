// Nguồn tự tính chỉ số từ dữ liệu có sẵn trong QARICA. Mỗi nguồn trả tử số/mẫu số (hoặc một con số đếm) cho một kỳ đo và, nếu phân công gắn khoa, chỉ tính cho khoa đó.
// Khóa nguồn lưu ở indicator_auto_bindings; kết quả đi qua RPC lưu kỳ đo hiện có nên vẫn phải gửi/xác minh như chỉ số nhập tay.
export type AutoKind = "rate" | "count";
export type AutoResult = { numerator: number; denominator: number | null } | { skip: string };
export type AutoPeriod = { start: string; end: string };
export type AutoContext = { admin: any; organizationId: string; departmentId: string | null; period: AutoPeriod };
export type AutoSource = { key: string; label: string; description: string; kind: AutoKind; compute: (ctx: AutoContext) => Promise<AutoResult> };

const nextDay = (d: string) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + 1); return x.toISOString().slice(0, 10); };
async function countOf(q: any): Promise<number> { const { count, error } = await q; if (error) throw new Error(error.message); return count ?? 0; }
const rate = (num: number, den: number): AutoResult => (den > 0 ? { numerator: num, denominator: den } : { skip: "Không có dữ liệu trong kỳ để tính." });

export const AUTO_SOURCES: AutoSource[] = [
  {
    key: "HSBA_AUDIT_PASS_RATE", kind: "rate", label: "Tỷ lệ HSBA đạt (kiểm tra bảng kiểm)",
    description: "Số lượt kiểm tra HSBA có kết quả chung ĐẠT / tổng số lượt kiểm tra HSBA đã chấm trong kỳ (theo ngày kiểm tra).",
    async compute({ admin, organizationId, departmentId, period }) {
      const base = () => { let q = admin.from("hsba_audits").select("id", { count: "exact", head: true }).eq("organization_id", organizationId).eq("audit_type", "HSBA").in("overall_result", ["PASS", "PARTIAL", "FAIL"]).gte("audited_at", period.start).lt("audited_at", nextDay(period.end)); if (departmentId) q = q.eq("department_id", departmentId); return q; };
      const [den, num] = await Promise.all([countOf(base()), countOf(base().eq("overall_result", "PASS"))]);
      return rate(num, den);
    },
  },
  {
    key: "HSBA_FINDING_RESOLVED_RATE", kind: "rate", label: "Tỷ lệ phát hiện HSBA đã khắc phục",
    description: "Số phát hiện từ kiểm tra HSBA tạo trong kỳ đã có ngày khắc phục / tổng số phát hiện tạo trong kỳ.",
    async compute({ admin, organizationId, departmentId, period }) {
      const base = () => { let q = admin.from("hsba_audit_findings").select("id", { count: "exact", head: true }).eq("organization_id", organizationId).gte("created_at", period.start).lt("created_at", nextDay(period.end)); if (departmentId) q = q.eq("department_id", departmentId); return q; };
      const [den, num] = await Promise.all([countOf(base()), countOf(base().not("resolved_at", "is", null))]);
      return rate(num, den);
    },
  },
  {
    key: "BHYT_FINDING_COUNT", kind: "count", label: "Số ca nghi sai lệch BHYT phát hiện",
    description: "Số ca trong sổ rà soát rủi ro BHYT có ngày rà soát trong kỳ.",
    async compute({ admin, organizationId, departmentId, period }) {
      let q = admin.from("bhyt_review_findings").select("id", { count: "exact", head: true }).eq("organization_id", organizationId).gte("review_date", period.start).lte("review_date", period.end);
      if (departmentId) q = q.eq("department_id", departmentId);
      return { numerator: await countOf(q), denominator: null };
    },
  },
  {
    key: "BHYT_HIGH_RISK_COUNT", kind: "count", label: "Số ca BHYT nguy cơ cao",
    description: "Số ca nguy cơ cao trong sổ rà soát BHYT có ngày rà soát trong kỳ.",
    async compute({ admin, organizationId, departmentId, period }) {
      let q = admin.from("bhyt_review_findings").select("id", { count: "exact", head: true }).eq("organization_id", organizationId).eq("risk_level", "HIGH").gte("review_date", period.start).lte("review_date", period.end);
      if (departmentId) q = q.eq("department_id", departmentId);
      return { numerator: await countOf(q), denominator: null };
    },
  },
  {
    key: "BHYT_FINDING_HANDLED_RATE", kind: "rate", label: "Tỷ lệ ca BHYT đã được xử lý",
    description: "Số ca BHYT trong kỳ đã giải trình/điều chỉnh/ghi nhận kết quả (không còn ở trạng thái mới phát hiện) / tổng số ca trong kỳ.",
    async compute({ admin, organizationId, departmentId, period }) {
      const base = () => { let q = admin.from("bhyt_review_findings").select("id", { count: "exact", head: true }).eq("organization_id", organizationId).gte("review_date", period.start).lte("review_date", period.end); if (departmentId) q = q.eq("department_id", departmentId); return q; };
      const [den, open] = await Promise.all([countOf(base()), countOf(base().eq("status", "OPEN"))]);
      return rate(den - open, den);
    },
  },
  {
    key: "PRACTITIONER_VALID_LICENSE_RATE", kind: "rate", label: "Tỷ lệ nhân sự có chứng chỉ hành nghề còn hiệu lực",
    description: "Số hồ sơ hành nghề còn hạn tại ngày cuối kỳ (hoặc không ghi hạn) / tổng số hồ sơ hành nghề đã đăng ký.",
    async compute({ admin, organizationId, departmentId, period }) {
      const base = () => { let q = admin.from("practitioner_credentials").select("id", { count: "exact", head: true }).eq("organization_id", organizationId); if (departmentId) q = q.eq("department_id", departmentId); return q; };
      const [den, valid] = await Promise.all([countOf(base()), countOf(base().or(`license_expiry_date.is.null,license_expiry_date.gte.${period.end}`))]);
      return rate(valid, den);
    },
  },
];
export const autoSourceByKey = (key: string) => AUTO_SOURCES.find((s) => s.key === key);
/** Chỉ số tính theo tỷ lệ (PERCENTAGE/RATIO/RATE) cần nguồn dạng rate; chỉ số đếm/giá trị thô cần nguồn dạng count. */
export function sourceCompatible(source: AutoSource, calculationType: string | null | undefined): boolean {
  const t = String(calculationType || "").toUpperCase();
  if (["PERCENTAGE", "RATIO", "RATE"].includes(t)) return source.kind === "rate";
  if (["COUNT", "RAW"].includes(t)) return source.kind === "count";
  return false;
}
