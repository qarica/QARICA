// Phát hiện bất thường thống kê trên chuỗi kết quả chỉ số (biểu đồ kiểm soát đơn giản, không dùng mô hình học máy):
//  - "OUTLIER": kỳ mới nhất lệch quá 3 độ lệch chuẩn so với đường trung bình của các kỳ trước đó.
//  - "RUN": 7 kỳ liên tiếp cùng nằm một phía đường trung bình theo chiều xấu hơn (quy tắc Western Electric).
// Chỉ dùng kỳ đã VERIFIED/LOCKED, cần tối thiểu 8 kỳ để đường trung bình đủ tin cậy. Chiều xấu lấy từ desired_direction;
// chỉ số không có chiều rõ (khoảng mục tiêu/trung tính) chỉ xét OUTLIER theo cả hai phía.

import type { DesiredDirection, TrendMeasurementLike } from "./indicator-trend-warning";

export const MIN_POINTS = 8;
export const RUN_LENGTH = 7;
export const SIGMA_LIMIT = 3;

export type AnomalySignal = { kind: "OUTLIER" | "RUN"; message: string };
export type AnomalyResult = { signals: AnomalySignal[]; mean: number | null; sd: number | null; latest: number | null; reason?: "insufficient_data" | "flat_series" };

const OK_STATUS = new Set(["VERIFIED", "LOCKED"]);

export function detectControlChartSignals(rows: TrendMeasurementLike[], direction: DesiredDirection): AnomalyResult {
  const series = rows
    .filter((r) => OK_STATUS.has(String(r.workflow_status || "").toUpperCase()))
    .map((r) => ({ at: String(r.period_end || ""), v: r.calculated_value === null || r.calculated_value === undefined || r.calculated_value === "" ? NaN : Number(r.calculated_value) }))
    .filter((r) => r.at && Number.isFinite(r.v))
    .sort((a, b) => a.at.localeCompare(b.at));
  if (series.length < MIN_POINTS) return { signals: [], mean: null, sd: null, latest: null, reason: "insufficient_data" };

  const latest = series[series.length - 1].v;
  const base = series.slice(0, -1).map((p) => p.v);
  const mean = base.reduce((s, x) => s + x, 0) / base.length;
  const sd = Math.sqrt(base.reduce((s, x) => s + (x - mean) ** 2, 0) / (base.length - 1));
  if (!(sd > 0)) return { signals: [], mean, sd, latest, reason: "flat_series" };

  const dir = String(direction || "").toUpperCase();
  const worseSign = dir === "HIGHER_IS_BETTER" ? -1 : dir === "LOWER_IS_BETTER" ? 1 : 0; // dấu của (giá trị - trung bình) khi xấu hơn
  const signals: AnomalySignal[] = [];

  const z = (latest - mean) / sd;
  if (Math.abs(z) > SIGMA_LIMIT && (worseSign === 0 || Math.sign(z) === worseSign)) {
    signals.push({ kind: "OUTLIER", message: `Kỳ mới nhất (${round(latest)}) lệch ${round(Math.abs(z))} độ lệch chuẩn so với trung bình ${round(mean)}` });
  }
  if (worseSign !== 0) {
    const tail = series.slice(-RUN_LENGTH).map((p) => p.v);
    if (tail.length === RUN_LENGTH && tail.every((v) => Math.sign(v - mean) === worseSign)) {
      signals.push({ kind: "RUN", message: `${RUN_LENGTH} kỳ liên tiếp nằm phía xấu của đường trung bình ${round(mean)}` });
    }
  }
  return { signals, mean, sd, latest };
}

const round = (n: number) => Math.round(n * 100) / 100;
