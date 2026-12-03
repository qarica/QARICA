import { describe, expect, it, vi } from "vitest";
import { notifyIncomingTaskAssigned } from "./incoming-task-notify";

function fakeAdmin(members: string[]) {
  const upsert = vi.fn(() => ({ select: async () => ({ data: [], error: null }) }));
  const admin = {
    from: (t: string) => t === "profiles"
      ? { select: () => ({ eq: () => ({ eq: () => ({ in: async () => ({ data: members.map((user_id) => ({ user_id })) }) }) }) }) }
      : { upsert },
  };
  return { admin, upsert };
}

describe("notifyIncomingTaskAssigned", () => {
  it("báo cho thành viên khoa + người chỉ định, trừ người giao", async () => {
    const { admin, upsert } = fakeAdmin(["u1", "u2", "actor"]);
    await notifyIncomingTaskAssigned({ admin, organizationId: "o", taskId: "t", title: "X", documentSummary: "CV", actorUserId: "actor", leadUserId: "u3", leadDepartmentId: "d" });
    const rows = (upsert.mock.calls[0] as unknown as [Array<{ recipient_user_id: string }>])[0];
    expect(rows.map((r) => r.recipient_user_id).sort()).toEqual(["u1", "u2", "u3"]);
  });
  it("không ném lỗi khi gửi thất bại", async () => {
    const admin = { from: () => { throw new Error("boom"); } };
    await expect(notifyIncomingTaskAssigned({ admin, organizationId: "o", taskId: "t", title: "X", documentSummary: "", actorUserId: "a", leadDepartmentId: "d" })).resolves.toMatchObject({ created: 0 });
  });
});
