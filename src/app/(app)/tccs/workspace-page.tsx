import { redirect } from "next/navigation";
import { requireUserContext } from "@/lib/auth";
import { loadOtherSetLinks, loadTccsPublishedVersion, loadTccsRound, loadTccsRounds, tccsPerms } from "@/lib/tccs-workspace-data";
import { TccsWorkspace, type TccsView } from "@/components/tccs/tccs-workspace";
import "./tccs.css";

const VIEWS = new Set(["tieu-chi", "nguy-co", "xep-muc", "quy-tac", "quan-ly"]);
type SP = { view?: string; tc?: string; phan?: string };

/** Trang dùng chung cho /tccs và /tccs/[id]: nằm trong khung QARICA (menu chính, thanh trên, tài khoản), style UMC. */
export async function TccsWorkspacePage({ id, searchParams }: { id: string | null; searchParams: SP }) {
  const { user, organization } = await requireUserContext();
  const perms = tccsPerms(user);
  if (!perms.canView) redirect("/");
  const [rounds, version, otherSets] = await Promise.all([loadTccsRounds(), perms.canManage ? loadTccsPublishedVersion() : Promise.resolve(null), loadOtherSetLinks()]);
  if (!id) {
    // Vào thẳng kỳ đang chạy mới nhất; không có thì kỳ chưa hủy mới nhất; không có nữa thì màn trống để mở kỳ.
    const live = rounds.find((r) => !r.cancelled && r.status === "IN_PROGRESS") ?? rounds.find((r) => !r.cancelled);
    if (live) redirect(`/tccs/${live.id}`);
  }
  const round = id ? await loadTccsRound(user, id) : null;
  if (id && !round) redirect("/tccs");
  if (round && !round.isTccs) redirect(`/assessments/${round.id}`);
  const asked = VIEWS.has(String(searchParams.view)) ? String(searchParams.view) : "tieu-chi";
  // Tab "quan-ly" mở cho mọi người: người không quản lý thấy phần "Kỳ đánh giá" (đổi kỳ, nhập mã kỳ, liên kết), còn phần quản lý kỳ chỉ hiện khi có quyền.
  const view = asked as TccsView;
  const part = /^[A-Z]$/.test(String(searchParams.phan || "")) ? String(searchParams.phan) : "";
  const std = /^\d+(\.\d+){2}$/.test(String(searchParams.tc || "")) ? String(searchParams.tc) : "";
  const hospital = (organization?.name || "Bệnh viện").toUpperCase();
  // Phương án A: tiêu đề, chọn Bộ/Kỳ và thao tác kỳ nằm ngay trong màn (TccsWorkspace), 2 hàng, không chồng thêm tiêu đề trang.
  return <TccsWorkspace
    hospital={hospital} userName={user.fullName || user.email || "Người dùng"} userTitle={user.jobTitle || user.roleNames[0] || "Thành viên đoàn đánh giá"}
    perms={{ canAssess: perms.canAssess, canManage: perms.canManage, canReview: perms.canReview }}
    rounds={rounds} round={round ? { id: round.id, code: round.code, title: round.title, date: round.date, workflowStatus: round.workflowStatus, cancelled: round.cancelled, evidence: round.evidence, scopeNote: round.scopeNote } : null}
    items={round?.items ?? []} initialView={view} initialStd={std} initialPart={part} publishedVersion={version} departments={round?.departments ?? []} otherSets={otherSets} />;
}
