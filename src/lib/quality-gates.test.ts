import { describe, expect, it } from "vitest";
import { actionSubmitGate, capaEffectivenessGate, externalComparisonCloseGate, findingSubmitGate, incidentReadyToCloseGate, inspectionCloseGate } from "./quality-gates";

describe("quality workflow gates", () => {
  it("blocks điểm chưa đạt submit without actions", () => {
    expect(findingSubmitGate({ actionCount: 0, unfinishedActionCount: 0, evidenceCount: 1 }).ok).toBe(false);
  });

  it("blocks điểm chưa đạt submit while actions are unfinished", () => {
    expect(findingSubmitGate({ actionCount: 2, unfinishedActionCount: 1, evidenceCount: 1 })).toEqual({ ok: false, error: "Còn 1 việc khắc phục chưa hoàn thành." });
  });

  it("allows điểm chưa đạt submit only with completed actions and evidence", () => {
    expect(findingSubmitGate({ actionCount: 2, unfinishedActionCount: 0, evidenceCount: 1 })).toEqual({ ok: true });
  });

  it("blocks CAPA effectiveness review without evidence", () => {
    expect(capaEffectivenessGate({ incompleteActionCount: 0, evidenceCount: 0 }).ok).toBe(false);
  });

  it("allows CAPA effectiveness review after actions and evidence are complete", () => {
    expect(capaEffectivenessGate({ incompleteActionCount: 0, evidenceCount: 2 })).toEqual({ ok: true });
  });

  it("blocks external assessment close while gap Findings remain open", () => {
    expect(externalComparisonCloseGate({ hasComparison: true, evidenceCount: 1, openFindingCount: 2 })).toEqual({ ok: false, error: "Còn 2 điểm chưa đạt chênh lệch chưa recheck/đóng." });
  });

  it("allows external assessment close when comparison, evidence and Findings are complete", () => {
    expect(externalComparisonCloseGate({ hasComparison: true, evidenceCount: 1, openFindingCount: 0 })).toEqual({ ok: true });
  });

  it("blocks inspection close without conclusion", () => {
    expect(inspectionCloseGate({ incompleteActionCount: 0, evidenceCount: 1, hasConclusion: false }).ok).toBe(false);
  });

  it("allows inspection close only after countdown actions, evidence and conclusion", () => {
    expect(inspectionCloseGate({ incompleteActionCount: 0, evidenceCount: 1, hasConclusion: true })).toEqual({ ok: true });
  });

  it("blocks incident closure readiness without an việc khắc phục", () => {
    expect(incidentReadyToCloseGate({ actionCount: 0, incompleteActionCount: 0, evidenceCount: 1 }).ok).toBe(false);
  });

  it("blocks incident closure readiness while an việc khắc phục is unfinished", () => {
    expect(incidentReadyToCloseGate({ actionCount: 2, incompleteActionCount: 1, evidenceCount: 1 })).toEqual({ ok: false, error: "Còn 1 việc khắc phục chưa hoàn thành." });
  });

  it("allows incident closure readiness only with completed Actions and evidence", () => {
    expect(incidentReadyToCloseGate({ actionCount: 2, incompleteActionCount: 0, evidenceCount: 1 })).toEqual({ ok: true });
  });

  it("blocks serious incident closure readiness without a CAPA", () => {
    expect(incidentReadyToCloseGate({ actionCount: 1, incompleteActionCount: 0, evidenceCount: 1, isSerious: true, hasCapa: false }).ok).toBe(false);
  });

  it("allows serious incident closure readiness once a CAPA is linked", () => {
    expect(incidentReadyToCloseGate({ actionCount: 1, incompleteActionCount: 0, evidenceCount: 1, isSerious: true, hasCapa: true })).toEqual({ ok: true });
  });
});

describe("actionSubmitGate", () => {
  it("blocks submitting an action with no evidence", () => {
    expect(actionSubmitGate({ evidenceCount: 0 }).ok).toBe(false);
  });

  it("allows submitting an action with at least one evidence", () => {
    expect(actionSubmitGate({ evidenceCount: 1 })).toEqual({ ok: true });
  });
});
