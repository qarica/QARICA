import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

// Kiểm tra tĩnh phạm vi tổ chức: mọi truy vấn vào bảng bhyt_* / technique_* trong API rà soát BHYT phải bị giới hạn theo organization_id
// (hoặc là ghi mới có organization_id). Không thay thế được kiểm thử RLS trên DB thật, nhưng chặn hồi quy "quên lọc tổ chức".
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : p.endsWith(".ts") ? [p] : []; });
// Bảng DANH MỤC QUỐC GIA dùng chung (không thuộc tổ chức nào): chỉ đọc, không chứa dữ liệu bệnh viện.
const NATIONAL_SHARED = new Set(["technique_shared_codes"]);
const TABLES = /\.from\("((?:bhyt_|technique_)[a-z_]+)"\)/g;
describe("API BHYT: mọi truy vấn bảng nghiệp vụ đều theo organization_id", () => {
  for (const f of walk("src/app/api/bhyt-review")) {
    it(f, () => {
      const src = readFileSync(f, "utf8");
      const bad: string[] = [];
      for (const m of src.matchAll(TABLES)) {
        // lấy phần chuỗi gọi từ .from(...) tới dấu chấm phẩy kết thúc câu lệnh (tối đa 900 ký tự)
        const tail = src.slice(m.index!, m.index! + 900); const stmt = tail.slice(0, tail.indexOf(";") >= 0 ? tail.indexOf(";") : 900);
        const before = src.slice(Math.max(0, m.index! - 40), m.index!); const viaFilters = /apply(Finding)?Filters\((ctx\.admin)?$/.test(before);
        const probe = /\.select\("[a-z_,]+"\)\.limit\(1\)/.test(stmt); // dò sự tồn tại của cột, không đọc dữ liệu
        if (NATIONAL_SHARED.has(m[1]) || probe || viaFilters) continue;
        if (!/organization_id|organizationId|applyFindingFilters\(|\.insert\(|\.upsert\(/.test(stmt) && !/\.eq\("id"/.test(stmt)) bad.push(`${m[1]} @${src.slice(0, m.index!).split("\n").length}`);
      }
      expect(bad).toEqual([]);
    });
  }
});

describe("không hardcode thông tin riêng một cơ sở", () => {
  const all = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? all(p) : /\.(ts|tsx)$/.test(p) && !/\.test\./.test(p) ? [p] : []; });
  it("mã cơ sở 79463 và tên bệnh viện không xuất hiện trong mã nguồn chạy (chỉ được phép trong test dữ liệu giả lập)", () => {
    const hits = all("src").filter((f) => /79463|Hồng Đức|Hong Duc/i.test(readFileSync(f, "utf8")));
    expect(hits).toEqual([]);
  });
});
