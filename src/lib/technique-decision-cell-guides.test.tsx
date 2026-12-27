import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { DecisionCell } from "@/components/technique-decision-cell";

// Thẻ kỹ thuật ở menu Danh mục kỹ thuật (cột QĐ QTKT) hiện căn cứ phác đồ Bộ Y tế 12/2026, kể cả khi chưa tải xong hoặc không có QĐ QTKT.
describe("cột QĐ QTKT hiện căn cứ phác đồ", () => {
  it("Định lượng HbA1c [Máu]: hiện dòng phác đồ QĐ 4031, Bảng 2.1 trang 18", () => {
    const html = renderToStaticMarkup(<table><tbody><tr><DecisionCell index={false} name="Định lượng HbA1c [Máu]" codes="" pl1="23.83" /></tr></tbody></table>);
    expect(html).toContain("Phác đồ Bộ Y tế");
    expect(html).toContain("4031");
    expect(html).toContain("trang 18");
  });
  it("dịch vụ không có trong phác đồ thì không hiện", () => {
    const html = renderToStaticMarkup(<table><tbody><tr><DecisionCell index={false} name="Chụp cộng hưởng từ sọ não" codes="" pl1="18.1" /></tr></tbody></table>);
    expect(html).not.toContain("Phác đồ Bộ Y tế");
  });
});
