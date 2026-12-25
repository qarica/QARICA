import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { RoundDashboard } from "@/components/round-dashboard";
import type { DashRow } from "./set-dashboard";

const row = (code: string, level: number, over: Partial<DashRow> = {}): DashRow => ({ code, standardCode: "A1.1", standardName: "TC", part: "A", chapter: "A", level, applicable: true, leveled: "", score: null, maxScore: null, status: "", dept: "", sampleTotal: null, samplePass: null, riskFreq: "", riskConseq: "", riskLevel: "", ...over });

describe("Tổng quan TCCS 01:2026/BYT", () => {
  it("chưa chấm: hiện 'CHƯA CHẤM ĐIỂM', 4 thẻ chỉ số và bảng điều kiện xếp mức", () => {
    const html = renderToStaticMarkup(<RoundDashboard model="LEVELED_PASS_FAIL" rows={[row("1", 1), row("2", 2), row("3", 3)]} />);
    expect(html).toContain("CHƯA CHẤM ĐIỂM");
    for (const t of ["Đạt", "Không đạt", "Không áp dụng", "Nguy cơ cao / Cảnh báo", "Đánh giá điều kiện xếp mức theo Mục 5.4.2"]) expect(html).toContain(t);
  });
  it("có kết quả: đếm đúng Đạt/Không đạt/Không áp dụng và nguy cơ Rất cao/Cao", () => {
    const rows = [row("1", 1, { leveled: "PASS" }), row("2", 1, { leveled: "FAIL", riskFreq: "CERTAIN", riskConseq: "SEVERE" }), row("3", 2, { leveled: "NA", applicable: false }), row("4", 1, { leveled: "FAIL", riskFreq: "POSSIBLE", riskConseq: "MODERATE" })];
    const html = renderToStaticMarkup(<RoundDashboard model="LEVELED_PASS_FAIL" rows={rows} />);
    expect(html).not.toContain("CHƯA CHẤM ĐIỂM");
    expect(html).toContain("Rất cao: 1");
    expect(html).toContain("Cao: 1");
  });
  it("bộ khác (bậc 1–5) không dùng khối TCCS", () => {
    const html = renderToStaticMarkup(<RoundDashboard model="LADDER_1_5" rows={[row("1", 1)]} />);
    expect(html).not.toContain("tccs-overview");
  });
});
