import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Luồng 18/12/2026: nhận file BHXH → xem lỗi (giải trình ở Excel bên ngoài) → mỗi dòng chọn Đồng ý / Không đồng ý xuất toán → duyệt cả lô.
const ui = readFileSync("src/components/bhyt-review-client.tsx", "utf8");

describe("luồng BHYT gọn: rà soát và chọn xuất toán", () => {
  it("nhận file theo đúng loại giám định; danh sách trước giám định chỉ để xem", () => {
    expect(ui).toContain("Nhận file BHXH");
    expect(ui).toContain("Danh sách BHXH gửi trước giám định quý (chỉ xem nguy cơ)");
    expect(ui).toContain("Kết quả sau giám định quý (chọn xuất toán)");
    expect(ui).toContain("Thanh tra (chọn xuất toán)");
    expect(ui).not.toMatch(/IMPORT_KINDS[^;]*"OTHER"/);
    expect(ui).toContain('>Rà soát</button>');
  });

  it("mỗi dòng có 2 nút cho cả dòng, chỉ ở lô BHXH gửi chính thức chưa duyệt; bấm lại để bỏ chọn", () => {
    expect(ui).toContain("if (!b || !batchHasRefund(b.kind))");
    expect(ui).toContain(">Đồng ý xuất toán</button>");
    expect(ui).toContain(">Không đồng ý xuất toán</button>");
    expect(ui).toContain('decide(b.id, g.rows.map((x) => x.id), d === "AGREE" ? null : "AGREE")');
    expect(ui).toContain("b.refund_approved_at || !b.refund ? badge");
  });

  it("duyệt cả lô khi đã chọn hết, có xác nhận; lô đã duyệt mở lại được", () => {
    expect(ui).toContain('action: "APPROVE"');
    expect(ui).toContain("disabled={busy || !b.refund.lines || b.refund.undecided_lines > 0}");
    expect(ui).toContain('action: "REOPEN"');
    expect(ui).toContain(">Mở lại lô</button>");
    expect(ui).toContain('action: "DECIDE_REST", batch_id: b.id, decision, dry: true');
  });

  it("tải lại file gốc kèm cột lỗi và cột xuất toán; thao tác quản lý và lọc thêm được gấp lại", () => {
    expect(ui).toContain("ERRORS_COLUMN_TITLE");
    expect(ui).toContain("if (withRefund) out = appendExplainColumn(out, spec(decs), REFUND_COLUMN_TITLE)");
    expect(ui).toContain("<summary>Thao tác cho quản lý");
    expect(ui).toContain("<summary>Lọc thêm</summary>");
  });

  it("thanh tra xuống trực tiếp không có file: ghi nhận ca thủ công là lựa chọn phụ trong khung nhận file", () => {
    const panel = ui.indexOf("Nhận file BHXH");
    expect(panel).toBeGreaterThan(-1);
    expect(ui.indexOf("Ghi nhận ca thủ công", panel)).toBeGreaterThan(panel);
  });
});
