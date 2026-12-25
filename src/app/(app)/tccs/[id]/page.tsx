import { TccsWorkspacePage } from "../workspace-page";

export const dynamic = "force-dynamic";
export const metadata = { title: "TCCS 01:2026/BYT — Đánh giá chất lượng bệnh viện" };

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ view?: string; tc?: string; phan?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  return <TccsWorkspacePage id={id} searchParams={sp} />;
}
