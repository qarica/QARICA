import { describe, expect, it } from "vitest";
import { EvidenceRecorder } from "./bhyt-rule-evidence";
import { buildRuleCatalog } from "./bhyt-rule-catalog";
import { parseReviewLines, runChecks, type ReviewLine } from "./bhyt-review-engine";
import { runDvktChecks } from "./bhyt-dvkt-rules";
import { runDataQualityChecks } from "./bhyt-data-quality";
import { isBed, runInpatientChecks } from "./bhyt-inpatient-rules";
import { runBedDailyTurnoverChecks, runSharedBedChecks } from "./bhyt-shared-bed";
import { runExamFeeChecks } from "./bhyt-exam-fee-rules";
import { runNoticeChecks } from "./bhyt-notice-rules";
import { runTopicCandidateChecks } from "./bhyt-topic-candidate-rules";
import { runReferenceChecks } from "./bhyt-reference-rules";
import { runChronicVisitTypeChecks, runXmlStandardChecks } from "./bhyt-xml-standard";
import { runDvktSuffixChecks, runEquipDeadlineChecks, runVtytTenderChecks } from "./bhyt-vtyt-tender-rules";
import { runStaffRegistrationChecks } from "./bhyt-staff-registration";

/**
 * Chống "mã có trong catalog nhưng không engine nào được gọi": gọi đúng tập engine mà route import gọi (với ngữ cảnh rỗng, dữ liệu tổng hợp)
 * và yêu cầu MỌI mã catalog đều được ghi nhận là "đã chạy" (R.ran). Ngoại lệ duy nhất: REF_STAFF_OUT_OF_SCOPE do runStaffScopeChecksDetailed
 * (bất đồng bộ, cần cơ sở dữ liệu) ghi nhận.
 */
describe("tích hợp engine ↔ catalog", () => {
  it("mọi mã catalog được ít nhất một engine của route import ghi nhận là đã chạy", () => {
    const header = ["MA_LK", "MA_BN", "MA_DICH_VU", "TEN_DICH_VU", "NGAY_YL", "SO_LUONG", "DON_GIA", "THANH_TIEN", "MA_KHOA"];
    const p = parseReviewLines([header, ["LK1", "BN1", "X1", "Dịch vụ thử", "2026-01-02 08:00", 1, 1000, 1000, "K01"]]);
    const lines: ReviewLine[] = p.lines;
    expect(lines.length).toBe(1);
    const R = new EvidenceRecorder();
    const ctx = { priceCeiling: new Map(), icdRules: new Map(), approvedDepartments: new Map() } as never;
    const drafts = [
      ...runChecks(lines, ctx, R), ...runExamFeeChecks(lines, R), ...runNoticeChecks(lines, R), ...runTopicCandidateChecks(lines, [], R), ...runDataQualityChecks(lines, { standard: "3176" }, R),
      ...runInpatientChecks(lines, {}, R), ...runDvktChecks(lines, R), ...runReferenceChecks(lines, { items: [] }, R), ...runXmlStandardChecks([], {}, R),
      ...runChronicVisitTypeChecks([], new Map(), R), ...runVtytTenderChecks(lines, [], R), ...runDvktSuffixChecks(lines, R), ...runEquipDeadlineChecks(lines, [], R),
      ...runSharedBedChecks(lines, isBed, undefined, R), ...runBedDailyTurnoverChecks(lines, isBed, undefined, R),
      ...runStaffRegistrationChecks(lines, { registrations: [], deptCodeOf: () => null, needsStaff: () => true, completeness: "UNKNOWN" }, R).findings,
    ];
    const ran = new Set(Object.keys(R.finalize(drafts as never)));
    const missing = buildRuleCatalog().map((r) => r.code).filter((c) => !ran.has(c));
    expect(missing).toEqual(["REF_STAFF_OUT_OF_SCOPE"]);
  });
});
