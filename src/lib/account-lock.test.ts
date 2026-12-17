import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  ACCOUNT_LOCKED_MESSAGE,
  AccountLockedError,
  isBannedAuthError,
  isProfileLocked,
  LOCK_BAN_DURATION,
  syncAuthLock,
} from "./account-lock";

// Lỗi 16/12/2026: nút khoá trong /admin/users chỉ đặt profiles.is_active=false
// -> tài khoản bị ẩn khỏi danh sách nhưng vẫn đăng nhập và dùng app được.
// Các test dưới chạy mã thật của route/helper, chỉ giả lập Supabase.

const stub = vi.hoisted(() => ({ client: vi.fn(), admin: vi.fn(), apiPermission: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: stub.client }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: stub.admin }));

function profileQuery(result: { data: unknown; error: unknown }) {
  return { select: () => ({ eq: () => ({ maybeSingle: async () => result }) }) };
}

describe("helper khoá tài khoản", () => {
  it("khoá thì ban dài hạn trên Supabase Auth, mở khoá thì gỡ ban", async () => {
    const updateUserById = vi.fn(async () => ({ error: null }));
    const admin = { auth: { admin: { updateUserById } } };
    await syncAuthLock(admin, "u1", false);
    await syncAuthLock(admin, "u1", true);
    expect(updateUserById).toHaveBeenNthCalledWith(1, "u1", { ban_duration: LOCK_BAN_DURATION });
    expect(updateUserById).toHaveBeenNthCalledWith(2, "u1", { ban_duration: "none" });
    expect(LOCK_BAN_DURATION).toBe("876000h");
  });

  it("trả lỗi của Auth về cho route xử lý", async () => {
    const admin = { auth: { admin: { updateUserById: async () => ({ error: { message: "boom" } }) } } };
    expect((await syncAuthLock(admin, "u1", false)).error?.message).toBe("boom");
  });

  it("nhận diện tài khoản đã khoá chỉ khi is_active=false rõ ràng", () => {
    expect(isProfileLocked({ is_active: false })).toBe(true);
    expect(isProfileLocked({ is_active: true })).toBe(false);
    expect(isProfileLocked(null)).toBe(false);
    expect(isBannedAuthError({ code: "user_banned", message: "User is banned" })).toBe(true);
    expect(isBannedAuthError({ code: "invalid_credentials", message: "Invalid login credentials" })).toBe(false);
    expect(isBannedAuthError(null)).toBe(false);
  });
});

describe("POST /api/auth/login - tài khoản đã khoá không đăng nhập được", () => {
  let profile: { data: unknown; error: unknown };
  let signIn: { data: unknown; error: unknown };
  const signOut = vi.fn(async () => ({ error: null }));
  let attempt = 0;

  beforeEach(() => {
    vi.clearAllMocks();
    profile = { data: { is_active: true }, error: null };
    signIn = { data: { user: { id: "u1" }, session: { access_token: "t" } }, error: null };
    stub.client.mockImplementation(async () => ({
      auth: { signInWithPassword: async () => signIn, signOut },
      from: () => profileQuery(profile),
    }));
  });

  async function login() {
    const { POST } = await import("../app/api/auth/login/route");
    attempt += 1; // mỗi lần một tài khoản khác để không dính giới hạn số lần thử
    return POST(new Request("https://example.invalid/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ login: `nguoi.dung${attempt}`, password: "mat-khau-dung" }),
    }));
  }

  it("tài khoản đang hoạt động vẫn vào bình thường", async () => {
    const res = await login();
    expect(res.status).toBe(200);
    expect(signOut).not.toHaveBeenCalled();
  });

  it("đúng mật khẩu nhưng hồ sơ đã khoá: từ chối và huỷ phiên vừa tạo", async () => {
    profile = { data: { is_active: false }, error: null };
    const res = await login();
    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe(ACCOUNT_LOCKED_MESSAGE);
    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it("Supabase Auth báo đang bị ban: báo rõ là tài khoản bị khoá", async () => {
    signIn = { data: { user: null, session: null }, error: { status: 400, code: "user_banned", message: "User is banned" } };
    const res = await login();
    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe(ACCOUNT_LOCKED_MESSAGE);
  });

  it("không đọc được trạng thái hồ sơ: không cho vào (fail-closed)", async () => {
    profile = { data: null, error: { message: "db down" } };
    const res = await login();
    expect(res.status).toBe(500);
    expect(signOut).toHaveBeenCalledTimes(1);
  });
});

describe("phiên đang mở của tài khoản vừa bị khoá", () => {
  beforeEach(() => vi.clearAllMocks());

  it("API trả 403 ACCOUNT_LOCKED thay vì chờ hết hạn phiên", async () => {
    stub.client.mockImplementation(async () => ({
      auth: { getUser: async () => ({ data: { user: { id: "u1" } }, error: null }) },
      from: () => profileQuery({ data: { is_active: false }, error: null }),
    }));
    const { requireApiUser } = await import("./api-auth");
    const result = await requireApiUser();
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.response.status).toBe(403);
      expect((await result.response.json()).code).toBe("ACCOUNT_LOCKED");
    }
  });

  it("tải ngữ cảnh trang ném AccountLockedError, và requireUserContext đưa về /auth/locked", async () => {
    const { loadRequestContext } = await import("./request-context");
    const chain = (table: string) => {
      const result = table === "profiles"
        ? { data: { user_id: "u1", organization_id: "o1", primary_department_id: null, is_active: false }, error: null }
        : { data: [], error: null };
      const builder: any = {
        select: () => builder, eq: () => builder, in: () => builder,
        maybeSingle: async () => result,
        then: (resolve: (v: unknown) => unknown) => resolve(result),
      };
      return builder;
    };
    await expect(loadRequestContext({ from: chain } as any, "u1")).rejects.toBeInstanceOf(AccountLockedError);

    const auth = readFileSync("src/lib/auth.ts", "utf8");
    expect(auth).toContain("isAccountLockedError(error)");
    expect(auth).toContain("redirect(LOCKED_REDIRECT_PATH)");
    const lockedRoute = readFileSync("src/app/auth/locked/route.ts", "utf8");
    expect(lockedRoute).toContain('signOut({ scope: "local" })');
    expect(lockedRoute).toContain('url.searchParams.set("locked", "1")');
  });
});

