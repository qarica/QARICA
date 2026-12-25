import { redirect } from "next/navigation";

// Lối vào từ menu QARICA: mở không gian đánh giá TCCS 01:2026 toàn màn hình (/tccs).
export default function Page() {
  redirect("/tccs");
}
