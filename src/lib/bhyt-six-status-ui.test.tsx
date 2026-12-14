// @vitest-environment node
import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { BhytRunReportPanel } from "../components/bhyt-run-report-panel";
import { buildRunReport } from "./bhyt-run-report";
import { RESULT_STATUSES, RESULT_STATUS_LABEL } from "./bhyt-coverage";
import { emptyEvidence, type RuleEvidence } from "./bhyt-rule-evidence";

const ev = (o: Partial<RuleEvidence>): RuleEvidence => ({ ...emptyEvidence(), ran: true, ...o });
/** Sáu trạng thái đi từ bằng chứng thực thi → báo cáo → giao diện; thiếu dữ liệu/danh mục không bao giờ hiển thị "Đạt". */
describe("sáu trạng thái kết quả: backend → báo cáo → UI", () => {
  const report = buildRunReport({
    byRule: { PRICE_ABOVE_NQ: 2, ICD_MISSING: 0 },
    coverage: null,
    disabledRules: ["DUPLICATE_ITEM"],
    evaluated: {
      PRICE_ABOVE_NQ: ev({ applicable: 5, evaluated: 5, failed: 2, passed: 3 }),
      LIMIT_EXCEEDED: ev({ applicable: 4, evaluated: 4, passed: 4 }),
      ICD_MISSING: ev({ applicable: 3, reference_missing: 3, reasons: ["Chưa nạp quy tắc chẩn đoán–dịch vụ"] }),
      NOT_CONCURRENT: ev({ applicable: 6, evaluated: 2, passed: 2, insufficient: 4, reasons: ["thiếu ngày"] }),
      ICD_MISMATCH: ev({ applicable: 0 }),
    },
    now: new Date("2026-12-14T00:00:00Z"),
  });
  const st = (c: string) => report.rules.find((r) => r.code === c)!.status;
  it("mỗi trạng thái xuất hiện đúng điều kiện", () => {
    expect(st("PRICE_ABOVE_NQ")).not.toBe("PASS"); // có phát hiện
    expect(st("LIMIT_EXCEEDED")).toBe("PASS");
    expect(st("ICD_MISSING")).toBe("REFERENCE_MISSING");
    expect(st("NOT_CONCURRENT")).toBe("INSUFFICIENT_DATA");
    expect(st("ICD_MISMATCH")).toBe("NOT_APPLICABLE");
    expect(st("DUPLICATE_ITEM")).toBe("NOT_APPLICABLE");
    expect(st("EXAM_VISIT_RATIO_SCALE")).toBe("INSUFFICIENT_DATA"); // không có bằng chứng → không PASS
  });
  it("tổng các trạng thái bằng tổng quy tắc", () => {
    expect(Object.values(report.statuses).reduce((a, b) => a + b, 0)).toBe(report.rules_total);
  });
  it("UI hiển thị đủ sáu nhãn trạng thái và số đếm; quy tắc thiếu dữ liệu/danh mục KHÔNG mang nhãn 'Đạt'", () => {
    const html = renderToStaticMarkup(createElement(BhytRunReportPanel, { report }));
    for (const s of RESULT_STATUSES) expect(html).toContain(RESULT_STATUS_LABEL[s]);
    const row = (code: string) => html.split(`<span class="subline">${code}</span>`)[1]?.split("</tr>")[0] ?? "";
    expect(row("ICD_MISSING")).toContain(RESULT_STATUS_LABEL.REFERENCE_MISSING);
    expect(row("ICD_MISSING")).not.toContain(`>${RESULT_STATUS_LABEL.PASS}<`);
    expect(row("NOT_CONCURRENT")).toContain(RESULT_STATUS_LABEL.INSUFFICIENT_DATA);
    expect(row("NOT_CONCURRENT")).not.toContain(`>${RESULT_STATUS_LABEL.PASS}<`);
    expect(row("LIMIT_EXCEEDED")).toContain(`>${RESULT_STATUS_LABEL.PASS}<`);
  });
  it("lô chưa đủ dữ liệu (integrity.complete=false): không quy tắc nào PASS", () => {
    const r = buildRunReport({ byRule: {}, coverage: null, evaluated: { LIMIT_EXCEEDED: ev({ applicable: 4, evaluated: 4, passed: 4 }) }, integrity: { complete: false, reason: "thiếu phần" } });
    expect(r.rules.every((x) => x.status !== "PASS")).toBe(true);
  });
});
