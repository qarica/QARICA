import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("src/app/water-theme.css", "utf8");
const bar = readFileSync("src/components/safety-workspace-bar.tsx", "utf8");
const exp = readFileSync("src/components/global-table-csv-export.tsx", "utf8");

describe("đầu trang gọn 25/12", () => {
  it("bỏ dòng mô tả và khung đầu trang khi tiêu đề đã lên thanh trên", () => {
    expect(css).toContain(".page-header.qarica-title-in-topbar .page-header-main p");
    expect(css).toMatch(/\.page-header\.qarica-title-in-topbar\{background:transparent!important;border:0!important;box-shadow:none!important/);
    expect(css).not.toContain("topbar-page-desc");
  });
  it("đặt nút thao tác cùng hàng với thanh tab luồng việc", () => {
    expect(css).toContain(":has(> .page-header.qarica-title-in-topbar + .cw-bar)");
    // :has() lồng trong :has() là cú pháp sai, trình duyệt bỏ cả luật (lỗi khiến nút không lên cùng hàng tab sau #994).
    for (const f of ["src/app/water-theme.css", "src/app/compact-ui.css"]) {
      for (const sel of readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").split("{").map((x) => x.split("}").pop() ?? "")) {
        for (const part of sel.split(",")) {
          let depth = 0; let inHas = 0; let nested = false;
          for (let i = 0; i < part.length; i++) {
            if (part.startsWith(":has(", i)) { if (inHas > 0) nested = true; inHas++; depth++; i += 4; continue; }
            if (part[i] === "(") depth++;
            if (part[i] === ")") { depth--; if (inHas > depth) inHas = Math.min(inHas, depth); }
          }
          expect(nested, `${f}: ${part.trim()}`).toBe(false);
        }
      }
    }
  });
  it("Sự cố: Đã đóng là tab, loại hồ sơ là ô chọn, không còn hàng nút có dấu |", () => {
    expect(bar).toContain('label: "Đã đóng"');
    expect(bar).toContain('className="qarica-kind-filter"');
    expect(bar).not.toContain('aria-hidden="true">|</span>');
  });
  it("không thêm nút Xuất Excel thứ hai khi trang đã có nút xuất", () => {
    expect(exp).toContain("hasOwnExport");
  });
});

describe("logo chữ Q xanh dương dùng tên file mới để máy đã lưu logo cá tải lại", () => {
  // 26/12/2026 anh: "Cập nhật logo mới tất cả" -> thanh bên, thanh trên cũng dùng logo chữ Q dải lụa.
  it("thanh bên, thanh trên, đăng nhập dùng logo chữ Q dải lụa", () => {
    expect(readFileSync("src/components/app-shell.tsx", "utf8")).not.toContain("/brand/qarica-q-xanh.svg");
    expect(readFileSync("src/components/app-shell.tsx", "utf8")).toContain("/brand/qarica-q-song.png");
    // 26/12/2026 anh chọn logo chữ Q dải lụa cho màn đăng nhập và màn chờ ("Lấy cái này").
    for (const f of ["src/components/login-form.tsx", "src/components/water-mark.tsx"]) {
      expect(readFileSync(f, "utf8")).toContain("/brand/qarica-q-song.png");
    }
  });
});

describe("gom gọn tab và nút (anh chọn Làm cả 13, 25/12)", () => {
  const flow = readFileSync("src/components/workspace-flow-bar.tsx", "utf8");
  const ui = readFileSync("src/app/compact-ui.css", "utf8");
  it("thanh tab chung có nút ⋯ Thêm cho tab phụ", () => {
    expect(flow).toContain("more?: boolean");
    expect(flow).toContain('className="cw-more"');
    for (const f of ["risk", "corrective", "improvement", "safety"]) expect(readFileSync(`src/components/${f}-workspace-bar.tsx`, "utf8")).toContain('label: "Phân tích"');
    expect(readFileSync("src/components/risk-workspace-bar.tsx", "utf8").match(/more: true/g)?.length).toBe(3);
    expect(readFileSync("src/components/technique-tabs.tsx", "utf8").match(/more: true/g)?.length).toBe(3);
    expect(readFileSync("src/lib/navigation.ts", "utf8")).toContain('"/admin/user-groups", "/admin/org-chart", "/admin/settings", "/admin/audit-log"');
  });
  it("đầu trang: một nút chính, các nút phụ trong ⋯; nút Xuất Excel chung vào ⋯", () => {
    const ph = readFileSync("src/components/page-header.tsx", "utf8");
    expect(ph).toContain('className="qarica-more"');
    expect(ph).toContain("isPrimary");
    expect(exp).toContain(".page-header .page-actions .qarica-more-list");
    expect(ui).toContain(".qarica-more:not(:has(.qarica-more-list > *)){display:none!important}");
  });
  it("thẻ số giữ kiểu thẻ màu UMC (anh 25/12: style UMC bị mất); EMR bỏ khung đầu trang", () => {
    expect(ui).not.toContain("> .kpi-tile::before{display:none!important}");
    expect(ui).toContain(".emr-command .emr-title .crumb");
    expect(readFileSync("src/app/layout.tsx", "utf8")).toContain('import "./compact-ui.css";');
  });
  it("Rủi ro: ô trạng thái chỉ hiện khi có nhiều trạng thái, bỏ câu giải thích", () => {
    const r = readFileSync("src/app/(app)/risks/page.tsx", "utf8");
    expect(r).toContain("statusOptions.length>1||status?");
    expect(r).not.toContain('<div className="risk-filter-summary">');
  });
  it("Đánh giá: màu nút bộ chuẩn, bảng tiêu chuẩn tự lo bố cục điện thoại", () => {
    expect(readFileSync("src/app/(app)/tccs/tccs.css", "utf8")).toContain(".workspace-app .tw-sets a.tw-set,.workspace-app .tw-sets a.tw-set:visited{color:#475569!important}");
    expect(readFileSync("src/components/tccs/tccs-workspace.tsx", "utf8")).toContain('data-ui-keep=""');
    expect(readFileSync("src/components/global-responsive-ui.tsx", "utf8")).toContain('table.hasAttribute("data-ui-keep")');
  });
});

describe("thu gọn khoảng trống (anh: tự xem hết đi, 25/12)", () => {
  const ui = readFileSync("src/app/compact-ui.css", "utf8");
  it("lề trang, khoảng cách khối, dải tiêu đề khối nhỏ lại; dải số 2 cột trên điện thoại", () => {
    expect(ui).toContain(".workspace-app .page-stack{gap:14px!important}");
    expect(ui).toContain("padding:9px 16px 9px 36px!important");
    expect(ui).toContain("grid-template-columns:repeat(2,minmax(0,1fr))!important");
  });
});

describe("gọn và phẳng (anh để em tự quyết, 25/12)", () => {
  const ui = readFileSync("src/app/compact-ui.css", "utf8");
  it("giữ dải màu đầu khối, tiêu đề cột và số nhiều màu kiểu UMC; tab gạch chân; Loại hồ sơ cùng hàng thanh tab", () => {
    expect(ui).not.toContain("tqm-loop-head)::before{display:none!important}");
    expect(ui).not.toContain(".workspace-app table thead th{background:#fff!important");
    expect(ui).not.toContain(".kpi-tile .kpi-tile-value{color:#0f172a!important}");
    expect(ui).toContain(".workspace-app .cw-bar .cw-tabs{background:transparent!important");
    expect(readFileSync("src/app/water-theme.css", "utf8")).toContain("> .cw-bar + .qarica-kind-filter{grid-column:2;grid-row:1");
  });
  it("thanh trên ghi tên module ở trang có thanh tab riêng (Danh mục kỹ thuật)", () => {
    expect(readFileSync("src/components/app-shell.tsx", "utf8")).toContain('content.querySelector(".module-tabs") && groupLabel ? groupLabel : titleLabel');
  });
});

describe("giữ nét đứt và nửa vòng tròn ở bảng (anh hỏi 25/12)", () => {
  const ui = readFileSync("src/app/compact-ui.css", "utf8");
  it("không còn luật ẩn nửa vòng tròn hay thay nét đứt bằng nét liền", () => {
    expect(ui).not.toContain("td:first-child::before,.workspace-app .table-wrap>table tbody tr>td:last-child::after{display:none");
    expect(ui).not.toContain("border-bottom:1px solid #f1f4f8!important");
    expect(readFileSync("src/app/umc-theme.css", "utf8")).toContain("border-bottom:1px dashed #cfd9e6!important");
  });
});

describe("đồng bộ một kiểu cho mọi màn hình (anh: style chưa đồng bộ, 25/12)", () => {
  const ui = readFileSync("src/app/compact-ui.css", "utf8");
  it("thanh tab cấp trang các module dùng chung kiểu gạch chân; ô lọc dạng thẻ và dải số TTBYT thành dải nhỏ", () => {
    for (const c of [".section-tabs", ".page-stack>.cw-tabs", ".ls-tabs", ".tw-tabs2-list", ".work-tabs", ".recurring-cadence-tabs"]) expect(ui).toContain(c);
    expect(ui).not.toContain(".workspace-app .lab-supplies .ls-attn{display:flex!important");
    expect(ui).toContain(":is(.kpis,.kpi-grid,.ttbyt-kpis):has(> .kpi-tile)");
  });
});

describe("đầu khối khung chấm tiêu chí trắng, không chấm tròn", () => {
  it("tw-card-hd giữ dải màu UMC", () => {
    const ui = readFileSync("src/app/compact-ui.css", "utf8");
    expect(ui).not.toContain(".workspace-app main .tw-card>.tw-card-hd{background:#fff!important");
  });
});

describe("điện thoại: thẻ tiêu chí không tràn mép", () => {
  it("dòng tw-std thành thẻ flex, bỏ nửa vòng tròn, ẩn thanh cuộn hàng chọn bộ", () => {
    const ui = readFileSync("src/app/compact-ui.css", "utf8");
    expect(ui).toContain(".workspace-app main table.tw-std tbody tr{display:flex!important");
    expect(ui).toContain(":is(.tw-sets,.tw-seg)::-webkit-scrollbar{display:none}");
  });
});

describe("khối khung chấm không tràn ngang trên điện thoại", () => {
  it("phần tử con của tw-body (grid) có min-width:0", () => {
    const ui = readFileSync("src/app/compact-ui.css", "utf8");
    expect(ui).toContain(".workspace-app main .tw-body>*{min-width:0;max-width:100%}");
  });
  it("logo cũ không còn ở đâu: biểu tượng ứng dụng đổi tên file, bộ nhớ đệm 5S làm mới (anh 27/12: \"Logo app vẫn còn logo cũ\")", () => {
    const manifest = readFileSync("src/app/manifest.ts", "utf8");
    for (const f of ["qarica-q-192", "qarica-q-512", "qarica-q-maskable-192", "qarica-q-maskable-512"]) {
      expect(manifest).toContain(`/icons/${f}.png?v=7`);
      expect(existsSync(`public/icons/${f}.png`)).toBe(true);
    }
    expect(manifest).not.toContain("/icons/icon-");
    for (const old of ["qarica-q-xanh.svg", "qarica-q-mark.svg", "qarica-mark-v2.svg", "qarica-logo.svg", "qarica-logo-light.svg"]) {
      expect(existsSync(`public/brand/${old}`)).toBe(false);
    }
    expect(existsSync("src/app/icon.svg")).toBe(false);
    const sw = readFileSync("public/sw-5s.js", "utf8");
    expect(sw).toContain('"qarica-5s-shell-v3"');
    expect(sw).not.toContain("icon\\.svg");
  });
});
