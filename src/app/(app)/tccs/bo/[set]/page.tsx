import { notFound, redirect } from "next/navigation";
import { requireUserContext } from "@/lib/auth";
import { tccsPerms } from "@/lib/tccs-workspace-data";
import { setBySlug } from "@/lib/set-workspace";
import { loadSetRounds } from "@/lib/set-workspace-data";
import { SetPage } from "../../workspace-page";
import "../../tccs.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Đánh giá & Kiểm tra" };

/** Nút chọn bộ: vào thẳng kỳ đang chạy mới nhất của bộ; không có thì kỳ chưa hủy mới nhất; không có nữa thì màn Kỳ đánh giá. */
export default async function Page({ params }: { params: Promise<{ set: string }> }) {
  const { set: slug } = await params;
  const set = setBySlug(slug);
  if (!set) notFound();
  const { user } = await requireUserContext();
  const perms = tccsPerms(user);
  if (!perms.canView) redirect("/");
  const rounds = await loadSetRounds(set.code);
  const live = rounds.find((r) => !r.cancelled && r.status === "IN_PROGRESS") ?? rounds.find((r) => !r.cancelled);
  if (live) redirect(`/tccs/${live.id}`);
  return <SetPage set={set} perms={perms} round={null} />;
}
