import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { buildRuleCatalog } from "./bhyt-rule-catalog";

// Bảo vệ: MỌI quy tắc trong catalog phải được tham chiếu trong ít nhất một file test, hoặc bằng mã đầy đủ hoặc bằng id của bảng dữ liệu sinh quy tắc
// (LAB_PAIR_<id>, LAB_INTERVAL_<id>, DRUG_INDIC_<id>, DRUG_CONTRA_<id>, DVKT_PAIR_<id>). Thêm quy tắc mới mà không có test → test này đỏ.
const DATA_DRIVEN = ["LAB_PAIR_", "LAB_INTERVAL_", "DRUG_INDIC_", "DRUG_CONTRA_", "DVKT_PAIR_"];
export function testCorpus(): string {
  return readdirSync("src/lib").filter((f) => f.endsWith(".test.ts") && f !== "bhyt-rule-test-coverage.test.ts").map((f) => readFileSync(`src/lib/${f}`, "utf8")).join("\n");
}
export function testRefs(code: string, corpus: string): boolean {
  if (corpus.includes(code)) return true;
  const p = DATA_DRIVEN.find((x) => code.startsWith(x));
  return !!p && corpus.includes(`"${code.slice(p.length)}"`);
}
describe("mọi quy tắc trong catalog đều có test tham chiếu", () => {
  it("không còn quy tắc nào chưa có test", () => {
    const corpus = testCorpus();
    const missing = buildRuleCatalog().map((r) => r.code).filter((c) => !testRefs(c, corpus));
    expect(missing).toEqual([]);
  });
});
