import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Anh chốt 25/12/2026: biểu tượng QARICA là 2 cá koi đỏ cam lội vòng thành chữ Q (có chân chữ Q), nền xanh ngọc;
// màu chủ đạo cả phần mềm đổi sang xanh ngọc. Bản động dừng khi máy bật giảm chuyển động.
describe("biểu tượng cá koi và màu xanh ngọc", () => {
  const anim = readFileSync("public/brand/qarica-koi-animated.svg", "utf8");
  it("bản động có cá bơi vòng, đuôi quẫy, gợn nước và tôn trọng giảm chuyển động", () => {
    expect(anim).toContain("@keyframes koi-swim");
    expect(anim).toContain("@keyframes koi-wag");
    expect(anim).toContain("prefers-reduced-motion:reduce");
    expect(anim.match(/class="koi koi-/g)?.length).toBe(2);
  });
  it("logo, favicon và icon ứng dụng dùng bản cá koi", () => {
    for (const p of ["public/brand/qarica-mark-v2.svg", "src/app/icon.svg"]) expect(readFileSync(p, "utf8")).toContain('class="koi koi-a"');
    for (const p of ["public/icons/icon-192.png", "public/icons/icon-512.png", "public/icons/icon-maskable-512.png", "src/app/apple-icon.png"]) expect(existsSync(p)).toBe(true);
    expect(readFileSync("src/app/manifest.ts", "utf8")).toContain("?v=6");
  });
  it("màn đăng nhập và màn chờ tải dùng bản động", () => {
    expect(readFileSync("src/app/login/page.tsx", "utf8")).toContain("/brand/qarica-koi-animated.svg");
    expect(readFileSync("src/app/loading.tsx", "utf8")).toContain("/brand/qarica-koi-animated.svg");
  });
  it("màu chủ đạo xanh ngọc, chữ trắng trên nền chủ đạo đủ tương phản (>= 4.5)", () => {
    expect(readFileSync("src/app/globals.css", "utf8")).toContain("--brand:#0E7C66;");
    const lum = (hex: string) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
    expect(1.05 / (lum("#0E7C66") + 0.05)).toBeGreaterThanOrEqual(4.5);
  });
});
