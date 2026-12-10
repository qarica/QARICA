import { describe, expect, it } from "vitest";
import { minutesBetween, parseDate, parseDateTime } from "./technique-sources";
import { parseReviewLines, parseFlaggedLines } from "./bhyt-review-engine";

describe("parseDateTime / minutesBetween", () => {
  it("nhận yyyymmddHHMM của XML", () => {
    expect(parseDateTime("202612101530")).toBe("2026-12-10T15:30");
    expect(parseDate("202612101530")).toBe("2026-12-10");
    expect(parseDate("20261210")).toBe("2026-12-10");
  });
  it("nhận ngày giờ dạng HIS/Excel", () => {
    expect(parseDateTime("10/12/2026 08:05")).toBe("2026-12-10T08:05");
    expect(parseDateTime("2026-12-10 08:05:33")).toBe("2026-12-10T08:05");
    expect(parseDateTime("2026-12-10T00:00")).toBe("2026-12-10T00:00");
    expect(parseDateTime(new Date(Date.UTC(2026, 11, 10)))).toBe("2026-12-10");
    expect(parseDateTime(new Date(Date.UTC(2026, 11, 10, 7, 45)))).toBe("2026-12-10T07:45");
  });
  it("chỉ ngày thì không có giờ; ngày sai trả null", () => {
    expect(parseDateTime("10/12/2026")).toBe("2026-12-10");
    expect(parseDateTime("202613101530")).toBeNull();
    expect(parseDateTime("")).toBeNull();
    expect(parseDateTime("hello")).toBeNull();
  });
  it("giờ không hợp lệ giữ lại phần ngày", () => {
    expect(parseDateTime("202612102560")).toBe("2026-12-10");
  });
  it("tính phút chỉ khi cả hai mốc có giờ", () => {
    expect(minutesBetween("2026-12-10T08:00", "2026-12-10T12:30")).toBe(270);
    expect(minutesBetween("2026-12-10T22:00", "2026-12-11T02:00")).toBe(240);
    expect(minutesBetween("2026-12-10", "2026-12-10T12:30")).toBeNull();
    expect(minutesBetween(null, "2026-12-10T12:30")).toBeNull();
  });
});

describe("parseReviewLines giữ giờ phút", () => {
  const header = ["Mã LK", "Mã BN", "Mã dịch vụ", "Tên dịch vụ", "Ngày y lệnh", "Ngày kết quả", "Ngày vào", "Ngày ra", "Số lượng"];
  it("dòng có yyyymmddHHMM: order_date là ngày, *_at có giờ", () => {
    const r = parseReviewLines([header, ["LK1", "BN1", "01.0001", "Khám", "202612100830", "202612101015", "202612100800", "202612111000", 1]]);
    expect(r.lines).toHaveLength(1);
    const l = r.lines[0];
    expect(l.order_date).toBe("2026-12-10");
    expect(l.order_at).toBe("2026-12-10T08:30");
    expect(l.result_at).toBe("2026-12-10T10:15");
    expect(l.admit_at).toBe("2026-12-10T08:00");
    expect(l.discharge_at).toBe("2026-12-11T10:00");
  });
  it("luồng file BHXH cũng đọc được yyyymmddHHMM làm ngày y lệnh", () => {
    const r = parseFlaggedLines([["Mã LK", "Mã dịch vụ", "Ngày y lệnh"], ["LK1", "X1", "202612100830"]]);
    expect(r.lines[0]?.order_date).toBe("2026-12-10");
  });
});
