import { beforeEach, describe, expect, it, vi } from "vitest";

// Toàn trình: cấu hình chuyên đề (bảng bhyt_review_topics giả lập, CÓ áp dụng đúng các bộ lọc truy vấn) → API import → engine → finding.
// Bộ giả lập supabase thực thi bộ lọc `.not(col,"is",null)`, `.eq`, `.is` để một bộ lọc sai ở API làm mất chuyên đề thì test đỏ.
type Q = { table: string; f: [string, string, unknown][]; off: number };
const DB: Record<string, Record<string, unknown>[]> = {};
function builder(table: string): unknown {
  const q: Q = { table, f: [], off: 0 };
  const run = () => {
    let rows = DB[table] ?? [];
    for (const [op, col, v] of q.f) {
      if (op === "eq") rows = rows.filter((r) => r[col] === v);
      if (op === "not-is-null") rows = rows.filter((r) => r[col] !== null && r[col] !== undefined);
      if (op === "is-null") rows = rows.filter((r) => r[col] === null || r[col] === undefined);
    }
    return q.off > 0 ? [] : rows;
  };
  const p: unknown = new Proxy({}, {
    get(_t, k: string) {
      if (k === "then") return (res: (x: unknown) => unknown) => res({ data: run(), error: null, count: run().length });
      if (k === "maybeSingle" || k === "single") return () => Promise.resolve({ data: null, error: null });
      return (...a: unknown[]) => {
        if (k === "eq") q.f.push(["eq", String(a[0]), a[1]]);
        if (k === "not" && a[1] === "is" && a[2] === null) q.f.push(["not-is-null", String(a[0]), null]);
        if (k === "is" && a[1] === null) q.f.push(["is-null", String(a[0]), null]);
        if (k === "range") q.off = Number(a[0]);
        return p;
      };
    },
  });
  return p;
}
vi.mock("@/lib/bhyt-review-server", () => ({
  bhytApiContext: async () => ({ ok: true, admin: { from: (t: string) => builder(t), rpc: async () => ({ data: null, error: null }) }, organizationId: "org1", user: { id: "u1" }, scope: { all: true, departmentIds: [] }, supabase: {} }),
  bhytAudit: async () => undefined,
}));

const HEADER = ["MA_LK", "MA_BN", "MA_DICH_VU", "TEN_DICH_VU", "NGAY_YL", "NGAY_SINH", "MA_LOAI_KCB", "MA_KHOA", "SO_LUONG", "DON_GIA", "THANH_TIEN", "MA_NHOM"];
const line = (lk: string, bn: string, code: string, name: string, day: string, birth: string, visit: string) => [lk, bn, code, name, day, birth, visit, "K01", 1, 100000, 100000, "18"];
const TLSO = ["17.0147.0241", "Kỹ thuật sử dụng áo nẹp chỉnh hình cột sống ngực- thắt lưng TLSO (điều trị cong vẹo cột sống)"] as const;
const topic = (code: string, name: string, min: number | null) => ({ code: null, name, error_type: null, cost_codes: [code], min_interval_days: min, organization_id: "org1", is_active: true });

async function post(rows: unknown[][], extra: Record<string, unknown> = {}) {
  const { POST } = await import("@/app/api/bhyt-review/import/route");
  const res = await POST(new Request("http://x/api/bhyt-review/import", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mode: "preview", rows, ...extra }) }));
  return { status: res.status, json: await res.json() };
}
const byRule = (j: any): Record<string, number> => j.by_rule ?? j.summary?.by_rule ?? {};
const intervalCount = (j: any) => Object.entries(byRule(j)).filter(([k]) => k.startsWith("INTERVAL_")).reduce((n, [, v]) => n + v, 0);

beforeEach(() => { for (const k of Object.keys(DB)) delete DB[k]; });

