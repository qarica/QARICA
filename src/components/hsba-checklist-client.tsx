"use client";
import { useEffect, useState } from "react";
import type { InternalAuditType } from "@/lib/internal-audit-types";
import { HsbaChecklistImportClient } from "@/components/hsba-checklist-import-client";
import { HsbaDocumentPicker } from "@/components/hsba-document-picker";
import { auditTypeUsesDocument } from "@/lib/hsba-document-link";
import { BYT_QTKT_BADGE, qtktCriteria } from "@/lib/qtkt-criteria";
import type { QtktSummary } from "@/lib/technique-qtkt-summary";
import { CHECKLIST_VERSION_STATUS_LABEL, type ChecklistLinkedDocument, type ChecklistTemplateSummary } from "@/lib/hsba-checklist-template-types";

type Item = { id: string; content: string; category: string | null; sort_order: number; is_active: boolean; group_id: string | null; create_finding_on_partial: boolean };
type Group = { id: string; name: string; sort_order: number; is_active: boolean };

export function HsbaChecklistClient({ auditType, canManage }: { auditType: InternalAuditType; canManage: boolean }) {
  const [templates, setTemplates] = useState<ChecklistTemplateSummary[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState(true);
  const [templatesError, setTemplatesError] = useState<string | null>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [newTemplateName, setNewTemplateName] = useState("");
  const [newTemplateDescription, setNewTemplateDescription] = useState("");
  const [creatingTemplate, setCreatingTemplate] = useState(false);
  const [newTemplateDocument, setNewTemplateDocument] = useState<ChecklistLinkedDocument | null>(null);
  const [changingDocument, setChangingDocument] = useState(false);
  const usesDocument = auditTypeUsesDocument(auditType);
  const [templateBusy, setTemplateBusy] = useState(false);

  const [items, setItems] = useState<Item[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [newGroupName, setNewGroupName] = useState("");
  const [loadingItems, setLoadingItems] = useState(false);
  const [itemsError, setItemsError] = useState<string | null>(null);
  const [newContent, setNewContent] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [declaring, setDeclaring] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [orderDrafts, setOrderDrafts] = useState<Record<string, string>>({});

  const selectedTemplate = templates.find((t) => t.id === selectedTemplateId) || null;
  const activeVersion = selectedTemplate?.draft_version || selectedTemplate?.published_version || null;
  const canEditItems = canManage && activeVersion?.status === "DRAFT";

  async function loadTemplates(opts?: { silent?: boolean; keepSelection?: boolean }) {
    if (!opts?.silent) setLoadingTemplates(true);
    setTemplatesError(null);
    try {
      const res = await fetch(`/api/hsba-audit/checklist-templates?audit_type=${auditType}`).then((r) => r.json());
      if (!res.ok) throw new Error(res.error || "Không tải được danh sách mẫu bảng kiểm.");
      const list: ChecklistTemplateSummary[] = res.templates || [];
      setTemplates(list);
      if (!opts?.keepSelection) {
        setSelectedTemplateId((prev) => (prev && list.some((t) => t.id === prev) ? prev : list[0]?.id || null));
      }
    } catch (e) {
      setTemplatesError(e instanceof Error ? e.message : "Có lỗi xảy ra.");
    } finally {
      if (!opts?.silent) setLoadingTemplates(false);
    }
  }

  useEffect(() => {
    loadTemplates();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auditType]);

  async function loadItems(versionId: string, opts?: { silent?: boolean }) {
    if (!opts?.silent) setLoadingItems(true);
    setItemsError(null);
    try {
      const res = await fetch(`/api/hsba-audit/checklist-items?checklist_version_id=${versionId}`).then((r) => r.json());
      if (!res.ok) throw new Error(res.error || "Không tải được tiêu chí.");
      setItems(res.items || []);
      setGroups(res.groups || []);
    } catch (e) {
      setItemsError(e instanceof Error ? e.message : "Có lỗi xảy ra.");
    } finally {
      if (!opts?.silent) setLoadingItems(false);
    }
  }

  useEffect(() => {
    if (activeVersion?.id) loadItems(activeVersion.id);
    else setItems([]);
  }, [activeVersion?.id]);

  async function createTemplate(e: React.FormEvent) {
    e.preventDefault();
    const name = newTemplateName.trim();
    if (!name) return;
    setCreatingTemplate(true);
    try {
      const res = await fetch("/api/hsba-audit/checklist-templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audit_type: auditType, name, description: newTemplateDescription.trim() || null, document_publication_id: newTemplateDocument?.id || null }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Không tạo được mẫu bảng kiểm.");
      setNewTemplateName("");
      setNewTemplateDescription("");
      setNewTemplateDocument(null);
      setSelectedTemplateId(json.template.id);
      await loadTemplates({ silent: true, keepSelection: true });
    } catch (e) {
      window.alert(e instanceof Error ? e.message : "Có lỗi xảy ra.");
    } finally {
      setCreatingTemplate(false);
    }
  }

  async function linkDocument(documentId: string | null) {
    if (!selectedTemplate) return;
    setTemplateBusy(true);
    try {
      const res = await fetch(`/api/hsba-audit/checklist-templates/${selectedTemplate.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ document_publication_id: documentId }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Không cập nhật được văn bản liên quan.");
      setChangingDocument(false);
      await loadTemplates({ silent: true, keepSelection: true });
    } catch (e) {
      window.alert(e instanceof Error ? e.message : "Có lỗi xảy ra.");
    } finally {
      setTemplateBusy(false);
    }
  }

  async function ackDocument() {
    if (!selectedTemplate) return;
    setTemplateBusy(true);
    try {
      const res = await fetch(`/api/hsba-audit/checklist-templates/${selectedTemplate.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ack_document_version: true }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Không ghi nhận được việc rà lại.");
      await loadTemplates({ silent: true, keepSelection: true });
    } catch (e) {
      window.alert(e instanceof Error ? e.message : "Có lỗi xảy ra.");
    } finally {
      setTemplateBusy(false);
    }
  }

  async function cloneVersion() {
    if (!selectedTemplate) return;
    setTemplateBusy(true);
    try {
      const res = await fetch(`/api/hsba-audit/checklist-templates/${selectedTemplate.id}/versions`, { method: "POST" });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Không tạo được phiên bản nháp mới.");
      await loadTemplates({ silent: true, keepSelection: true });
    } catch (e) {
      window.alert(e instanceof Error ? e.message : "Có lỗi xảy ra.");
    } finally {
      setTemplateBusy(false);
    }
  }

  async function publishVersion() {
    if (!selectedTemplate || !activeVersion) return;
    if (!window.confirm(`Phát hành phiên bản ${activeVersion.version_no}? Lượt kiểm tra mới sẽ dùng phiên bản này.`)) return;
    setTemplateBusy(true);
    try {
      const res = await fetch(`/api/hsba-audit/checklist-templates/${selectedTemplate.id}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ version_id: activeVersion.id }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Không phát hành được phiên bản.");
      await loadTemplates({ silent: true, keepSelection: true });
    } catch (e) {
      window.alert(e instanceof Error ? e.message : "Có lỗi xảy ra.");
    } finally {
      setTemplateBusy(false);
    }
  }

  async function declare(e: React.FormEvent) {
    e.preventDefault();
    const content = newContent.trim();
    if (!content || !activeVersion) return;
    setDeclaring(true);
    try {
      const res = await fetch("/api/hsba-audit/checklist-items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, category: newCategory.trim() || null, group_id: null, create_finding_on_partial: false, checklist_version_id: activeVersion.id }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Không thêm được tiêu chí.");
      setNewContent("");
      setNewCategory("");
      await loadItems(activeVersion.id, { silent: true });
      await loadTemplates({ silent: true, keepSelection: true });
    } catch (e) {
      window.alert(e instanceof Error ? e.message : "Có lỗi xảy ra.");
    } finally {
      setDeclaring(false);
    }
  }

  async function createGroup() {
    if (!activeVersion || !newGroupName.trim()) return;
    const res = await fetch("/api/hsba-audit/checklist-groups", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ checklist_version_id: activeVersion.id, name: newGroupName.trim() }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.ok) return window.alert(json.error || "Không tạo được nhóm.");
    setNewGroupName("");
    await loadItems(activeVersion.id, { silent: true });
  }

  async function removeGroup(group: Group) {
    if (!activeVersion || !window.confirm(`Xoá nhóm "${group.name}"?`)) return;
    const res = await fetch(`/api/hsba-audit/checklist-groups/${group.id}`, { method: "DELETE" });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.ok) return window.alert(json.error || "Không xoá được nhóm.");
    await loadItems(activeVersion.id, { silent: true });
  }

  async function patch(item: Item, body: Record<string, unknown>, onSuccess?: () => void) {
    if (!activeVersion) return;
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/hsba-audit/checklist-items/${item.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Không cập nhật được tiêu chí.");
      onSuccess?.();
      await loadItems(activeVersion.id, { silent: true });
      await loadTemplates({ silent: true, keepSelection: true });
    } catch (e) {
      window.alert(e instanceof Error ? e.message : "Có lỗi xảy ra.");
    } finally {
      setBusyId(null);
    }
  }

  function startEdit(item: Item) {
    setEditingId(item.id);
    setEditContent(item.content);
  }
  async function saveEdit(item: Item) {
    const content = editContent.trim();
    if (!content) {
      window.alert("Nội dung tiêu chí không được để trống.");
      return;
    }
    await patch(item, { content }, () => setEditingId(null));
  }

  async function toggleActive(item: Item) {
    await patch(item, { is_active: !item.is_active });
  }

  async function remove(item: Item) {
    if (!activeVersion) return;
    if (!window.confirm(`Xoá tiêu chí "${item.content}"? Không thể hoàn tác.`)) return;
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/hsba-audit/checklist-items/${item.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Không xoá được tiêu chí.");
      await loadItems(activeVersion.id, { silent: true });
      await loadTemplates({ silent: true, keepSelection: true });
    } catch (e) {
      window.alert(e instanceof Error ? e.message : "Có lỗi xảy ra.");
    } finally {
      setBusyId(null);
    }
  }

  if (loadingTemplates) return <div className="empty-state">Đang tải...</div>;
  if (templatesError) return <div className="alert error">Không tải được dữ liệu: {templatesError}</div>;

  return (
    <div className="panel hsba-checklist-manager" style={{ display: "flex", flexDirection: "column", gap: 12, padding: 12 }}>
      {canManage ? (
        <div className="hsba-tpl-tools">
          <details className="hsba-tpl-details hsba-import-details">
            <summary>Import bảng kiểm từ Excel</summary>
            <HsbaChecklistImportClient key={auditType} auditType={auditType} templates={templates} onImported={async (id) => {
              await loadTemplates({ silent: true, keepSelection: true });
              setSelectedTemplateId(id);
              const current = templates.find(t => t.id === id)?.draft_version?.id;
              if (current) await loadItems(current, { silent: true });
            }} />
          </details>
          <details className="hsba-tpl-details">
            <summary>+ Tạo mẫu mới{usesDocument ? " (gợi ý văn bản liên quan)" : ""}</summary>
            <form onSubmit={createTemplate} style={{ display: "flex", flexDirection: "column", gap: 8, maxWidth: 640 }}>
              <input value={newTemplateName} onChange={(e) => setNewTemplateName(e.target.value)} placeholder="Tên mẫu bảng kiểm mới..." />
              <input value={newTemplateDescription} onChange={(e) => setNewTemplateDescription(e.target.value)} placeholder="Mô tả (tùy chọn)" />
              {usesDocument ? (
                newTemplateDocument ? (
                  <div className="hsba-doc-linked">
                    <span><strong>Văn bản:</strong> {newTemplateDocument.title}</span>
                    <button type="button" className="button tertiary small" onClick={() => setNewTemplateDocument(null)}>Gỡ</button>
                  </div>
                ) : newTemplateName.trim().length >= 3 ? (
                  <HsbaDocumentPicker
                    auditType={auditType}
                    seedQuery={newTemplateName}
                    label="Gợi ý văn bản liên quan"
                    onPick={(doc) => setNewTemplateDocument({ id: doc.id, title: doc.title, document_code: doc.document_code, version_label: doc.version_label })}
                  />
                ) : null
              ) : null}
              <button type="submit" className="button secondary small" disabled={creatingTemplate || !newTemplateName.trim()}>
                {creatingTemplate ? "Đang tạo..." : "+ Tạo mẫu mới"}
              </button>
            </form>
          </details>
        </div>
      ) : null}

      <div className="hsba-tpl-grid" aria-label="Mẫu bảng kiểm">
        {templates.map((t) => (
          <button key={t.id} type="button" onClick={() => setSelectedTemplateId(t.id)} className={`hsba-tpl-card${t.id === selectedTemplateId ? " is-selected" : ""}`} aria-pressed={t.id === selectedTemplateId}>
            <span className="hsba-tpl-info">
              <strong>{t.name}</strong>
              {t.document ? <span className="muted">Văn bản: {t.document.title}</span> : null}
              {bytRefsOf(t).length ? <span className="muted">Căn cứ: {bytRefsOf(t).join("; ")}</span> : null}
            </span>
            <span className="hsba-tpl-meta">
              <span className={`status-badge ${t.published_version ? "success" : "muted"}`}>{t.published_version ? `Đã phát hành v${t.published_version.version_no}` : "Chưa phát hành"}</span>
              {bytRefsOf(t).length ? <span className="status-badge info" title="Tiêu chí lấy từ quy trình kỹ thuật của Bộ Y tế">{BYT_QTKT_BADGE}</span> : null}
              {t.draft_version && t.published_version ? <span className="status-badge muted">Có bản nháp</span> : null}
              {!t.is_active ? <span className="status-badge muted">Ngừng dùng</span> : null}
              {t.document_review_needed ? <span className="status-badge warning">Cần rà lại</span> : null}
              <span className="muted">{(t.draft_version || t.published_version)?.item_count ?? 0} tiêu chí</span>
            </span>
          </button>
        ))}
        {!templates.length ? <div className="empty-state compact">Chưa có mẫu bảng kiểm nào.{canManage ? " Import Excel hoặc tạo mẫu mới." : ""}</div> : null}
      </div>

      <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 100%", minWidth: 0 }}>
          {!selectedTemplate ? (
            templates.length ? <div className="empty-state">Chọn một mẫu bảng kiểm để xem/sửa tiêu chí.</div> : null
          ) : (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
                <strong>{selectedTemplate.name}</strong>
                {activeVersion ? (
                  <span className={`status-badge ${activeVersion.status === "PUBLISHED" ? "success" : "muted"}`}>
                    Phiên bản {activeVersion.version_no} - {CHECKLIST_VERSION_STATUS_LABEL[activeVersion.status]}
                  </span>
                ) : (
                  <span className="status-badge muted">Chưa có phiên bản</span>
                )}
                {canManage && selectedTemplate.draft_version === null ? (
                  <button type="button" className="button tertiary small" disabled={templateBusy} onClick={cloneVersion}>
                    {templateBusy ? "..." : "Tạo phiên bản mới để sửa"}
                  </button>
                ) : null}
                {canManage && activeVersion?.status === "DRAFT" ? (
                  <button type="button" className="button primary small" disabled={templateBusy || !activeVersion.item_count} onClick={publishVersion}>
                    {templateBusy ? "..." : "Phát hành phiên bản này"}
                  </button>
                ) : null}
              </div>
              {usesDocument ? (
                <div className="hsba-doc-linked" style={{ marginBottom: 10 }}>
                  {selectedTemplate.document ? (
                    <span>
                      <strong>Giám sát văn bản:</strong> {selectedTemplate.document.title}
                      {selectedTemplate.document.document_code ? ` (${selectedTemplate.document.document_code})` : ""}
                      {selectedTemplate.document.version_label ? ` · Bản ${selectedTemplate.document.version_label}` : ""}
                    </span>
                  ) : (
                    <span className="muted">Chưa gắn với văn bản nào trong Thư viện.</span>
                  )}
                  {canManage ? (
                    <>
                      <button type="button" className="button tertiary small" disabled={templateBusy} onClick={() => setChangingDocument((v) => !v)}>
                        {selectedTemplate.document ? "Đổi văn bản" : "Gắn văn bản"}
                      </button>
                      {selectedTemplate.document ? (
                        <button type="button" className="button tertiary small" disabled={templateBusy} onClick={() => void linkDocument(null)}>Gỡ</button>
                      ) : null}
                    </>
                  ) : null}
                </div>
              ) : null}
              {usesDocument && selectedTemplate.document_review_needed ? (
                <div className="alert" style={{ marginBottom: 10 }}>
                  Văn bản này đã lên bản mới trong Thư viện (bản {selectedTemplate.document?.version_label || "-"}). Hãy rà lại tiêu chí cho khớp văn bản.
                  {canManage ? <> <button type="button" className="button secondary small" disabled={templateBusy} onClick={() => void ackDocument()}>Đã rà, giữ nguyên</button></> : null}
                </div>
              ) : null}
              {usesDocument && canManage && changingDocument ? (
                <div style={{ marginBottom: 10 }}>
                  <HsbaDocumentPicker auditType={auditType} seedQuery={selectedTemplate.name} onPick={(doc) => void linkDocument(doc.id)} />
                </div>
              ) : null}
              {activeVersion?.status === "PUBLISHED" ? (
                <div className="alert" style={{ marginBottom: 10 }}>
                  Đây là phiên bản đã phát hành - không thể sửa trực tiếp. Bấm &quot;Tạo phiên bản mới để sửa&quot; để tạo bản Nháp sao chép từ phiên bản này.
                </div>
              ) : null}

              {canEditItems ? (
                <div style={{ marginBottom: 10 }}>
                  <div className="hsba-checklist-section-title">Nhóm tiêu chí</div>
                  <div className="toolbar" style={{ padding: 0, flexWrap: "wrap", gap: 8 }}>
                    <input value={newGroupName} onChange={(e) => setNewGroupName(e.target.value)} placeholder="Tên nhóm mới..." />
                    <button type="button" className="button secondary small" onClick={() => void createGroup()} disabled={!newGroupName.trim()}>+ Thêm nhóm</button>
                    {groups.map((group) => <button key={group.id} type="button" className="button tertiary small" onClick={() => void removeGroup(group)} title="Chỉ xoá được nhóm chưa có tiêu chí">{group.name} ×</button>)}
                  </div>
                </div>
              ) : null}

              {canEditItems ? (
                <>
                <form className="toolbar" onSubmit={declare} style={{ padding: "0 0 8px", flexWrap: "wrap", gap: 8 }}>
                  <input value={newContent} onChange={(e) => setNewContent(e.target.value)} placeholder="Nội dung tiêu chí mới..." style={{ minWidth: 240 }} />
                  <input value={newCategory} onChange={(e) => setNewCategory(e.target.value)} placeholder="Phân loại phụ (tùy chọn)" style={{ minWidth: 140 }} />
                  <button type="submit" className="button secondary small" disabled={declaring || !newContent.trim()}>
                    {declaring ? "Đang lưu..." : "+ Thêm tiêu chí"}
                  </button>
                </form>
                {auditType === "QTKT_NOI_TRU" && activeVersion ? <QtktCriteriaDraft versionId={activeVersion.id} groups={groups} onAdded={async () => { await loadItems(activeVersion.id, { silent: true }); await loadTemplates({ silent: true, keepSelection: true }); }} /> : null}
                </>
              ) : !canManage ? (
                <div className="alert" style={{ marginBottom: 10 }}>
                  Tài khoản của bạn chưa có quyền &quot;Quản lý kiểm tra chất lượng HSBA&quot; nên không thể khai báo/sửa tiêu chí bảng kiểm. Liên hệ quản trị viên để được cấp quyền này trong Cấu hình hệ thống → Vai trò &amp; Phân quyền.
                </div>
              ) : null}

              {loadingItems ? (
                <div className="empty-state">Đang tải...</div>
              ) : itemsError ? (
                <div className="alert error">Không tải được dữ liệu: {itemsError}</div>
              ) : !items.length ? (
                <div className="empty-state">Chưa có tiêu chí nào trong phiên bản này.</div>
              ) : (
                <div className="table-wrap">
                  <table className="hsba-items-table">
                    <thead>
                      <tr>
                        {canEditItems ? <th style={{ width: 70 }}>STT</th> : null}
                        <th>Nội dung tiêu chí</th>
                        <th style={{ width: 180 }}>Nhóm</th>
                        <th style={{ width: 140 }}>Phân loại phụ</th>
                        {auditType === "HSBA" ? <th style={{ width: 130 }}>Một phần tạo lỗi</th> : null}
                        <th style={{ width: 130 }}>Trạng thái</th>
                        {canEditItems ? <th style={{ width: 220 }}>Thao tác</th> : null}
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item) => (
                        <tr key={item.id}>
                          {canEditItems ? (
                            <td>
                              <input
                                type="number"
                                aria-label="Số thứ tự tiêu chí"
                                value={orderDrafts[item.id] ?? String(item.sort_order)}
                                disabled={busyId === item.id}
                                onChange={(e) => setOrderDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                                }}
                                onBlur={(e) => {
                                  const next = Number(e.target.value);
                                  if (Number.isFinite(next) && next !== item.sort_order) patch(item, { sort_order: next });
                                  setOrderDrafts((prev) => {
                                    const copy = { ...prev };
                                    delete copy[item.id];
                                    return copy;
                                  });
                                }}
                                className="bieu-mau-groups-order"
                              />
                            </td>
                          ) : null}
                          <td>
                            {editingId === item.id ? (
                              <span className="bieu-mau-groups-rename">
                                <input value={editContent} onChange={(e) => setEditContent(e.target.value)} disabled={busyId === item.id} aria-label="Nội dung tiêu chí" style={{ width: 320 }} />
                                <button type="button" className="button primary small" disabled={busyId === item.id} onClick={() => saveEdit(item)}>
                                  {busyId === item.id ? "..." : "Lưu"}
                                </button>
                                <button type="button" className="button tertiary small" disabled={busyId === item.id} onClick={() => setEditingId(null)}>
                                  Huỷ
                                </button>
                              </span>
                            ) : (
                              item.content
                            )}
                          </td>
                          <td>{canEditItems ? <select className="input" value={item.group_id || ""} onChange={(e) => void patch(item, { group_id: e.target.value || null })}><option value="">- Chưa phân nhóm -</option>{groups.filter((g) => g.is_active).map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select> : (groups.find((g) => g.id === item.group_id)?.name || "-")}</td>
                          <td>{item.category || "-"}</td>
                          {auditType === "HSBA" ? <td>{canEditItems ? <span className="inline-check"><input type="checkbox" checked={item.create_finding_on_partial} onChange={(e) => void patch(item, { create_finding_on_partial: e.target.checked })} aria-label="Đạt một phần tạo lỗi" /></span> : (item.create_finding_on_partial ? "Có" : "Không")}</td> : null}
                          <td>
                            <span className={`status-badge ${item.is_active ? "success" : "muted"}`}>{item.is_active ? "Đang dùng" : "Ngừng sử dụng"}</span>
                          </td>
                          {canEditItems ? (
                            <td>
                              <div className="bieu-mau-groups-actions">
                                {editingId === item.id ? null : (
                                  <button type="button" className="button tertiary small" disabled={busyId === item.id} onClick={() => startEdit(item)}>
                                    Sửa
                                  </button>
                                )}
                                <button type="button" className="button tertiary small" disabled={busyId === item.id} onClick={() => toggleActive(item)}>
                                  {item.is_active ? "Ngừng sử dụng" : "Kích hoạt lại"}
                                </button>
                                <button type="button" className="button tertiary small" disabled={busyId === item.id} onClick={() => remove(item)}>
                                  Xoá
                                </button>
                              </div>
                            </td>
                          ) : null}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      <style>{`
        .bieu-mau-groups-order{width:100%;min-height:32px;padding:4px 6px;font-size:12px;text-align:center}
        .bieu-mau-groups-rename{display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap}
        .bieu-mau-groups-rename input{min-height:32px;font-size:12px}
        .bieu-mau-groups-actions{display:flex;gap:6px;flex-wrap:wrap}
      `}</style>
    </div>
  );
}

/** Soạn nhanh tiêu chí bảng kiểm từ tóm tắt QTKT của Bộ Y tế: tìm theo mã DVKT hoặc tên, xem trước, thêm vào phiên bản nháp.
 * Tiêu chí thêm vào vẫn sửa, tắt, xoá được như tiêu chí nhập tay trước khi phát hành. */
function QtktCriteriaDraft({ versionId, groups, onAdded }: { versionId: string; groups: Group[]; onAdded: () => Promise<void> }) {
  const [q, setQ] = useState("");
  const [found, setFound] = useState<QtktSummary[] | null>(null);
  const [pick, setPick] = useState<QtktSummary | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  async function search(e: React.FormEvent) {
    e.preventDefault();
    setPick(null); setNote("");
    const j = await fetch(`/api/qtkt-summary?q=${encodeURIComponent(q.trim())}`).then((r) => r.json()).catch(() => ({ items: [] }));
    setFound(j.items || []);
    if (j.items?.length === 1) setPick(j.items[0]);
  }
  const rows = pick ? qtktCriteria(pick) : [];
  async function add() {
    if (!rows.length) return;
    setBusy(true); setNote("");
    let done = 0;
    try {
      // Xếp tiêu chí vào nhóm như bảng kiểm đang dùng: dùng lại nhóm cùng tên trong phiên bản nháp, thiếu thì tạo.
      const groupId = new Map(groups.filter((g) => g.is_active).map((g) => [g.name.trim().toLowerCase(), g.id]));
      for (const name of Array.from(new Set(rows.map((r) => r.group)))) {
        if (groupId.has(name.toLowerCase())) continue;
        const res = await fetch("/api/hsba-audit/checklist-groups", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ checklist_version_id: versionId, name }) });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.ok) throw new Error(json.error || "Không tạo được nhóm.");
        groupId.set(name.toLowerCase(), json.group.id);
      }
      for (const r of rows) {
        const res = await fetch("/api/hsba-audit/checklist-items", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content: r.content, category: r.category, group_id: groupId.get(r.group.toLowerCase()) ?? null, create_finding_on_partial: false, checklist_version_id: versionId }) });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.ok) throw new Error(json.error || "Không thêm được tiêu chí.");
        done++;
      }
      setNote(`Đã thêm ${done} tiêu chí. Sửa lại câu chữ nếu cần trước khi phát hành.`);
      setPick(null); setFound(null); setQ("");
    } catch (e) {
      setNote(`Đã thêm ${done}/${rows.length} tiêu chí, dừng vì: ${e instanceof Error ? e.message : "có lỗi"}.`);
    } finally {
      setBusy(false);
      await onAdded();
    }
  }
  return (
    <details className="pay-sheet-more" style={{ marginBottom: 10 }}>
      <summary>Lấy tiêu chí từ quy trình kỹ thuật của Bộ Y tế</summary>
      <form className="toolbar" onSubmit={search} style={{ padding: "6px 0", flexWrap: "wrap", gap: 8 }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Mã DVKT hoặc tên kỹ thuật, ví dụ 13.7 hoặc lấy thai" style={{ minWidth: 260 }} />
        <button type="submit" className="button secondary small" disabled={q.trim().length < 2}>Tìm</button>
      </form>
      {found && !found.length ? <span className="subline">Chưa có tóm tắt quy trình của Bộ Y tế khớp với từ tìm.</span> : null}
      {found && found.length > 1 ? (
        <div className="chip-row" style={{ marginBottom: 6 }}>
          {found.map((p) => <button key={`${p.qd}-${p.no}`} type="button" className={`button small ${pick === p ? "primary" : "tertiary"}`} onClick={() => setPick(p)}>QT {p.no} (QĐ {p.qd.split("/")[0]}): {p.title}</button>)}
        </div>
      ) : null}
      {pick ? (
        <>
          <span className="subline">QT {pick.no}, QĐ {pick.qd}: {pick.title}. Sẽ thêm {rows.length} tiêu chí vào phiên bản nháp, chia theo nhóm:</span>
          {Array.from(new Set(rows.map((r) => r.group))).map((g) => (
            <div key={g}><strong style={{ fontSize: 12 }}>{g}</strong><ol style={{ margin: "2px 0 6px" }}>{rows.filter((r) => r.group === g).map((r, i) => <li key={i}>{r.content}</li>)}</ol></div>
          ))}
          <button type="button" className="button primary small" disabled={busy} onClick={() => void add()}>{busy ? "Đang thêm..." : `Thêm ${rows.length} tiêu chí`}</button>
        </>
      ) : null}
      {note ? <div className="subline" role="status">{note}</div> : null}
    </details>
  );
}

/** Mẫu xây từ QTKT Bộ Y tế: phiên bản đang soạn hoặc đã phát hành có tiêu chí lấy từ Bộ Y tế. */
function bytRefsOf(t: ChecklistTemplateSummary): string[] {
  return Array.from(new Set([...(t.draft_version?.byt_refs ?? []), ...(t.published_version?.byt_refs ?? [])]));
}
