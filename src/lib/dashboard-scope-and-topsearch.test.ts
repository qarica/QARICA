import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Regression: the Dashboard's non-interactive "Phạm vi được phân công"
// placeholder (shown to non-hospital-scope users with no department name,
// styled to look like a button but with pointer-events:none - not usable)
// must be removed, not just relabeled, while the functional department
// <select> for hospital-scope users stays intact.
describe("Dashboard scope controls - removed the non-functional 'Phạm vi được phân công' placeholder", () => {
  const dashboard = readFileSync("src/app/(app)/dashboard/page.tsx", "utf8");

  it("no longer renders the inert placeholder span for non-hospital-scope users", () => {
    expect(dashboard).not.toContain("Phạm vi được phân công");
    expect(dashboard).not.toContain('style={{ pointerEvents: "none" }}');
  });

  it("keeps the functional department <select> for hospital-scope users (in DashboardScopeForm)", () => {
    const form = readFileSync("src/components/dashboard-scope-form.tsx", "utf8");
    expect(dashboard).toContain("showDept={isHospitalScope}");
    expect(form).toContain('<select name="dept"');
    expect(form).toContain(": null}");
  });

  it("auto-loads on date/department change: from-date, asOf-date, no Áp dụng button", () => {
    const form = readFileSync("src/components/dashboard-scope-form.tsx", "utf8");
    expect(form).toContain('<VnDateInput name="from"');
    expect(form).toContain('<VnDateInput name="asOf"');
    expect(form).toContain("requestSubmit");
    expect(form).not.toContain("Áp dụng");
    expect(dashboard).not.toContain("Áp dụng</button>");
  });
});

// Regression: the global TopSearchBox (Ctrl+K search over sự cố/RCA/CAPA/
// audit/tài liệu) was reported as not usable (no results ever appear) and
// the user asked to hide it. Removed from the shared topbar entirely rather
// than leaving a broken-looking control on every page.
describe("Topbar - removed the non-functional global TopSearchBox", () => {
  const shell = readFileSync("src/components/app-shell.tsx", "utf8");

  it("no longer imports or renders TopSearchBox in the topbar", () => {
    expect(shell).not.toContain("TopSearchBox");
  });

  it("keeps the rest of the topbar-left brand block intact", () => {
    expect(shell).toContain('<span className="qarica-header-divider" aria-hidden="true"/></div></div>');
  });
});
