"use client";
// Phần dùng chung của màn hình Nghiệm thu NCKH/SKCT: gọi API, tải file, khung hộp thoại.

export const API = "/api/improvement/acceptance";

export async function call(url: string, method: string, body?: unknown) {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "Thao tác không thành công.");
  return json;
}

// Tải file từ API (Excel, Word); lỗi từ máy chủ hiện thành câu báo thay vì mở trang JSON.
export async function downloadFile(url: string, fallbackName: string) {
  const res = await fetch(url);
  if (!res.ok) { const j = await res.json().catch(() => ({})); throw new Error(j.error || "Không tải được file."); }
  const disp = res.headers.get("Content-Disposition") || "";
  const name = /filename="([^"]+)"/.exec(disp)?.[1] || fallbackName;
  const blob = await res.blob();
  const href = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = href; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

export function Modal({ title, wide, onClose, footer, children }: { title: string; wide?: boolean; onClose: () => void; footer: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={title}>
      <div className={`modal-card${wide ? " xl" : ""}`}>
        <div className="modal-head"><h2>{title}</h2><button type="button" className="button small tertiary" onClick={onClose} aria-label="Đóng">✕</button></div>
        <div className="modal-body">{children}</div>
        <div className="modal-footer">{footer}</div>
      </div>
    </div>
  );
}