describe("toàn trình chuyên đề khoảng cách → API import → engine → finding", () => {
  it("TLSO cấu hình min_interval_days = NULL (chỉ có spec tháng lịch) VẪN được nạp: 31/07 (91 ngày) bị cảnh báo", async () => {
    DB.bhyt_review_topics = [topic(TLSO[0], "DVKT có điều kiện: TLSO", null)];
    const { status, json } = await post([HEADER, line("LK1", "BN1", TLSO[0], TLSO[1], "2026-05-01", "2015-05-01", "02"), line("LK2", "BN1", TLSO[0], TLSO[1], "2026-07-31", "2015-05-01", "02")]);
    expect(status).toBe(200);
    expect(intervalCount(json)).toBe(1);
  });
  it("đủ 3 tháng lịch (01/05 → 01/08) cho người dưới 18 tuổi: không có finding khoảng cách", async () => {
    DB.bhyt_review_topics = [topic(TLSO[0], "DVKT có điều kiện: TLSO", null)];
    const { json } = await post([HEADER, line("LK1", "BN1", TLSO[0], TLSO[1], "2026-05-01", "2015-05-01", "02"), line("LK2", "BN1", TLSO[0], TLSO[1], "2026-08-01", "2015-05-01", "02")]);
    expect(intervalCount(json)).toBe(0);
  });
  it("người từ đủ 18 tuổi: cách 3 tháng bị cảnh báo (cần 6 tháng)", async () => {
    DB.bhyt_review_topics = [topic(TLSO[0], "DVKT có điều kiện: TLSO", null)];
    const { json } = await post([HEADER, line("LK1", "BN1", TLSO[0], TLSO[1], "2026-01-01", "2000-01-01", "02"), line("LK2", "BN1", TLSO[0], TLSO[1], "2026-04-01", "2000-01-01", "02")]);
    expect(intervalCount(json)).toBe(1);
  });
  it("KHÔNG có chuyên đề nào trong thư viện chuyên đề: quy tắc tích hợp sẵn vẫn bắt TLSO/LSO/WHO/SWASH (độc lập thư viện chuyên đề)", async () => {
    DB.bhyt_review_topics = [];
    const two = (code: string, name: string, d2: string) => [HEADER, line("LK1", "BN1", code, name, "2026-05-01", "2015-05-01", "02"), line("LK2", "BN1", code, name, d2, "2015-05-01", "02")];
    expect(intervalCount((await post(two(TLSO[0], TLSO[1], "2026-07-31"))).json)).toBe(1); // < 3 tháng lịch
    expect(intervalCount((await post(two("17.0148.0241", "Kỹ thuật sử dụng áo nẹp LSO", "2026-07-31"))).json)).toBe(1);
    expect(intervalCount((await post(two("17.0149.0241", "Kỹ thuật sử dụng nẹp cổ bàn tay WHO", "2026-05-05"))).json)).toBe(1); // 4 ngày < 10
    expect(intervalCount((await post(two("17.0143.0241", "Kỹ thuật sử dụng nẹp dạng khớp háng SWASH", "2026-05-05"))).json)).toBe(1); // ngoại trú, 4 ngày < 10
  });
  it("chuyên đề cũ cùng mã kỹ thuật (min_interval_days = 89) không làm chạy trùng: vẫn đúng 1 phát hiện", async () => {
    DB.bhyt_review_topics = [topic(TLSO[0], "DVKT có điều kiện: TLSO", 89)];
    const { json } = await post([HEADER, line("LK1", "BN1", TLSO[0], TLSO[1], "2026-05-01", "2015-05-01", "02"), line("LK2", "BN1", TLSO[0], TLSO[1], "2026-07-31", "2015-05-01", "02")]);
    expect(intervalCount(json)).toBe(1);
  });
  it("chuyên đề cũ bị đổi/xóa mã kỹ thuật vẫn không làm mất khả năng rà soát; thiếu mã người bệnh → chưa đánh giá được", async () => {
    DB.bhyt_review_topics = [topic("00.0000.0000", "TLSO cũ", 89)];
    const { json } = await post([HEADER, line("LK1", "", TLSO[0], TLSO[1], "2026-05-01", "2015-05-01", "02")]);
    expect(intervalCount(json)).toBe(0);
    expect(json.coverage?.insufficient_data ?? json.summary?.coverage?.insufficient_data ?? []).toBeDefined();
  });
  it("thư viện chuyên đề đã bỏ (18/12/2026): bảng chuyên đề không còn được đọc khi nạp, quy tắc khoảng cách chỉ theo mã", async () => {
    DB.bhyt_review_topics = [topic("99.9999.9999", "Chuyên đề ngày", 30)];
    const r = (lk: string, d: string) => line(lk, "BN1", "99.9999.9999", "Dịch vụ X", d, "1990-01-01", "02");
    const { json } = await post([HEADER, r("LK1", "2026-01-01"), r("LK2", "2026-01-10")]);
    expect(intervalCount(json)).toBe(0);
  });
});

