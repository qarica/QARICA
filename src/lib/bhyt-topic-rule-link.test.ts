import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import { buildRuleCatalog } from "./bhyt-rule-catalog";
import { CURATED_LINKS, CURATED_LINKS_BY_KEY, CURATED_LINKS_CONFIRMED, REJECTED_CANDIDATES, linkTopics, reverseIndex, summarize, topicContentKey, topicErrorType, type LinkTopic } from "./bhyt-topic-rule-link";

const rules = buildRuleCatalog().map((r) => ({ code: r.code, label: r.label, topic: r.topic, config: r.config }));
const t = (o: Partial<LinkTopic> & { topic_key: string; name: string }): LinkTopic => ({ code: null, group_name: null, legal_basis: "x", ...o });

describe("liên kết chuyên đề ↔ quy tắc", () => {
  it("mọi liên kết CURATED trỏ tới mã quy tắc có thật trong catalog", () => {
    const codes = new Set(rules.map((r) => r.code));
    for (const [topic, c] of Object.entries(CURATED_LINKS)) for (const r of c.rules) expect(codes.has(r.code), `${topic} → ${r.code}`).toBe(true);
    for (const [topic, c] of Object.entries(CURATED_LINKS_CONFIRMED)) for (const r of c.rules) expect(codes.has(r.code), `${topic} → ${r.code}`).toBe(true);
    for (const [topic, c] of Object.entries(REJECTED_CANDIDATES)) for (const r of c.rules) expect(codes.has(r), `${topic} ✗ ${r}`).toBe(true);
    for (const [topic, c] of Object.entries(CURATED_LINKS_BY_KEY)) for (const r of c.rules) expect(codes.has(r.code), `${topic} → ${r.code}`).toBe(true);
  });
  it("CURATED: COVERED khi quy tắc bao phủ đầy đủ, PARTIAL khi chỉ một phần", () => {
    const [a, b] = linkTopics([t({ topic_key: "a", code: "TG.TK.0001", group_name: "Tiền giường", name: "Giường thống kê thừa" }), t({ topic_key: "b", code: "TG.TK.0004", group_name: "Tiền giường", name: "Giường thực kê vượt phê duyệt" })], rules);
    expect(a.status).toBe("COVERED"); expect(a.links[0]).toMatchObject({ rule_code: "BED_STATISTICAL_EXCESS", strength: "CURATED" });
    expect(b.status).toBe("PARTIAL"); expect(b.links[0].note).toBeTruthy();
  });
  it("ứng viên tự động chỉ trong cùng họ nghiệp vụ và cùng loại sai sót", () => {
    const [d, wrongType, other] = linkTopics([
      t({ topic_key: "d", code: "TH.SC.0099", group_name: "Thuốc", name: "Thuốc Glutathion sai chỉ định" }),
      t({ topic_key: "w", code: "TH.KC.0001", group_name: "Thuốc", name: "Thuốc Glutathion sai chỉ định" }),
      t({ topic_key: "o", group_name: "Tiền giường", name: "Thuốc Glutathion sai chỉ định" }),
    ], rules);
    expect(d.status).toBe("CANDIDATE"); expect(d.links.map((l) => l.rule_code)).toContain("DRUG_INDIC_GLUTATHIONE_OUT_OF_SCOPE");
    expect(wrongType.links.map((l) => l.rule_code)).not.toContain("DRUG_INDIC_GLUTATHIONE_OUT_OF_SCOPE");
    expect(other.links).toHaveLength(0);
  });
  it("không liên kết tùy ý: từ chung chung không tạo ứng viên", () => {
    const [x] = linkTopics([t({ topic_key: "x", group_name: "Thuốc", name: "Thuốc dạng tiêm, uống sai chỉ định" })], rules);
    expect(x.links).toHaveLength(0);
  });
  it("trạng thái theo căn cứ/dữ liệu của chính chuyên đề", () => {
    const [nb, nr, cond] = linkTopics([
      t({ topic_key: "nb", group_name: "Xét nghiệm", name: "Chuyên đề lạ xyz", legal_basis: null }),
      t({ topic_key: "nr", group_name: "Xét nghiệm", name: "Chuyên đề lạ xyz hai", audit_rule: "Giảm trừ" }),
      t({ topic_key: "c", group_name: "DVKT có điều kiện", name: "DVKT có điều kiện: Tập mạnh cơ đáy chậu", cost_codes: [] }),
    ], rules);
    expect(nb.status).toBe("MISSING_BASIS"); expect(nr.status).toBe("NO_RULE"); expect(cond.status).toBe("NEEDS_DATA");
  });
  it("quan hệ nhiều–nhiều, chỉ mục ngược và cụm trùng nội dung", () => {
    const linked = linkTopics([
      t({ topic_key: "m1", code: "TG.AG.0004", group_name: "Tiền giường", name: "Giường không chăm sóc y tế" }),
      t({ topic_key: "m2", code: "TG.KH.0008", group_name: "Tiền giường", name: "Giường BN sử dụng thuốc đơn giản" }),
      t({ topic_key: "m3", code: "TG.AG.0006", group_name: "Tiền giường", name: "Tiền Giường bệnh nhân YHCT" }),
      t({ topic_key: "m4", code: "TG.AG.0006", group_name: "Tiền giường", name: "Giường bệnh nhân YHCT" }),
    ], rules);
    const rev = reverseIndex(linked);
    expect(rev.BED_NO_CARE_DAY.map((x) => x.topic_key).sort()).toEqual(["m1", "m2"]); // nhiều chuyên đề → một quy tắc
    expect(linked[2].duplicate_cluster).toBe(linked[3].duplicate_cluster); // cùng mã chuyên đề
    expect(linked[2].duplicate_cluster).not.toBeNull();
    expect(summarize(linked).duplicate_clusters).toBe(1);
  });
  it("khóa trùng nội dung bỏ tiền tố nhóm và dấu; loại sai sót suy từ mã hoặc tên", () => {
    expect(topicContentKey("Thuốc có điều kiện: Thuốc Glucosamin")).toBe(topicContentKey("Thuốc  glucosamin"));
    expect(topicErrorType({ code: "XN.KC.0001", name: "a" })).toBe("KC");
    expect(topicErrorType({ code: null, name: "Albumin sai chỉ định" })).toBe("SC");
  });
  it("nối UI ↔ API: route chỉ đọc, quyền view; hai panel gọi đúng route", () => {
    const api = readFileSync("src/app/api/bhyt-review/topic-links/route.ts", "utf8");
    expect(api).toContain('"bhyt_review.view"'); expect(api).not.toContain("upsert"); expect(api).not.toContain("export async function POST");
    expect(readFileSync("src/components/bhyt-topics-panel.tsx", "utf8")).toContain("/api/bhyt-review/topic-links");
    expect(readFileSync("src/components/bhyt-rules-panel.tsx", "utf8")).toContain("/api/bhyt-review/topic-links");
  });
  it("chuyên đề không có mã được liên kết theo topic_key; thiếu cost_codes không làm mất liên kết", () => {
    const [a] = linkTopics([t({ topic_key: "dvkt co dieu kien lap trinh may tao nhip tim", group_name: "DVKT có điều kiện", name: "DVKT có điều kiện: Lập trình máy tạo nhịp tim", cost_codes: [] })], rules);
    expect(a.status).toBe("COVERED");
    expect(a.links[0]).toMatchObject({ rule_code: "DVKT_PAIR_PACEMAKER_PROGRAMMING_WITH_ECG", strength: "CURATED" });
  });
});
