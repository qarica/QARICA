import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
// Ứng dụng Kho (kho/) có test và cấu hình riêng; không chạy chung với QARICA.
// Alias "@" trùng tsconfig (paths "@/*" → src/*) để test render được component dùng import "@/...".
export default defineConfig({ esbuild: { jsx: "automatic" }, resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } }, test: { exclude: ["**/node_modules/**", "kho/**", "**/.next/**"] } });
