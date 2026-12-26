import { readFileSync, existsSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Anh Vinh 26/12/2026: nước "chân thật như thật, kiểu như sóng nước ở sidebar topbar", chảy từ 2 phía
// rồi cuộn lại quanh logo, nền xanh biển sáng; logo chữ Q dải lụa anh gửi ("Lấy cái này").
describe("màn đăng nhập và màn chờ: nước thật cuộn quanh logo", () => {
  const login = readFileSync("src/app/login/page.tsx", "utf8");
  const loading = readFileSync("src/app/loading.tsx", "utf8");
  const css = readFileSync("src/app/login-water.css", "utf8");
  const mark = readFileSync("src/components/water-mark.tsx", "utf8");
  const layout = readFileSync("src/app/layout.tsx", "utf8");
  const form = readFileSync("src/components/login-form.tsx", "utf8");

  it("cả hai màn dùng WaterMark với logo chữ Q dải lụa", () => {
    expect(login).toContain("<WaterMark");
    expect(loading).toContain("<WaterMark");
    expect(mark).toContain("/brand/qarica-q-song.png");
    expect(existsSync("public/brand/qarica-q-song.png")).toBe(true);
  });

  it("nước là ảnh sóng thật của khung QARICA: dải nước từ trái và phải, hai con sóng cuộn quanh logo", () => {
    expect(css).toContain('url("/brand/water-wave-header.jpg")');
    expect(css).toContain('url("/brand/water-wave-sidebar.jpg")');
    expect(mark).toContain("lx-w-l");
    expect(mark).toContain("lx-w-r");
    expect(mark).toContain("lx-c-a");
    expect(css).toMatch(/\.lx-w,\.lx-c\{[^}]*mix-blend-mode:multiply/);
  });

  it("nền xanh biển sáng, nút đăng nhập xanh #1D4ED8, không có màu xanh ngọc", () => {
    expect(css).toMatch(/\.lx-scene,\.login-page\.lx\{[^}]*radial-gradient\([^}]*#d8eaff/);
    expect(css).toMatch(/\.login-page\.lx \.login-card \.button\.primary\{background:#1D4ED8!important/);
    expect(css.toLowerCase()).not.toContain("#0e7c66");
  });

  it("CSS nạp sau water-theme và audit-polish", () => {
    expect(layout.indexOf('"./login-water.css"')).toBeGreaterThan(layout.indexOf('"./water-theme.css"'));
    expect(layout.indexOf('"./login-water.css"')).toBeGreaterThan(layout.indexOf('"./audit-polish.css"'));
  });

  it("mặt nước chảy thật bằng WebGL (anh: \"Dòng nước đơ\"), giảm chuyển động thì giữ ảnh tĩnh", () => {
    const flow = readFileSync("src/components/water-flow.tsx", "utf8") + readFileSync("src/lib/water-flow-gl.ts", "utf8");
    expect(mark).toContain("<WaterFlow");
    expect(flow).toContain('getContext("webgl"');
    expect(flow).toContain("prefers-reduced-motion: reduce");
    expect(flow).toContain("document.hidden");
    expect(flow).toContain("cancelAnimationFrame");
    expect(css).toContain("@media(prefers-reduced-motion:reduce)");
  });

  it("vân nước trôi dọc thân dải nước về phía logo (anh: \"Dòng nước chảy như thật mà\")", () => {
    const gl = readFileSync("src/lib/water-flow-gl.ts", "utf8");
    // Hướng chảy tính từ hình dải nước, vân nước trôi theo hai pha lệch nửa chu kỳ.
    expect(gl).toContain("function flowField");
    expect(gl).toContain("fract(ph+.5)");
    expect(mark).toContain("dir={RIBBON}");
    expect(mark).toContain("swirl={CURL_CENTER}");
  });

  it("cách đăng nhập không đổi: vẫn gọi /api/auth/login và báo tài khoản bị khoá", () => {
    expect(form).toContain('fetch("/api/auth/login"');
    expect(form).toContain("ACCOUNT_LOCKED_MESSAGE");
    expect(login).toContain("<LoginForm/>");
  });
});
