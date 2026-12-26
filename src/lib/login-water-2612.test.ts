import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Anh gửi video mẫu 26/12/2026 ("Kiểu nước động như vậy"): màn đăng nhập và màn chờ tải
// có nước bắn động trên nền tối. Vẫn giữ màu xanh dương cũ và logo Q cũ (anh chốt 25/12).
describe("màn đăng nhập và màn chờ: nước bắn động", () => {
  const login = readFileSync("src/app/login/page.tsx", "utf8");
  const loading = readFileSync("src/app/loading.tsx", "utf8");
  const css = readFileSync("src/app/login-water.css", "utf8");
  const splash = readFileSync("src/components/water-splash.tsx", "utf8");
  const layout = readFileSync("src/app/layout.tsx", "utf8");
  const form = readFileSync("src/components/login-form.tsx", "utf8");

  it("cả hai màn đều vẽ nước bắn bằng WaterSplash và dùng logo Q xanh cũ", () => {
    for (const src of [login, loading]) {
      expect(src).toContain("<WaterSplash");
      expect(src).toContain("/brand/qarica-q-xanh.svg");
      expect(src).not.toMatch(/koi|ca-vang/i);
    }
  });

  it("nút đăng nhập màu xanh dương #1D4ED8, không có màu xanh ngọc", () => {
    expect(css).toMatch(/\.login-page\.lx \.login-card \.button\.primary\{background:#1D4ED8!important/);
    expect(css.toLowerCase()).not.toContain("#0e7c66");
  });

  it("CSS nạp sau water-theme để đè được lớp đăng nhập cũ", () => {
    expect(layout.indexOf('"./login-water.css"')).toBeGreaterThan(layout.indexOf('"./water-theme.css"'));
    expect(layout.indexOf('"./login-water.css"')).toBeGreaterThan(layout.indexOf('"./audit-polish.css"'));
  });

  it("tôn trọng chế độ giảm chuyển động và dừng vẽ khi tab bị ẩn", () => {
    expect(splash).toContain("prefers-reduced-motion: reduce");
    expect(splash).toContain("document.hidden");
    expect(splash).toContain("cancelAnimationFrame");
    expect(css).toContain("@media(prefers-reduced-motion:reduce)");
  });

  it("cách đăng nhập không đổi: vẫn gọi /api/auth/login và báo tài khoản bị khoá", () => {
    expect(form).toContain('fetch("/api/auth/login"');
    expect(form).toContain("ACCOUNT_LOCKED_MESSAGE");
    expect(login).toContain("<LoginForm/>");
  });
});
