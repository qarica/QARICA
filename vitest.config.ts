import { defineConfig } from "vitest/config";
// Ứng dụng Kho (kho/) có test và cấu hình riêng; không chạy chung với QARICA.
export default defineConfig({ test: { exclude: ["**/node_modules/**", "kho/**", "**/.next/**"] } });
