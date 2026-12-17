// Lô nhập sổ rà soát BHYT: loại, nhãn và quy tắc cộng tiền dùng chung giữa API, trang và test.
export const BATCH_KINDS = ["SELF_CHECK", "PRE_NOTICE", "TOPIC", "QUARTERLY", "INSPECTION", "OTHER"] as const;
export type BatchKind = (typeof BATCH_KINDS)[number];
export const BATCH_KIND_LABEL: Record<BatchKind, string> = { SELF_CHECK: "Bệnh viện tự kiểm tra", PRE_NOTICE: "BHXH gửi trước (chuẩn bị giám định)", TOPIC: "Giám định chuyên đề", QUARTERLY: "Giám định quý", INSPECTION: "Thanh tra", OTHER: "Khác" };
/** Tự kiểm tra là phát hiện nội bộ, chưa phải khoản BHXH nêu: không cộng vào tiền theo quý/chuyên đề/tổng hợp bác sĩ. */
export const COUNTS_TOWARD_TOTAL: Record<BatchKind, boolean> = { SELF_CHECK: false, PRE_NOTICE: false, TOPIC: true, QUARTERLY: true, INSPECTION: true, OTHER: true };
/** Loại lô không bắt buộc chọn quý (tự kiểm tra, khác; BHXH gửi trước có thể chọn quý nhưng không bắt buộc). */
/** Lô BHXH gửi để giải trình (chuyên đề, sau giám định quý, thanh tra): file chỉ gồm các dòng bị nêu, KHÔNG phải toàn bộ chi phí của ca.
 * Quy tắc kết luận từ việc "ca không có" một dòng khác (y lệnh sau, phẫu thuật/thủ thuật…) không đánh giá được trên các file này. */
export const PARTIAL_CASE_BATCH_KINDS: readonly BatchKind[] = ["TOPIC", "QUARTERLY", "INSPECTION"];
export const PARTIAL_CASE_REASON = "File BHXH chỉ gồm các dòng bị nêu, không đủ toàn bộ chi phí của ca";
export const PERIOD_OPTIONAL: readonly BatchKind[] = ["SELF_CHECK", "PRE_NOTICE", "OTHER"];
export const OBJECT_TYPES = ["DRUG", "TECHNIQUE", "SUPPLY", "OTHER"] as const;
export const OBJECT_LABEL: Record<(typeof OBJECT_TYPES)[number], string> = { DRUG: "Thuốc", TECHNIQUE: "Dịch vụ kỹ thuật", SUPPLY: "Vật tư y tế", OTHER: "Khác" };
export const isPeriod = (v: unknown) => typeof v === "string" && /^\d{4}-Q[1-4]$/.test(v);
export const batchTitle = (b: { kind: string; label: string; period?: string | null; source_file?: string | null }) => `${BATCH_KIND_LABEL[b.kind as BatchKind] ?? b.kind} · ${b.label}${b.source_file ? ` · ${b.source_file}` : ""}`;
