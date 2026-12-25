"use client";

import Image from "next/image";
import { FormEvent, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Icon } from "@/components/icon";
import { ACCOUNT_LOCKED_MESSAGE } from "@/lib/account-lock";

export function LoginForm() {
  const router = useRouter();
  const search = useSearchParams();
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(search.get("locked") ? ACCOUNT_LOCKED_MESSAGE : "");

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ login, password }),
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok || !payload?.ok) {
        setError(
          payload?.error ||
            "Tài khoản hoặc mật khẩu không đúng, hoặc tài khoản chưa được kích hoạt.",
        );
        setLoading(false);
        return;
      }

      router.replace(search.get("next") || "/dashboard");
      router.refresh();
    } catch {
      setError("Không thể kết nối máy chủ đăng nhập. Vui lòng thử lại.");
      setLoading(false);
    }
  }

  return (
    <form className="login-card" onSubmit={submit}>
      <div className="login-card-header">
        <Image src="/brand/qarica-koi-animated.svg" alt="" width={56} height={56} unoptimized aria-hidden="true" />
        <div>
          <strong>QARICA</strong>
          <span>QUALITY · RISK · INCIDENT · COMPLIANCE</span>
        </div>
      </div>

      <div>
        <h2>Đăng nhập hệ thống</h2>
        <p className="muted">
          Sử dụng tài khoản và mật khẩu do quản trị viên cấp để truy cập QARICA.
        </p>
      </div>

      <label>
        <span>Tài khoản</span>
        <div className="login-input-icon">
          <Icon name="user" size={16} />
          <input
            type="text"
            value={login}
            onChange={(e) => setLogin(e.target.value)}
            placeholder="Ví dụ: ten.nguoidung hoặc qarica01"
            autoComplete="username"
            required
          />
        </div>
      </label>

      <label>
        <span>Mật khẩu</span>
        <div className="password-wrap login-input-icon">
          <Icon name="lock" size={16} />
          <input
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••••••"
            autoComplete="current-password"
            required
          />
          <button
            type="button"
            className="icon-button ghost"
            onClick={() => setShowPassword((v) => !v)}
            aria-label="Hiện/ẩn mật khẩu"
          >
            {showPassword ? <Icon name="eye-off" size={18} /> : <Icon name="eye" size={18} />}
          </button>
        </div>
      </label>

      <div className="login-remember-row">
        <label className="inline-check"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Ghi nhớ đăng nhập</label>
        <a className="login-forgot" href="#">Quên mật khẩu?</a>
      </div>

      {error ? <div className="alert error">{error}</div> : null}

      <button className="button primary wide" type="submit" disabled={loading}>
        {loading ? (
          <>
            <Icon name="loader-circle" className="spin" size={18} /> Đang đăng nhập...
          </>
        ) : (
          <>Đăng nhập <Icon name="arrow-right" size={17} /></>
        )}
      </button>

      <p className="tiny muted center">
        Dữ liệu truy cập được kiểm soát theo vai trò, quyền và phạm vi được&nbsp;phân&nbsp;công.<br />
        © 2026 Trần Trường Vinh · QARICA. All rights reserved.
      </p>
    </form>
  );
}
