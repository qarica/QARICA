import { TccsWorkspacePage } from "./workspace-page";

export const dynamic = "force-dynamic";
export const metadata = { title: "TCCS 01:2026/BYT — Đánh giá chất lượng bệnh viện" };

export default async function Page({ searchParams }: { searchParams: Promise<{ view?: string; tc?: string; phan?: string }> }) {
  return <TccsWorkspacePage id={null} searchParams={await searchParams} />;
}
