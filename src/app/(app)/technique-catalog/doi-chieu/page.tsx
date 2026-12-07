import { redirect } from "next/navigation";

// Đã gộp vào tab "Dữ liệu nguồn & chuẩn hóa".
export default function Page() {
  redirect("/technique-catalog/du-lieu-nguon?step=doi-chieu");
}
