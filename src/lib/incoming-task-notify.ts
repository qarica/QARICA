type AdminClient = any;

// Thông báo khi giao việc từ công văn đến: người chủ trì/phối hợp được chỉ định
// và mọi thành viên (khoa chính) của khoa/phòng chủ trì + phối hợp. Best-effort:
// lỗi thông báo không được làm hỏng việc giao việc đã lưu.
export async function notifyIncomingTaskAssigned(input: {
  admin: AdminClient;
  organizationId: string;
  taskId: string;
  title: string;
  documentSummary: string;
  actorUserId: string;
  leadUserId?: string | null;
  collaboratingUserIds?: string[];
  leadDepartmentId?: string | null;
  collaboratingDepartmentIds?: string[];
  dueDate?: string | null;
}) {
  try {
    const departmentIds = Array.from(new Set([input.leadDepartmentId, ...(input.collaboratingDepartmentIds || [])].filter(Boolean))) as string[];
    const recipients = new Set<string>([input.leadUserId || "", ...(input.collaboratingUserIds || [])].filter(Boolean));
    if (departmentIds.length) {
      const { data } = await input.admin
        .from("profiles")
        .select("user_id")
        .eq("organization_id", input.organizationId)
        .eq("is_active", true)
        .in("primary_department_id", departmentIds);
      for (const row of data || []) if (row.user_id) recipients.add(row.user_id);
    }
    recipients.delete(input.actorUserId);
    if (!recipients.size) return { created: 0 };
    const due = input.dueDate ? ` · Hạn ${input.dueDate.split("-").reverse().join("/")}` : "";
    const rows = [...recipients].map((userId) => ({
      recipient_user_id: userId,
      notification_type: "INCOMING_DOCUMENT_TASK",
      priority: "HIGH",
      title: "Công việc mới từ công văn đến",
      message: `${input.title} · ${input.documentSummary}${due}`.slice(0, 500),
      target_route: "/tasks",
      notification_event_key: `incoming-task:${input.taskId}`,
      is_read: false,
    }));
    const { data, error } = await input.admin
      .from("notifications")
      .upsert(rows, { onConflict: "recipient_user_id,notification_event_key", ignoreDuplicates: true })
      .select("id");
    return { created: data?.length || 0, error: error?.message };
  } catch (e) {
    return { created: 0, error: e instanceof Error ? e.message : "notify-failed" };
  }
}