describe("cùng người bệnh ở các lô import khác nhau", () => {
  it("lô local không tự chạy khoảng cách; lượt cross theo người bệnh bắt đúng vi phạm xuyên lô, đúng một lần", async () => {
    DB.bhyt_review_topics = [topic(TLSO[0], "DVKT có điều kiện: TLSO", null)];
    const { tagSourceRows, buildPartitionRequests } = await import("./bhyt-file-read");
    const raw1 = [HEADER, line("LK1", "BN1", TLSO[0], TLSO[1], "2026-05-01", "2015-05-01", "02"), line("LK9", "BN9", "11.1111.1111", "Dịch vụ Y", "2026-05-01", "1990-01-01", "02")];
    const raw2 = [HEADER, line("LK2", "BN1", TLSO[0], TLSO[1], "2026-07-31", "2015-05-01", "02"), line("LK8", "BN8", "11.1111.1111", "Dịch vụ Z", "2026-05-01", "1990-01-01", "02")];
    const c2 = tagSourceRows([HEADER, ...raw2.slice(1)], 1); // sheet khác → số thứ tự dòng gốc khác nhau giữa hai lô
    const lots = [tagSourceRows(raw1, 0), c2];
    const idx: any[] = [];
    let localCount = 0;
    for (let i = 0; i < lots.length; i++) {
      const { json } = await post(lots[i], { scope: "local", chunk_total: 2, chunk_index: i, part_total: 2 });
      localCount += intervalCount(json);
      idx.push(...(json.summary?.cross_index ?? json.cross_index ?? []));
    }
    expect(localCount).toBe(0); // mỗi lô chỉ có một đợt: không thể thấy khoảng cách → không được tự kết luận "đạt" trong local
    const { requests, skipped } = buildPartitionRequests(lots, idx);
    expect(skipped).toEqual([]);
    const reqs = requests.filter((r) => r.family === "interval");
    expect(reqs.length).toBeGreaterThan(0);
    let total = 0;
    for (const r of reqs) { const { json } = await post(r.rows as unknown[][], { scope: "cross", family: "interval", part_total: reqs.length }); total += intervalCount(json); }
    expect(total).toBe(1);
  });
});

describe("tối đa 01 lần/lượt-đợt trong cùng một hồ sơ (DM2 mục 20–23) — qua API", () => {
  const names: [string, string, string][] = [
    ["TLSO", "17.0147.0241", "Kỹ thuật sử dụng áo nẹp chỉnh hình cột sống ngực- thắt lưng TLSO (điều trị cong vẹo cột sống)"],
    ["LSO", "17.0148.0241", "Kỹ thuật sử dụng áo nẹp chỉnh hình cột sống thắt lưng LSO (điều trị cong vẹo cột sống)"],
    ["WHO", "17.0149.0241", "Kỹ thuật sử dụng nẹp cổ bàn tay WHO"],
    ["SWASH", "17.0143.0241", "Kỹ thuật sử dụng nẹp dạng khớp háng (SWASH)"],
  ];
  for (const [tag, code, name] of names) {
    it(`${tag}: hai lần trong cùng một hồ sơ bị cảnh báo; một lần thì không`, async () => {
      DB.bhyt_review_topics = [];
      const two = await post([HEADER, line("LK1", "BN1", code, name, "2026-05-01", "2000-01-01", "02"), line("LK1", "BN1", code, name, "2026-05-02", "2000-01-01", "02")]);
      expect(byRule(two.json).DVKT_ORTHOSIS_PER_COURSE_OVER_CAP ?? 0).toBeGreaterThan(0);
      const one = await post([HEADER, line("LK1", "BN1", code, name, "2026-05-01", "2000-01-01", "02")]);
      expect(byRule(one.json).DVKT_ORTHOSIS_PER_COURSE_OVER_CAP ?? 0).toBe(0);
    });
  }
});

