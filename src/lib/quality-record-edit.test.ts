import { describe, expect, it } from "vitest";
import { booleanValue, canEditQualityRecord, cleanOptionalText, cleanRequiredText } from "./quality-record-edit";

describe("quality record edit rules", () => {
  it("keeps Finding editable before verification and locks submitted/closed states", () => {
    expect(canEditQualityRecord("FINDING", "OPEN")).toBe(true);
    expect(canEditQualityRecord("FINDING", "RETURNED")).toBe(true);
    expect(canEditQualityRecord("FINDING", "EVIDENCE_SUBMITTED")).toBe(false);
    expect(canEditQualityRecord("FINDING", "CLOSED")).toBe(false);
  });

  it("allows CAPA edits only while draft", () => {
    expect(canEditQualityRecord("CAPA", "DRAFT")).toBe(true);
    expect(canEditQualityRecord("CAPA", "PENDING_APPROVAL")).toBe(false);
    expect(canEditQualityRecord("CAPA", "ROOT_CAUSE_ANALYSIS")).toBe(false);
  });

  it("allows Risk edits only before the first assessment", () => {
    expect(canEditQualityRecord("RISK", "IDENTIFIED")).toBe(true);
    expect(canEditQualityRecord("RISK", "ASSESSED")).toBe(false);
    expect(canEditQualityRecord("RISK", "MONITORING")).toBe(false);
  });

  it("allows editing improvement proposals only while draft or returned", () => {
    expect(canEditQualityRecord("IMPROVEMENT_PROPOSAL", "DRAFT")).toBe(true);
    expect(canEditQualityRecord("IMPROVEMENT_PROPOSAL", "RETURNED")).toBe(true);
    expect(canEditQualityRecord("IMPROVEMENT_PROPOSAL", "SUBMITTED")).toBe(false);
    expect(canEditQualityRecord("IMPROVEMENT_PROPOSAL", "APPROVED")).toBe(false);
  });

  it("allows editing directives only while OPEN and reports only while NOT_DUE", () => {
    expect(canEditQualityRecord("DIRECTIVE", "OPEN")).toBe(true);
    expect(canEditQualityRecord("DIRECTIVE", "ASSIGNED")).toBe(false);
    expect(canEditQualityRecord("REPORT", "NOT_DUE")).toBe(true);
    expect(canEditQualityRecord("REPORT", "PREPARING")).toBe(false);
  });

  it("allows editing FMEA only while DRAFT", () => {
    expect(canEditQualityRecord("FMEA", "DRAFT")).toBe(true);
    expect(canEditQualityRecord("FMEA", "SUBMITTED")).toBe(false);
  });

  it("normalizes optional, required and boolean form values", () => {
    expect(cleanOptionalText("  ")).toBeNull();
    expect(cleanOptionalText("  abc  ")).toBe("abc");
    expect(cleanRequiredText("  abc  ")).toBe("abc");
    expect(booleanValue("true")).toBe(true);
    expect(booleanValue(false)).toBe(false);
  });
});
