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
  it("khung chung: mọi bộ dùng cùng khối kết quả + thẻ chỉ số, nhưng chỉ TCCS có bảng xếp mức 5.4.2", () => {
    const scoreRows = [row("1", 1, { score: 4, maxScore: 5 }), row("2", 1)].map((r) => ({ ...r, level: null }));
    const score = renderToStaticMarkup(<RoundDashboard model="SCORE" rows={scoreRows} />);
    const ladder = renderToStaticMarkup(<RoundDashboard model="LADDER_1_5" rows={[row("1", 1, { leveled: "PASS" })]} />);
    const ksnk = renderToStaticMarkup(<RoundDashboard model="LEVELED_PASS_FAIL" rows={[row("1", 0, { leveled: "PASS" }), row("2", 0, { leveled: "FAIL" })].map((r) => ({ ...r, level: null }))} />);
    for (const h of [score, ladder, ksnk]) { expect(h).toContain("ov-shell"); expect(h).toContain("ov-stat"); expect(h).not.toContain("Mục 5.4.2"); }
    expect(score).toContain("Điểm trung bình");
    expect(ladder).toContain("Mức trung bình");
    expect(ksnk).toContain("Tỷ lệ đạt 50%");
  });
  it("chưa chấm: bộ chấm điểm và bộ Đạt/Không đạt hiện 'CHƯA CHẤM ĐIỂM', không hiện số 0 như một kết quả", () => {
    expect(renderToStaticMarkup(<RoundDashboard model="SCORE" rows={[{ ...row("1", 1), level: null }]} />)).toContain("CHƯA CHẤM ĐIỂM");
    expect(renderToStaticMarkup(<RoundDashboard model="LEVELED_PASS_FAIL" rows={[{ ...row("1", 1), level: null }]} />)).toContain("CHƯA CHẤM ĐIỂM");
  });
  it("hiện tên đợt và ngày đánh giá (dd/mm/yyyy) ở mọi bộ; thiếu thì dùng tiêu đề chung và không hiện ngày", () => {
    for (const model of ["LEVELED_PASS_FAIL", "SCORE", "LADDER_1_5"] as const) {
      const rows = [{ ...row("1", 1), level: model === "LEVELED_PASS_FAIL" ? 1 : null }];
      const withInfo = renderToStaticMarkup(<RoundDashboard model={model} rows={rows} roundTitle="Đợt đánh giá 2026" roundDate="2026-12-24" />);
      expect(withInfo).toContain("Đợt đánh giá 2026"); expect(withInfo).toContain("Ngày đánh giá: 24/12/2026");
      const without = renderToStaticMarkup(<RoundDashboard model={model} rows={rows} roundTitle={null} roundDate={null} />);
      expect(without).toContain("Tổng quan chấm điểm chất lượng"); expect(without).not.toContain("Ngày đánh giá");
    }
  });
  it("TCCS: có phân loại theo Mức và thẻ tiêu chuẩn với tiến độ M1/M2/M3", () => {
    const h = renderToStaticMarkup(<RoundDashboard model="LEVELED_PASS_FAIL" rows={[{ ...row("1", 1, { leveled: "PASS" }), standardCode: "1.1.1", standardName: "Tiêu chuẩn thử", part: "A" }, { ...row("2", 2), standardCode: "1.1.1", standardName: "Tiêu chuẩn thử", part: "A" }]} />);
    expect(h).toContain("Phân loại theo Mức"); expect(h).toContain("TC 1.1.1"); expect(h).toContain("Tiêu chuẩn thử"); expect(h).toContain("M1:"); expect(h).toContain("Đang chấm");
  });
  it("TCCS: bảng điều kiện dạng thẻ và tiến độ theo chương", () => {
    const h = renderToStaticMarkup(<RoundDashboard model="LEVELED_PASS_FAIL" rows={[{ ...row("1", 1, { leveled: "PASS" }), chapter: "Chương 1. Hướng đến người bệnh", standardCode: "1.1.1", part: "A" }]} />);
    expect(h).toContain("Tiến độ &amp; Tỷ lệ Đạt theo chương"); expect(h).toContain("Chương 1. Hướng đến người bệnh"); expect(h).toContain("ov-mini"); expect(h).toContain("Xem dạng bảng chi tiết");
  });
  it("TCCS: có phần Quy tắc & Hướng dẫn 5.1–5.4 với ngưỡng lấy từ hằng số xếp mức", () => {
    const h = renderToStaticMarkup(<RoundDashboard model="LEVELED_PASS_FAIL" rows={[{ ...row("1", 1), standardCode: "1.1.1", part: "A" }]} />);
    expect(h).toContain("Mô hình Donabedian"); expect(h).toContain("5.2. Nguyên tắc chấm điểm tiêu chí"); expect(h).toContain("Mức Chất lượng Xuất sắc"); expect(h).toContain("Nghiêm trọng");
  });
  it("TCCS: danh sách tiêu chuẩn có tab chương, ô tìm và lọc trạng thái", () => {
    const h = renderToStaticMarkup(<RoundDashboard model="LEVELED_PASS_FAIL" rows={[{ ...row("1", 1, { leveled: "PASS" }), chapter: "Chương 1", standardCode: "1.1.1", part: "A" }, { ...row("2", 1), chapter: "Chương 2", standardCode: "2.1.1", part: "A" }]} />);
    expect(h).toContain("Tìm theo mã"); expect(h).toContain("Tất cả"); expect(h).toContain("Chương 2"); expect(h).toContain("2/2 tiêu chuẩn hiển thị"); expect(h).toContain("Có K.Đạt");
  });
});