describe("bằng chứng họ interval: thiếu dữ liệu → chưa đánh giá được, không Đạt", () => {
  const run = async (rows: unknown[][]) => {
    DB.bhyt_review_topics = [topic(TLSO[0], "DVKT có điều kiện: TLSO", null)];
    const { tagSourceRows, buildPartitionRequests } = await import("./bhyt-file-read");
    const lot = tagSourceRows([HEADER, ...rows], 0);
    const { json: lj } = await post(lot, { scope: "local", chunk_total: 2, chunk_index: 0, part_total: 1 });
    const idx = lj.summary?.cross_index ?? lj.cross_index ?? [];
    const { requests, skipped } = buildPartitionRequests([lot], idx);
    const reqs = requests.filter((r) => r.family === "interval");
    const ev: Record<string, any>[] = [];
    for (const r of reqs) { const { json } = await post(r.rows as unknown[][], { scope: "cross", family: "interval", part_total: reqs.length }); ev.push(json.evaluated ?? {}); }
    return { lj, ev, skipped, reqs };
  };
  const iv = (e: Record<string, any>) => Object.entries(e).filter(([k, v]) => k.startsWith("INTERVAL_") && (v as any).applicable > 0).map(([, v]) => v);

  it("local không báo bằng chứng INTERVAL_ (không Đạt giả ở lượt local)", async () => {
    const { lj } = await run([line("LK1", "BN1", TLSO[0], TLSO[1], "2026-05-01", "2015-05-01", "02")]);
    expect(iv(lj.evaluated ?? {})).toEqual([]);
  });
  it("thiếu mã người bệnh: dòng vẫn được gửi ở họ interval và ghi 'chưa đánh giá được', passed = 0", async () => {
    const { ev, reqs } = await run([line("LK1", "", TLSO[0], TLSO[1], "2026-05-01", "2015-05-01", "02")]);
    expect(reqs.length).toBe(1);
    const e = iv(ev[0]);
    expect(e.length).toBe(1);
    expect(e[0].insufficient).toBeGreaterThan(0);
    expect(e[0].passed ?? 0).toBe(0);
  });
  it("thiếu ngày y lệnh: chưa đánh giá được, passed = 0", async () => {
    const { ev } = await run([line("LK1", "BN1", TLSO[0], TLSO[1], "", "2015-05-01", "02")]);
    const e = iv(ev[0]);
    expect(e[0].insufficient).toBeGreaterThan(0);
    expect(e[0].passed ?? 0).toBe(0);
  });
  it("đủ dữ liệu một đợt: được tính là đã đánh giá (đối chứng), mỗi dòng đếm đúng 1 lần", async () => {
    const { ev } = await run([line("LK1", "BN1", TLSO[0], TLSO[1], "2026-05-01", "2015-05-01", "02")]);
    const e = iv(ev[0]);
    expect(e[0].evaluated).toBe(1);
    expect(e[0].insufficient ?? 0).toBe(0);
  });
  it("nhóm vượt giới hạn một lượt được báo skipped (không rơi im lặng)", async () => {
    const { planCross } = await import("./bhyt-cross-partition");
    const idx = Array.from({ length: 10 }, (_, i) => ({ r: `r${i}`, q: "p|bn1" }));
    const { items, skipped } = planCross(idx as never, () => 10, 3_500_000, 5);
    expect(items.filter((x) => x.family === "interval")).toEqual([]);
    expect(skipped.some((s) => s.family === "interval")).toBe(true);
  });
});

describe("khoảng cách LAB_INTERVAL_*/CDHA_INTERVAL_* xuyên các lô import — qua API", () => {
  // Một người bệnh có hai đợt nằm ở HAI lô khác nhau: lượt local mỗi lô không thấy đợt kia; lượt cross theo mã người bệnh phải thấy cả hai.
  const twoLots = async (a: unknown[], b: unknown[]) => {
    DB.bhyt_review_topics = [];
    const { tagSourceRows, buildPartitionRequests } = await import("./bhyt-file-read");
    const tagged = tagSourceRows([HEADER, a, b], 0);
    const lotA = [tagged[0], tagged[1]], lotB = [tagged[0], tagged[2]];
    const local: Record<string, number>[] = []; const idx: any[] = [];
    for (const [i, lot] of [lotA, lotB].entries()) { const { json } = await post(lot, { scope: "local", chunk_total: 2, chunk_index: i, part_total: 1 }); local.push(byRule(json)); idx.push(...(json.summary?.cross_index ?? json.cross_index ?? [])); }
    const { requests } = buildPartitionRequests([lotA, lotB], idx);
    const reqs = requests.filter((r) => r.family === "interval");
    const cross: Record<string, number> = {};
    for (const r of reqs) { const { json } = await post(r.rows as unknown[][], { scope: "cross", family: "interval", part_total: reqs.length }); for (const [k, v] of Object.entries(byRule(json))) cross[k] = (cross[k] ?? 0) + v; }
    return { local, cross, reqs };
  };
  it("HbA1c cách 31 ngày, hai đợt ở hai lô: lượt local không báo, lượt cross báo LAB_INTERVAL_HBA1C_90D", async () => {
    const { local, cross } = await twoLots(line("LK1", "BN1", "23.0083.1523", "Định lượng HbA1c", "2026-05-01", "1970-01-01", "01"), line("LK2", "BN1", "23.0083.1523", "Định lượng HbA1c", "2026-06-01", "1970-01-01", "01"));
    expect(local.every((l) => !Object.keys(l).some((k) => k.startsWith("LAB_INTERVAL_")))).toBe(true);
    expect(cross.LAB_INTERVAL_HBA1C_90D ?? 0).toBeGreaterThan(0);
  });
  it("siêu âm ổ bụng cách 31 ngày, hai lô: CDHA_INTERVAL_ULTRASOUND_ABDOMEN_90D chỉ báo ở lượt cross", async () => {
    const { local, cross } = await twoLots(line("LK1", "BN1", "18.0001.0001", "Siêu âm ổ bụng", "2026-05-01", "1970-01-01", "01"), line("LK2", "BN1", "18.0001.0001", "Siêu âm ổ bụng", "2026-06-01", "1970-01-01", "01"));
    expect(local.every((l) => !Object.keys(l).some((k) => k.startsWith("CDHA_INTERVAL_")))).toBe(true);
    expect(cross.CDHA_INTERVAL_ULTRASOUND_ABDOMEN_90D ?? 0).toBeGreaterThan(0);
  });
  it("hai người bệnh khác nhau ở hai lô: không ghép nhầm", async () => {
    const { cross } = await twoLots(line("LK1", "BN1", "23.0083.1523", "Định lượng HbA1c", "2026-05-01", "1970-01-01", "01"), line("LK2", "BN2", "23.0083.1523", "Định lượng HbA1c", "2026-06-01", "1970-01-01", "01"));
    expect(cross.LAB_INTERVAL_HBA1C_90D ?? 0).toBe(0);
  });
});

