import { createHmac, createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { expandEvidence, mergeEvidence, type CompactEvidence, type RuleEvidence } from "./bhyt-rule-evidence";

/**
 * Bằng chứng thực thi do MÁY CHỦ ký theo từng phần (lượt gọi import) để trình duyệt không tự khai được số liệu PASS/đánh giá.
 * Chữ ký phủ: tổ chức, số định danh phần (nonce), phạm vi, chỉ số phần/tổng phần, số dòng, by_rule và bộ đếm bằng chứng.
 * (Chuỗi lý do hiển thị KHÔNG được ký: chỉ là giải thích, không quyết định trạng thái.)
 * Khóa dẫn xuất từ khóa dịch vụ của máy chủ; không bao giờ gửi xuống trình duyệt.
 */
export type EvidenceTokenMeta = { n: string; s: "local" | "cross" | "all"; k: number; t: number; l: number; /** băm cấu hình toàn tổ chức đã dùng ở phần này */ c: string; b?: string };
export type EvidencePartPayload = { org: string; meta: EvidenceTokenMeta; by_rule: Record<string, number>; e: CompactEvidence };
export type SignedEvidencePart = { meta: EvidenceTokenMeta; sig: string };

const keyOf = (secret: string) => createHash("sha256").update(`bhyt-evidence-v1|${secret}`).digest();
const canonical = (p: EvidencePartPayload) => JSON.stringify([p.org, p.meta.n, p.meta.s, p.meta.k, p.meta.t, p.meta.l, p.meta.c, p.meta.b ?? null, Object.keys(p.by_rule).sort().map((c) => [c, p.by_rule[c]]), Object.keys(p.e).sort().map((c) => [c, p.e[c]])]);

export function signEvidencePart(secret: string, p: Omit<EvidencePartPayload, "meta"> & { meta: Omit<EvidenceTokenMeta, "n"> & { n?: string } }): SignedEvidencePart {
  const meta: EvidenceTokenMeta = { ...p.meta, n: p.meta.n ?? randomUUID() };
  const full = { ...p, meta };
  return { meta, sig: createHmac("sha256", keyOf(secret)).update(canonical(full)).digest("base64url") };
}
export function verifyEvidencePart(secret: string, p: EvidencePartPayload, sig: string): boolean {
  const want = createHmac("sha256", keyOf(secret)).update(canonical(p)).digest();
  let got: Buffer; try { got = Buffer.from(sig, "base64url"); } catch { return false; }
  return got.length === want.length && timingSafeEqual(got, want);
}

export type ClientPart = { meta?: unknown; sig?: unknown; by_rule?: unknown; e?: unknown; r?: unknown };
export type VerifiedEvidence = { /** Quy tắc có bộ đếm mâu thuẫn trong một phần ĐÃ KÝ hợp lệ (lỗi ghi bằng chứng của phần mềm): chỉ bỏ bằng chứng của quy tắc đó, không loại cả phần. */ inconsistentRules: string[]; configHashes: string[]; evidence: Record<string, RuleEvidence>; byRule: Record<string, number>; rejected: number; duplicates: number; localComplete: boolean; crossParts: number; crossComplete: boolean; localParts: number; localTotal: number; lines: number };

/** Xác minh các phần do trình duyệt gửi lại; phần sai chữ ký/sai tổ chức/trùng nonce bị loại. Trả về bằng chứng đã cộng gộp từ phần hợp lệ. */
export function verifyAndMergeParts(secret: string, org: string, parts: unknown, batchId?: string): VerifiedEvidence {
  const out: VerifiedEvidence = { inconsistentRules: [], configHashes: [], evidence: {}, byRule: {}, rejected: 0, duplicates: 0, localComplete: false, crossParts: 0, crossComplete: true, localParts: 0, localTotal: 0, lines: 0 };
  if (!Array.isArray(parts)) return out;
  if (parts.length > 2000) { out.rejected = parts.length; return out; }
  const seen = new Set<string>(); const localIdx = new Set<number>(); let localTotal = 0; const crossIdx = new Set<number>(); let crossTotal = 0; let localScope: "local" | "all" | undefined;
  for (const raw of parts.slice(0, 2000) as ClientPart[]) {
    const m = raw?.meta as Partial<EvidenceTokenMeta> | undefined;
    if (!m || typeof m.n !== "string" || (m.s !== "local" && m.s !== "cross" && m.s !== "all") || !Number.isInteger(m.k) || !Number.isInteger(m.t) || !Number.isInteger(m.l) || typeof m.c !== "string" || typeof raw.sig !== "string" || !raw.e || typeof raw.e !== "object") { out.rejected++; continue; }
    const byRule: Record<string, number> = {};
    if (raw.by_rule && typeof raw.by_rule === "object") for (const [c, v] of Object.entries(raw.by_rule as Record<string, unknown>)) { const n = Number(v); if (Number.isFinite(n) && n >= 0) byRule[c] = n; }
    const payload: EvidencePartPayload = { org, meta: m as EvidenceTokenMeta, by_rule: byRule, e: raw.e as CompactEvidence };
    if (!verifyEvidencePart(secret, payload, raw.sig)) { out.rejected++; continue; }
    if (seen.has(m.n!)) { out.duplicates++; continue; }
    seen.add(m.n!); if (!out.configHashes.includes(m.c!)) out.configHashes.push(m.c!);
    if ((batchId !== undefined && m.b !== batchId) || !Number.isSafeInteger(m.k) || !Number.isSafeInteger(m.t) || !Number.isSafeInteger(m.l) || m.k! < 0 || m.t! < 1 || m.k! >= m.t! || m.l! < 0 || (m.s === "all" && (m.k !== 0 || m.t !== 1))) { out.rejected++; continue; }
    const idx = m.s === "cross" ? crossIdx : localIdx;
    const total = m.s === "cross" ? crossTotal : localTotal;
    if (idx.has(m.k!) || (total !== 0 && total !== m.t) || (m.s !== "cross" && localScope !== undefined && localScope !== m.s) || (m.s === "all" && crossIdx.size > 0) || (m.s === "cross" && localScope === "all")) { out.rejected++; continue; }
    const ev = expandEvidence(raw.e, raw.r);
    // Chữ ký đã đúng nên bộ đếm do chính máy chủ tạo: quy tắc nào có bộ đếm mâu thuẫn là lỗi ghi bằng chứng của quy tắc đó.
    // Chỉ bỏ bằng chứng của quy tắc đó (không bao giờ hiển thị "Đạt"), giữ các quy tắc khác; trước đây cả phần bị loại nên cả lô thành "không đủ dữ liệu".
    for (const c of Object.keys(raw.e as object)) if (!(c in ev) && !out.inconsistentRules.includes(c)) out.inconsistentRules.push(c);
    mergeEvidence(out.evidence, ev);
    for (const [c, n] of Object.entries(byRule)) out.byRule[c] = (out.byRule[c] ?? 0) + n;
    if (m.s === "cross") { crossIdx.add(m.k!); crossTotal = Math.max(crossTotal, m.t!); }
    if (m.s !== "cross") { localScope = m.s; localIdx.add(m.k!); localTotal = Math.max(localTotal, m.t!); out.lines += m.l!; }
  }
  for (const c of out.inconsistentRules) delete out.evidence[c]; // không cộng phần hợp lệ của quy tắc mâu thuẫn ở phần khác thành "Đạt"
  out.inconsistentRules.sort();
  out.localParts = localIdx.size; out.localTotal = localTotal;
  out.localComplete = localTotal > 0 && localIdx.size === localTotal && [...localIdx].every((i) => i >= 0 && i < localTotal);
  out.crossParts = crossIdx.size; // A local-only run cannot prove that cross-person checks were completed.
  // Conservatively mark it incomplete when no signed cross part exists, even if the client claims completion.
  out.crossComplete = localScope === "all" ? crossIdx.size === 0 : crossTotal > 0 && crossIdx.size === crossTotal && [...crossIdx].every((i) => i >= 0 && i < crossTotal);
  return out;
}
