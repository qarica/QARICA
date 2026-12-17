// Khoá tài khoản ("Ngưng hoạt động" trong /admin/users).
//
// Lỗi phát hiện 16/12/2026: nút khoá chỉ đổi profiles.is_active=false, nên tài
// khoản chỉ bị ẩn khỏi danh sách - người đó vẫn đăng nhập và dùng app bình thường
// (đăng nhập, has_permission và RequestContext đều không xét is_active).
//
// Cách chặn, 3 lớp, cùng dựa trên một nguồn sự thật là profiles.is_active:
//   1. Đăng nhập (/api/auth/login): tài khoản đã khoá bị từ chối, phiên vừa tạo bị huỷ.
//   2. Phiên đang mở: requireUserContext / API kiểm tra is_active ở mỗi lần tải trang
//      hoặc gọi API -> đá ra màn hình đăng nhập ngay, không chờ hết hạn phiên.
//   3. Supabase Auth: khi khoá thì đặt ban_duration để không làm mới được phiên
//      (refresh token) kể cả khi gọi thẳng Supabase; mở khoá thì gỡ ("none").

export const ACCOUNT_LOCKED_MESSAGE = "Tài khoản đã bị khoá. Vui lòng liên hệ quản trị viên để được mở lại.";

// GoTrue nhận thời lượng kiểu Go. ~100 năm = khoá cho tới khi quản trị viên mở.
export const LOCK_BAN_DURATION = "876000h";
export const UNLOCK_BAN_DURATION = "none";

export const LOCKED_REDIRECT_PATH = "/auth/locked";

export class AccountLockedError extends Error {
  constructor() {
    super(ACCOUNT_LOCKED_MESSAGE);
    this.name = "AccountLockedError";
  }
}

export function isAccountLockedError(error: unknown): error is AccountLockedError {
  return error instanceof AccountLockedError || (error instanceof Error && error.name === "AccountLockedError");
}

type AuthErrorLike = { code?: string | null; message?: string | null } | null | undefined;

/** Supabase Auth trả lỗi "user_banned" khi tài khoản đang bị ban. */
export function isBannedAuthError(error: AuthErrorLike) {
  if (!error) return false;
  return error.code === "user_banned" || /banned/i.test(error.message ?? "");
}

/** Chỉ coi là đã khoá khi hồ sơ nói rõ is_active=false (thiếu cột/thiếu dòng không tự khoá). */
export function isProfileLocked(profile: { is_active?: boolean | null } | null | undefined) {
  return profile?.is_active === false;
}

type AuthAdminLike = {
  auth: {
    admin: {
      updateUserById: (
        uid: string,
        attributes: { ban_duration: string },
      ) => Promise<{ error: { message: string } | null }>;
    };
  };
};

/** Đồng bộ trạng thái khoá sang Supabase Auth. Gọi bằng admin (service role) client. */
export async function syncAuthLock(admin: AuthAdminLike, userId: string, isActive: boolean) {
  const { error } = await admin.auth.admin.updateUserById(userId, {
    ban_duration: isActive ? UNLOCK_BAN_DURATION : LOCK_BAN_DURATION,
  });
  return { error };
}