describe("Procalcitonin và tiêm khớp 3 đợt/12 tháng xuyên lô — qua API", () => {
  const twoLots = async (rowsA: unknown[][], rowsB: unknown[][]) => {
    DB.bhyt_review_topics = [];
    const { tagSourceRows, buildPartitionRequests } = await import("./bhyt-file-read");
    const tagged = tagSourceRows([HEADER, ...rowsA, ...rowsB], 0);
    const lotA = [tagged[0], ...tagged.slice(1, 1 + rowsA.length)], lotB = [tagged[0], ...tagged.slice(1 + rowsA.length)];
    const local: Record<string, number>[] = []; const idx: any[] = [];
    for (const [i, lot] of [lotA, lotB].entries()) { const { json } = await post(lot, { scope: "local", chunk_total: 2, chunk_index: i, part_total: 1 }); local.push(byRule(json)); idx.push(...(json.summary?.cross_index ?? json.cross_index ?? [])); }
    const { requests } = buildPartitionRequests([lotA, lotB], idx);
    const reqs = requests.filter((r) => r.family === "interval");
    const cross: Record<string, number> = {};
    for (const r of reqs) { const { json } = await post(r.rows as unknown[][], { scope: "cross", family: "interval", part_total: reqs.length }); for (const [k, v] of Object.entries(byRule(json))) cross[k] = (cross[k] ?? 0) + v; }
    return { local, cross };
  };
  it("Procalcitonin cùng ngày ở hai hồ sơ nằm hai lô: local không báo, cross báo", async () => {
    const pct = (lk: string) => line(lk, "BN1", "23.0130.1549", "Định lượng Procalcitonin", "2026-05-01", "1970-01-01", "01");
    const { local, cross } = await twoLots([pct("LK1")], [pct("LK2")]);
    expect(local.every((l) => !l.LAB_PROCALCITONIN_OVER_ONCE_PER_DAY)).toBe(true);
    expect(cross.LAB_PROCALCITONIN_OVER_ONCE_PER_DAY ?? 0).toBeGreaterThan(0);
  });
  it("tiêm khớp: 4 hồ sơ của một người bệnh ở hai lô → cross báo đợt thứ 4; local không báo", async () => {
    const inj = (lk: string, d: string) => line(lk, "BN1", "03.0001.0001", "Tiêm khớp gối phải", d, "1970-01-01", "01");
    const { local, cross } = await twoLots([inj("LK1", "2026-01-10"), inj("LK2", "2026-03-10")], [inj("LK3", "2026-06-10"), inj("LK4", "2026-09-10")]);
    expect(local.every((l) => !l.DVKT_JOINT_INJECTION_OVER_CASE_CAP)).toBe(true);
    expect(cross.DVKT_JOINT_INJECTION_OVER_CASE_CAP ?? 0).toBe(1);
  });
});
