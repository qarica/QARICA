# Bưởi Food (ứng dụng Kho xét nghiệm độc lập)

Kho hóa chất & vật tư y tế khoa Xét nghiệm, tách khỏi QARICA: Next.js riêng, Supabase riêng (`jozsmdhfbxpqxhqwuiia`), Vercel riêng `buoifood` (Root Directory = `kho`).

Biến môi trường: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (hoặc `..._PUBLISHABLE_KEY`), `SUPABASE_SERVICE_ROLE_KEY` (chỉ máy chủ).
Chạy: `cd kho && npm install && npm run dev`. Kiểm tra: `npx tsc --noEmit`, `npm run lint`, `npx vitest run`, `npm run build`.
Schema: `supabase/migrations/` (nền danh tính + migration Kho).
