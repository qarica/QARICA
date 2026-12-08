"use client";
import { useEffect, useState } from "react";
import type { InternalAuditType } from "@/lib/internal-audit-types";

export type SuggestedDocument = {
  id: string;
  title: string;
  document_code: string | null;
  document_type: string;
  version_label: string | null;
  template_count: number;
};

const DOCUMENT_TYPE_TEXT: Record<string, string> = {
  CLINICAL_PROTOCOL: "Phác đồ điều trị",
  CLINICAL_GUIDELINE: "Hướng dẫn chẩn đoán và điều trị",
  CLINICAL_PROCEDURE: "Quy trình kỹ thuật",
  NURSING: "Quy trình kỹ thuật chăm sóc",
};

// Ô tìm + gợi ý văn bản đã ban hành trong Thư viện. Dùng ở màn tạo bảng kiểm (gợi ý theo tên đang gõ)
// và ở phiếu kiểm (chọn văn bản cần giám sát).
export function HsbaDocumentPicker({
  auditType,
  seedQuery = "",
  label = "Văn bản liên quan trong Thư viện",
  onPick,
}: {
  auditType: InternalAuditType;
  seedQuery?: string;
  label?: string;
  onPick: (doc: SuggestedDocument) => void;
}) {
  const [query, setQuery] = useState(seedQuery);
  const [docs, setDocs] = useState<SuggestedDocument[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setQuery(seedQuery);
  }, [seedQuery]);

  useEffect(() => {
    let cancelled = false;
    const handle = setTimeout(() => {
      setLoading(true);
      setError("");
      fetch(`/api/hsba-audit/document-suggestions?audit_type=${auditType}&q=${encodeURIComponent(query.trim())}`)
        .then((r) => r.json())
        .then((res) => {
          if (cancelled) return;
          if (!res.ok) throw new Error(res.error || "Không tải được gợi ý văn bản.");
          setDocs(res.documents || []);
        })
        .catch((e) => {
          if (!cancelled) setError(e instanceof Error ? e.message : "Có lỗi xảy ra.");
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(handle);
    };
  }, [auditType, query]);

  return (
    <div className="hsba-doc-picker">
      <label className="hsba-doc-picker-label">
        <span>{label}</span>
        <input className="input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Gõ tên hoặc mã văn bản để tìm..." aria-label={label} />
      </label>
      {error ? <div className="alert error">{error}</div> : null}
      <ul className="hsba-doc-picker-list">
        {docs.map((doc) => (
          <li key={doc.id}>
            <button type="button" className="hsba-doc-picker-item" onClick={() => onPick(doc)}>
              <strong>{doc.title}</strong>
              <span className="muted">
                {[doc.document_code, DOCUMENT_TYPE_TEXT[doc.document_type], doc.version_label ? `Bản ${doc.version_label}` : null].filter(Boolean).join(" · ")}
                {doc.template_count ? ` · đã có ${doc.template_count} bảng kiểm` : " · chưa có bảng kiểm"}
              </span>
            </button>
          </li>
        ))}
        {!loading && !docs.length && !error ? <li className="empty-state compact">Không có văn bản ban hành phù hợp.</li> : null}
        {loading ? <li className="muted">Đang tìm...</li> : null}
      </ul>
    </div>
  );
}
