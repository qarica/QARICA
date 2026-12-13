import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

describe("mọi file import đều dò bộ quy tắc, kể cả file hiểu là BHXH báo lỗi", () => {
  const ui = readFileSync("src/components/bhyt-review-client.tsx", "utf8");
  const insurer = ui.slice(ui.indexOf("async function handleInsurer"), ui.indexOf("async function handleTopics"));
  it("handleInsurer gọi thêm API import không kind (bộ quy tắc) trên từng phần và cộng dồn kết quả", () => {
    expect(insurer).toContain('kind: "INSURER"'); // vẫn ghi các ca BHXH nêu
    expect(insurer).toMatch(/call\("\/api\/bhyt-review\/import", "POST", \{ mode, file_name: fileName, batch_id: batchId \?\? undefined, row_offset: offset, rows: ch,/);
    expect(insurer).toContain("mergePreview(ruleAgg, r)");
  });
  it("báo rõ khi bộ quy tắc không chạy được thay vì im lặng", () => {
    expect(insurer).toContain("Bộ quy tắc KHÔNG chạy được");
  });
});
