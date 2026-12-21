import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("src/app/umc-theme.css", "utf8");
const client = readFileSync("src/components/bhyt-review-client.tsx", "utf8");

describe("BHYT import responsive preview", () => {
  it("constrains the grid track and preview children instead of clipping the panel", () => {
    expect(css).toContain(".bhyt-review .panel-body{grid-template-columns:minmax(0,1fr);min-width:0}");
    expect(css).toContain(".bhyt-review .panel-body>*{min-width:0;max-width:100%}");
    expect(css).toContain(".bhyt-import-panel :is(.bhyt-preview,.form-grid,.tc-actions,.tc-details,.table-wrap){min-width:0;max-width:100%}");
  });
  it("wraps preview rule names and fits the file picker and actions to mobile", () => {
    expect(css).toContain(".bhyt-preview>.table-wrap>table{table-layout:fixed;width:100%!important;min-width:0!important}");
    expect(css).toContain(".bhyt-preview>.table-wrap>table :is(th,td){white-space:normal;overflow-wrap:anywhere;min-width:0}");
    expect(css).toContain('.bhyt-import-panel input[type="file"]{flex:0 0 auto;width:100%;max-width:100%;min-width:0}');
    expect(css).toContain(".bhyt-import-panel .tc-actions>button{width:100%;min-height:44px");
    expect(client).toContain('className="panel bhyt-import-panel"');
  });
  it("keeps the critical preview summary and warnings visible", () => {
    expect(client).toContain('className="alert bhyt-preview-summary" role="status"><strong>Kết quả kiểm tra thử:');
    expect(client).toContain('Lưu ý khi đọc kết quả:');
  });
});
