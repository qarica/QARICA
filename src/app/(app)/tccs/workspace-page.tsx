import { redirect } from "next/navigation";
import { requireUserContext } from "@/lib/auth";
import { loadOtherSetLinks, loadTccsPublishedVersion, loadTccsRound, loadTccsRounds, tccsPerms } from "@/lib/tccs-workspace-data";
import { TccsWorkspace, type TccsView } from "@/components/tccs/tccs-workspace";
import { SetWorkspace } from "@/components/tccs/set-workspace";
import { loadSetPublishedVersion, loadSetRound, loadSetRounds } from "@/lib/set-workspace-data";
import type { SetDef } from "@/lib/set-workspace";
import { packTccsItems } from "@/lib/tccs-workspace";
import "./tccs.css";

const VIEWS = new Set(["tieu-chi", "nguy-co", "xep-muc", "quy-tac", "quan-ly"]);
type SP = { view?: string; tc?: string; phan?: string };

/** Trang dùng chung cho /tccs và /tccs/[id]: nằm trong khung QARICA (menu chính, thanh trên, tài khoản), style UMC. */
export async function TccsWorkspacePage({ id, searchParams }: { id: string | null; searchParams: SP }) {
  const { user, organization } = await requireUserContext();
  const perms = tccsPerms(user);
  if (!perms.canView) redirect("/");
  // Nạp kỳ đang mở song song với danh sách kỳ / bộ khác (trước đây chờ xong danh sách mới nạp kỳ).
  const roundsP = loadTccsRounds();
  // Mở từ menu (/tccs): hiện thẳng kỳ đang chạy mới nhất ngay tại đây, không chuyển hướng sang /tccs/<kỳ>
  // (trước đây trình duyệt phải gọi máy chủ 2 lượt nối nhau). Không có kỳ chạy thì kỳ chưa hủy mới nhất; không có nữa thì màn trống để mở kỳ.
  const roundP = id ? loadTccsRound(user, id) : roundsP.then((rs) => {
    const live = rs.find((r) => !r.cancelled && r.status === "IN_PROGRESS") ?? rs.find((r) => !r.cancelled);
    return live ? loadTccsRound(user, live.id) : null;
  });
  const [rounds, version, otherSets, round] = await Promise.all([roundsP, perms.canManage ? loadTccsPublishedVersion() : Promise.resolve(null), loadOtherSetLinks(), roundP]);
  if (id && !round) redirect("/tccs");
  if (round && !round.isTccs) {
    // Bộ khác (83 TC, 2.0, 48 TC, KSNK): cùng khung màn chấm; bộ ngoài danh sách vẫn về Hồ sơ kỳ.
    const other = await loadSetRound(user, round.id);
    if (!other) redirect(`/assessments/${round.id}`);
    return <SetPage set={other.set} perms={perms} round={other} />;
  }
  const asked = VIEWS.has(String(searchParams.view)) ? String(searchParams.view) : "tieu-chi";
  // Tab "quan-ly" mở cho mọi người: người không quản lý thấy phần "Kỳ đánh giá" (đổi kỳ, nhập mã kỳ, liên kết), còn phần quản lý kỳ chỉ hiện khi có quyền.
  const view = asked as TccsView;
  const part = /^[A-Z]$/.test(String(searchParams.phan || "")) ? String(searchParams.phan) : "";
  const std = /^\d+(\.\d+){2}$/.test(String(searchParams.tc || "")) ? String(searchParams.tc) : "";
  // Gói gọn trước khi gửi xuống trình duyệt: chỉ phần cần cho số tổng; tên tiêu chí, ghi chú, gợi ý tải khi bấm Chấm điểm.
  const packed = packTccsItems(round?.items ?? []);
  const hospital = (organization?.name || "Bệnh viện").toUpperCase();
  // Phương án A: tiêu đề, chọn Bộ/Kỳ và thao tác kỳ nằm ngay trong màn (TccsWorkspace), 2 hàng, không chồng thêm tiêu đề trang.
  return <TccsWorkspace
    hospital={hospital} userName={user.fullName || user.email || "Người dùng"} userTitle={user.jobTitle || user.roleNames[0] || "Thành viên đoàn đánh giá"}
    perms={{ canAssess: perms.canAssess, canManage: perms.canManage, canReview: perms.canReview }}
    rounds={rounds} round={round ? { id: round.id, code: round.code, title: round.title, date: round.date, workflowStatus: round.workflowStatus, cancelled: round.cancelled, evidence: round.evidence, scopeNote: round.scopeNote } : null}
    items={packed.items} stdMeta={packed.meta} deptNames={packed.deptNames} initialView={view} initialStd={std} initialPart={part} publishedVersion={version} departments={round?.departments ?? []} otherSets={otherSets} />;
}

/** Màn chấm của một bộ ngoài TCCS: có kỳ thì chấm kỳ đó, không có kỳ thì màn Kỳ đánh giá để chọn / mở kỳ. */
export async function SetPage({ set, perms, round }: { set: SetDef; perms: ReturnType<typeof tccsPerms>; round: Awaited<ReturnType<typeof loadSetRound>> }) {
  const [rounds, version] = await Promise.all([loadSetRounds(set.code), perms.canManage ? loadSetPublishedVersion(set.code) : Promise.resolve(null)]);
  return <SetWorkspace set={set} perms={{ canAssess: perms.canAssess, canManage: perms.canManage, canReview: perms.canReview }} rounds={rounds}
    round={round ? { id: round.id, code: round.code, title: round.title, date: round.date, workflowStatus: round.workflowStatus, cancelled: round.cancelled, scopeNote: round.scopeNote } : null}
    items={round?.items ?? []} publishedVersion={version} />;
}
