import { redirect } from "next/navigation";

// Tiếp đoàn đã gộp vào tab "Đoàn ngoài" (/external-assessments?view=inspection); giữ URL cũ cho liên kết/thông báo đã gửi.
export default async function InspectionsPage({ searchParams }: { searchParams: Promise<{ attention?: string }> }) {
  const { attention } = await searchParams;
  redirect(`/external-assessments?view=inspection${attention ? `&attention=${encodeURIComponent(attention)}` : ""}`);
}
