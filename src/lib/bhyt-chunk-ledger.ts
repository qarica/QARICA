/**
 * Sổ đối soát các phần (chunk) của một lần nhập: mỗi phần phải được máy chủ xử lý ĐÚNG MỘT LẦN.
 * - Gửi lại phần đã xử lý (thử lại sau lỗi mạng) → không đếm trùng (idempotent), nhưng ghi nhận số lần gửi lại.
 * - Thiếu phần (trình duyệt không gửi, import bị ngắt) → verify() báo chưa đủ; báo cáo phạm vi KHÔNG được hiện PASS cho lô đó.
 * Chỉ đếm theo chỉ số phần; không chứa dữ liệu người bệnh.
 */
export type LedgerVerdict = { complete: boolean; expected: number; received: number; missing: number[]; resent: number; reason?: string };
export class ChunkLedger {
  private done = new Set<string>();
  private resent = 0;
  constructor(private expected: Record<string, number>) {}
  /** Ghi nhận một phần đã xử lý xong; trả true nếu là lần đầu (được phép cộng kết quả), false nếu là lần gửi lại (bỏ qua kết quả). */
  record(kind: string, index: number): boolean {
    const key = `${kind}:${index}`;
    if (this.done.has(key)) { this.resent++; return false; }
    this.done.add(key); return true;
  }
  verify(): LedgerVerdict {
    let expected = 0; let received = 0; const missing: number[] = [];
    for (const [kind, n] of Object.entries(this.expected)) {
      expected += n;
      for (let i = 0; i < n; i++) { if (this.done.has(`${kind}:${i}`)) received++; else if (kind === "local") missing.push(i); }
    }
    const complete = received === expected;
    return { complete, expected, received, missing, resent: this.resent, ...(complete ? {} : { reason: `Mới xử lý ${received}/${expected} phần của file` + (missing.length ? ` (thiếu phần ${missing.slice(0, 10).map((x) => x + 1).join(", ")}${missing.length > 10 ? "…" : ""})` : "") + "; kết quả chưa phản ánh toàn bộ file." }) };
  }
}
