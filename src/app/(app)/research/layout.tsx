import { PageHeader } from "@/components/page-header";
import { requirePermission, requireUserContext } from "@/lib/auth";

export default async function ResearchLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireUserContext();
  requirePermission(user, "research.view");
  return (
    <div className="page-stack research">
      <PageHeader title="Nghiên cứu khoa học" description="Sổ đề tài và sáng kiến: hội đồng đạo đức, tiến độ, nghiệm thu và công bố kết quả." icon="book-open" />
      {children}
    </div>
  );
}