describe("PATCH /api/admin/users/[id] - nút khoá chặn đăng nhập thật", () => {
  let targetActive: boolean;
  let banError: { message: string } | null;
  const updateUserById = vi.fn(async () => ({ error: banError }));
  const profileUpdates: unknown[] = [];

  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    profileUpdates.length = 0;
    targetActive = true;
    banError = null;
    vi.doMock("@/lib/api-auth", () => ({
      requireApiPermission: async () => ({
        ok: true,
        user: { id: "admin1" },
        supabase: {
          from: () => ({
            select: () => ({
              eq: (_: string, id: string) => ({
                maybeSingle: async () => ({
                  data: { user_id: id, organization_id: "o1", is_active: id === "admin1" ? true : targetActive },
                  error: null,
                }),
              }),
            }),
          }),
        },
      }),
    }));
    stub.admin.mockReturnValue({
      rpc: async () => ({ data: { ok: true }, error: null }),
      auth: { admin: { updateUserById } },
      from: (table: string) => ({
        update: (values: unknown) => ({ eq: async () => { if (table === "profiles") profileUpdates.push(values); return { error: null }; } }),
        insert: async () => ({ error: null }),
      }),
    });
  });

  async function save(isActive: boolean) {
    const { PATCH } = await import("../app/api/admin/users/[id]/route");
    return PATCH(
      new Request("https://example.invalid", {
        method: "PATCH",
        body: JSON.stringify({ full_name: "Người dùng", role_ids: ["r1"], scope_mode: "HOSPITAL", is_active: isActive }),
      }),
      { params: Promise.resolve({ id: "u1" }) },
    );
  }

  it("bấm khoá: ban trên Supabase Auth rồi mới đổi cờ hồ sơ", async () => {
    const res = await save(false);
    expect(res.status).toBe(200);
    expect(updateUserById).toHaveBeenCalledWith("u1", { ban_duration: LOCK_BAN_DURATION });
    expect(profileUpdates).toEqual([{ is_active: false }]);
  });

  it("mở khoá tài khoản đang khoá: gỡ ban", async () => {
    targetActive = false;
    const res = await save(true);
    expect(res.status).toBe(200);
    expect(updateUserById).toHaveBeenCalledWith("u1", { ban_duration: "none" });
    expect(profileUpdates).toEqual([{ is_active: true }]);
  });

  it("lưu thông thường tài khoản đang hoạt động: không gọi Auth admin", async () => {
    const res = await save(true);
    expect(res.status).toBe(200);
    expect(updateUserById).not.toHaveBeenCalled();
  });

  it("không ban được thì báo lỗi, không đổi cờ hồ sơ", async () => {
    banError = { message: "auth down" };
    const res = await save(false);
    expect(res.status).toBe(500);
    expect((await res.json()).error).toContain("chưa khoá đăng nhập được");
    expect(profileUpdates).toEqual([]);
  });
});
