import { buildRuleCatalog, type RuleCatalogEntry } from "./bhyt-rule-catalog";
import { RULE_LEGAL } from "./bhyt-rule-legal";
import { RULE_LOGIC_REV } from "./bhyt-rule-logic-rev";
import { LOGIC_HASH } from "./bhyt-logic-manifest.generated";
import { labDrugRuleParams } from "./bhyt-lab-drug-rules";

export const hash32 = (s: string) => { let h = 0x811c9dc5; for (let n = 0; n < s.length; n++) { h ^= s.charCodeAt(n); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16).padStart(8, "0"); };

/** Dấu vân tay NỘI DUNG của một quy tắc: mã, nhãn, nhóm, hướng dẫn, chủ đề/cấu hình, mức bảo đảm, căn cứ pháp lý, tham số, số hiệu sửa đổi logic. */
export function ruleFingerprint(r: RuleCatalogEntry): string {
  return hash32(JSON.stringify([r.code, r.label, r.group, r.guide, r.topic, r.config, r.owner, r.assurance, RULE_LEGAL[r.code] ?? null, labDrugRuleParams(r.code), RULE_LOGIC_REV[r.code] ?? 1]));
}
/** Phiên bản Rule Master: đổi khi BẤT KỲ quy tắc nào đổi nội dung (kể cả khi tập mã quy tắc giữ nguyên). */
export function ruleMasterVersion(cat: RuleCatalogEntry[] = buildRuleCatalog()): string {
  const parts = cat.map((r) => `${r.code}:${ruleFingerprint(r)}`).sort();
  return `rm${cat.length}-${hash32(`${LOGIC_HASH}|${parts.join("|")}`)}`;
}

/** Băm mã nguồn các engine thực thi quy tắc (tự sinh từ source; xem scripts/gen-bhyt-logic-manifest.mjs). */
export const logicHash = () => LOGIC_HASH;
