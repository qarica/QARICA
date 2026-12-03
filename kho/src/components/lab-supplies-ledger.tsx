"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/icon";
import { LabItemCard } from "@/components/lab-supplies-item-card";
import { MOVEMENT_LABEL, REASON_LABEL, formatMoney, formatQuantity, lineAmount, type MovementType, type SupplyCategory, type SupplyKind, fmtDate, fmtDateTime as formatDateTime } from "../lib/lab-supplies";
import { JOURNAL_LABEL, LEDGER_EPOCH, buildPeriods, periodRange, type ClosingRow, type PeriodView } from "../lib/lab-supplies-period";
import { LabDateInput } from "./lab-supplies-date-input";
import { LEDGER_GUIDE, LabGuide } from "./lab-supplies-guide";
import { callApi, itemLabel, num, resolveItem, type Item, type Movement } from "./lab-supplies-types";

type ReportRow = { item_id: string; code: string; name: string; unit: string; category: SupplyCategory; is_active: boolean; min_stock: number; manufacturer?: string; opening: number; receipts: number; issues: number; disposals: number; adjustments: number; closing: number; unit_price?: number | null; opening_amount?: number | null; receipts_amount?: number | null; issues_amount?: number | null; closing_amount?: number | null };
type Reopening = { id: string; period_end: string; reason: string; closed_by_name: string; closed_at: string | null; reopened_by_name: string; reopened_at: string };
type JournalEvent = { id: string; created_at: string; action_type: string; label: string; actor_name: string; summary: string };
type Sub = "ledger" | "card" | "report" | "closings" | "journal";
type Sel = { key: string; from: string; to: string };

const PAGE_SIZE = 50;

// SỔ KHO & BÁO CÁO = mọi thứ "xem lại lịch sử" ở MỘT chỗ, 5 góc nhìn trên cùng một sổ:
//   Phiếu (theo KỲ, kể cả kỳ đã chốt) · Thẻ kho (1 vật tư, tồn lũy kế) · Nhập–Xuất–Tồn theo kỳ · Kỳ đã chốt (danh sách + mở lại sổ từng kỳ) · Nhật ký sổ (mọi sự kiện đổi sổ).
// Kỳ đã chốt vẫn xem được đầy đủ phiếu và báo cáo (chỉ không ghi thêm/sửa được).
export function LabLedger({ supplyKind, items, today, search, cardItemId, cardKey }: { supplyKind: SupplyKind; items: Item[]; today: string; search: string; cardItemId: string | null; cardKey: number }) {
  const [sub, setSub] = useState<Sub>("ledger");
  const [cardText, setCardText] = useState("");
  const [cardItem, setCardItem] = useState<Item | null>(null);
  const [closings, setClosings] = useState<ClosingRow[]>([]);
  const [reopenings, setReopenings] = useState<Reopening[]>([]);
  const [periodsLoaded, setPeriodsLoaded] = useState(false);
  const [periodError, setPeriodError] = useState("");
  const [sel, setSel] = useState<Sel>({ key: "open", from: `${today.slice(0, 8)}01`, to: today });

  const periods = useMemo(() => buildPeriods(closings, today), [closings, today]);

  useEffect(() => {
    let alive = true;
    callApi("/api/lab-supplies/closings", "GET")
      .then((json) => {
        if (!alive) return;
        const list = (json.closings ?? []) as ClosingRow[];
        setClosings(list);
        setReopenings((json.reopenings ?? []) as Reopening[]);
        const open = buildPeriods(list, today).find((p) => p.key === "open");
        if (open) setSel({ key: "open", ...periodRange(open) });
        setPeriodsLoaded(true);
      })
      .catch((err) => {
        if (!alive) return;
        setPeriodError(err instanceof Error ? err.message : "Không tải được danh sách kỳ.");
        setPeriodsLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, [today]);

  // Mở thẻ kho từ nơi khác (nút "Xem toàn bộ thẻ kho" ở chi tiết vật tư).
  useEffect(() => {
    if (!cardItemId) return;
    const it = items.find((i) => i.id === cardItemId);
    if (it) { setSub("card"); setCardItem(it); setCardText(itemLabel(it)); }
  }, [cardItemId, cardKey, items]);

  const choosePeriod = useCallback((p: PeriodView, view: Sub) => {
    setSel({ key: p.key, ...periodRange(p) });
    setSub(view);
  }, []);

  return (
    <section className="panel">
      <LabGuide {...LEDGER_GUIDE} defaultOpen />
      <div className="ls-bar">
        <div className="ls-seg" role="group" aria-label="Góc nhìn sổ kho">
          <button type="button" className={sub === "ledger" ? "active" : ""} aria-pressed={sub === "ledger"} onClick={() => setSub("ledger")}>Phiếu</button>
          <button type="button" className={sub === "card" ? "active" : ""} aria-pressed={sub === "card"} onClick={() => setSub("card")}>Thẻ kho vật tư</button>
          <button type="button" className={sub === "report" ? "active" : ""} aria-pressed={sub === "report"} onClick={() => setSub("report")}>Nhập–Xuất–Tồn theo kỳ</button>
          <button type="button" className={sub === "closings" ? "active" : ""} aria-pressed={sub === "closings"} onClick={() => setSub("closings")}>Kỳ đã chốt</button>
          <button type="button" className={sub === "journal" ? "active" : ""} aria-pressed={sub === "journal"} onClick={() => setSub("journal")}>Nhật ký sổ</button>
        </div>
      </div>
      {periodError ? <div className="alert error">{periodError}</div> : null}

      {sub === "ledger" ? <PeriodLedger supplyKind={supplyKind} search={search} today={today} periods={periods} periodsLoaded={periodsLoaded} sel={sel} setSel={setSel} onShowClosed={(p) => choosePeriod(p, "ledger")} /> : null}

      {sub === "card" ? (
        <div className="ls-form-pad">
          <datalist id="ls-card-items">{items.map((i) => <option key={i.id} value={itemLabel(i)} />)}</datalist>
          <label>Chọn vật tư để xem thẻ kho
            <input list="ls-card-items" value={cardText} onChange={(e) => { setCardText(e.target.value); setCardItem(resolveItem(items, e.target.value)); }} placeholder="Gõ mã hoặc tên vật tư…" autoComplete="off" />
          </label>
          {cardItem ? <LabItemCard item={cardItem} /> : <div className="empty-state">Chọn một vật tư để xem toàn bộ lịch sử nhập–xuất và tồn lũy kế.</div>}
        </div>
      ) : null}

      {sub === "report" ? <ReportView today={today} supplyKind={supplyKind} periods={periods} sel={sel} setSel={setSel} /> : null}

      {sub === "closings" ? <ClosedPeriods periods={periods} reopenings={reopenings} supplyKind={supplyKind} onOpen={choosePeriod} /> : null}

      {sub === "journal" ? <Journal /> : null}
    </section>
  );
}

function PeriodPicker({ periods, sel, setSel, today }: { periods: PeriodView[]; sel: Sel; setSel: (s: Sel) => void; today: string }) {
  function pick(key: string) {
    if (key === "all") return setSel({ key, from: LEDGER_EPOCH, to: today });
    if (key === "custom") return setSel({ ...sel, key });
    const p = periods.find((x) => x.key === key);
    if (p) setSel({ key, ...periodRange(p) });
  }
  return (
    <>
      <label className="inline-check">Kỳ
        <select value={sel.key} onChange={(e) => pick(e.target.value)} aria-label="Chọn kỳ sổ kho">
          {periods.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
          <option value="all">Tất cả kỳ</option>
          <option value="custom">Chọn khoảng ngày…</option>
        </select>
      </label>
      {sel.key === "custom" ? (
        <>
          <label className="inline-check">Từ <LabDateInput label="Từ ngày" max={sel.to} value={sel.from} onChange={(v) => setSel({ ...sel, from: v })} /></label>
          <label className="inline-check">đến <LabDateInput label="Đến ngày" min={sel.from} max={today} value={sel.to} onChange={(v) => setSel({ ...sel, to: v })} /></label>
        </>
      ) : null}
    </>
  );
}

function ClosedBadge({ periods, sel }: { periods: PeriodView[]; sel: Sel }) {
  const p = periods.find((x) => x.key === sel.key && x.closed);
  if (!p || !p.closing) return null;
  return (
    <div className="scope-note" role="status">
      <strong>Kỳ đã chốt</strong> ngày {fmtDate(p.closing.created_at)}{p.closing.created_by_name ? ` bởi ${p.closing.created_by_name}` : ""}{p.closing.note ? ` - ${p.closing.note}` : ""}. Sổ của kỳ này chỉ xem, không ghi thêm hay sửa được.
    </div>
  );
}

function PeriodLedger({ supplyKind, search, today, periods, periodsLoaded, sel, setSel, onShowClosed }: { supplyKind: SupplyKind; search: string; today: string; periods: PeriodView[]; periodsLoaded: boolean; sel: Sel; setSel: (s: Sel) => void; onShowClosed: (p: PeriodView) => void }) {
  const [type, setType] = useState<"" | MovementType>("");
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<Movement[]>([]);
  const [total, setTotal] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");

  // Gõ tìm → chờ ngừng gõ rồi mới gọi máy chủ.
  useEffect(() => {
    const t = setTimeout(() => setQ(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);
  useEffect(() => { setPage(1); }, [sel.from, sel.to, type, q]);

  useEffect(() => {
    if (!periodsLoaded) return;
    let alive = true;
    setBusy(true);
    setError("");
    const qs = new URLSearchParams({ page: String(page), page_size: String(PAGE_SIZE), from: sel.from, to: sel.to, kind: supplyKind });
    if (type) qs.set("type", type);
    if (q) qs.set("q", q);
    callApi(`/api/lab-supplies/movements?${qs.toString()}`, "GET")
      .then((json) => {
        if (!alive) return;
        setRows((json.movements ?? []) as Movement[]);
        setTotal(Number(json.total ?? 0));
      })
      .catch((err) => { if (alive) setError(err instanceof Error ? err.message : "Không tải được sổ phiếu."); })
      .finally(() => { if (alive) setBusy(false); });
    return () => { alive = false; };
  }, [periodsLoaded, page, sel.from, sel.to, type, q, supplyKind]);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const firstClosed = periods.find((p) => p.closed);

  return (
    <>
      <div className="ls-bar">
        <PeriodPicker periods={periods} sel={sel} setSel={setSel} today={today} />
        <select value={type} onChange={(e) => setType(e.target.value as "" | MovementType)} aria-label="Lọc loại phiếu">
          <option value="">Tất cả loại phiếu</option>
          {(Object.keys(MOVEMENT_LABEL) as MovementType[]).map((t) => <option key={t} value={t}>{MOVEMENT_LABEL[t]}</option>)}
        </select>
        <span className="ls-grow" />
        <a className="button secondary" href={`/api/lab-supplies/export?type=ledger&from=${sel.from}&to=${sel.to}&kind=${supplyKind}`} download><Icon name="download" size={16} /> Xuất Excel</a>
      </div>
      <ClosedBadge periods={periods} sel={sel} />
      {sel.key.startsWith("closed:") && sel.from > LEDGER_EPOCH ? <p className="muted tiny ls-note">Phiếu tồn đầu (ngày trước {fmtDate(sel.from)}) nằm ở mục “Tất cả kỳ”; báo cáo Nhập–Xuất–Tồn của kỳ đã cộng sẵn tồn đầu này.</p> : null}
      {error ? <div className="alert error">{error}</div> : null}
      <p className="muted tiny ls-note">{busy ? "Đang tải…" : `${total} phiếu trong kỳ đã chọn`}{q ? ` khớp “${q}”` : ""}. Sổ không sửa/xóa được - sai sót sửa bằng phiếu điều chỉnh ở chi tiết vật tư.</p>
      <div className="table-wrap">
        <table>
          <thead><tr><th className="ls-stt">STT</th><th>Ngày</th><th>Loại</th><th>Vật tư</th><th>Lô</th><th className="ls-num">Số lượng</th><th className="ls-num">Thành tiền</th><th>Số phiếu / người nhận</th><th>Lý do / ghi chú</th><th>Người ghi</th></tr></thead>
          <tbody>
            {rows.map((m, i) => {
              const idx = (page - 1) * PAGE_SIZE + i;
              const d = num(m.quantity_delta);
              return (
                <tr key={m.id}>
                  <td className="ls-stt">{idx + 1}</td>
                  <td>{fmtDate(m.movement_date)}</td>
                  <td>{MOVEMENT_LABEL[m.movement_type]}</td>
                  <td><strong>{m.item?.name}</strong><span className="subline">{m.item?.code}{(m.item as { manufacturer?: string | null } | null | undefined)?.manufacturer ? ` · ${(m.item as { manufacturer?: string | null }).manufacturer}` : ""}</span></td>
                  <td>{m.lot?.lot_number || "-"}{m.lot?.expiry_date ? <span className="subline">HSD {fmtDate(m.lot.expiry_date)}</span> : null}</td>
                  <td className="ls-num"><strong style={{ color: d < 0 ? "#b45309" : "#15803d" }}>{d > 0 ? "+" : "−"}{formatQuantity(Math.abs(d))}</strong> {m.item?.unit}</td>
                  <td className="ls-num">{(() => { const a = lineAmount(Math.abs(d), (m.item as { unit_price?: number | string | null } | null | undefined)?.unit_price); return a === null ? "-" : <span style={{ color: d < 0 ? "#b45309" : "#15803d" }}>{d > 0 ? "+" : "−"}{formatMoney(a)}</span>; })()}</td>
                  <td>{[m.reference_no, m.counterparty].filter(Boolean).join(" · ") || "-"}</td>
                  <td>{[m.reason_code ? REASON_LABEL[m.reason_code] || m.reason_code : "", m.note].filter(Boolean).join(" - ") || "-"}</td>
                  <td>{m.actor_name || "-"}</td>
                </tr>
              );
            })}
            {!rows.length && !busy ? (
              <tr><td colSpan={10}>
                <div className="empty-state">
                  Không có phiếu nào trong kỳ này.
                  {sel.key === "open" && firstClosed ? <> Phiếu của kỳ đã chốt vẫn xem được: <button type="button" className="button secondary small" onClick={() => onShowClosed(firstClosed)}>Xem kỳ đã chốt gần nhất</button></> : null}
                </div>
              </td></tr>
            ) : null}
          </tbody>
        </table>
      </div>
      {total > PAGE_SIZE ? (
        <div className="ls-bar">
          <span className="muted tiny">Trang {page}/{pages}</span>
          <span className="ls-grow" />
          <button type="button" className="button secondary small" disabled={page <= 1 || busy} onClick={() => setPage(page - 1)}>← Trước</button>
          <button type="button" className="button secondary small" disabled={page >= pages || busy} onClick={() => setPage(page + 1)}>Sau →</button>
        </div>
      ) : null}
    </>
  );
}

function ReportView({ today, supplyKind, periods, sel, setSel }: { today: string; supplyKind: SupplyKind; periods: PeriodView[]; sel: Sel; setSel: (s: Sel) => void }) {
  const [rows, setRows] = useState<ReportRow[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      const json = await callApi(`/api/lab-supplies/report?from=${sel.from}&to=${sel.to}&kind=${supplyKind}`, "GET");
      setRows(json.rows as ReportRow[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không tải được báo cáo.");
    } finally {
      setBusy(false);
    }
  }, [sel.from, sel.to, supplyKind]);

  // Đổi kỳ là xem ngay, không cần bấm nút.
  useEffect(() => { void load(); }, [load]);

  const visible = (rows || []).filter((r) => r.is_active || [r.opening, r.receipts, r.issues, r.disposals, r.adjustments, r.closing].some((v) => v !== 0));

  return (
    <>
      <div className="ls-bar">
        <PeriodPicker periods={periods} sel={sel} setSel={setSel} today={today} />
        <button className="button primary" onClick={load} disabled={busy}><Icon name="refresh-cw" size={16} /> Tải lại</button>
        <span className="ls-grow" />
        <Link className="button secondary" href={`/api/lab-supplies/report?from=${sel.from}&to=${sel.to}&format=xlsx&kind=${supplyKind}`}><Icon name="download" size={16} /> Xuất Excel</Link>
      </div>
      <ClosedBadge periods={periods} sel={sel} />
      {error ? <div className="alert error">{error}</div> : null}
      <div className="table-wrap">
        <table>
          <thead><tr><th className="ls-stt">STT</th><th>Mã</th><th>Vật tư</th><th>Hãng SX</th><th>ĐVT</th><th className="ls-num">Tồn đầu kỳ</th><th className="ls-num">Nhập</th><th className="ls-num">Xuất dùng</th><th className="ls-num">Hủy</th><th className="ls-num">Điều chỉnh</th><th className="ls-num">Tồn cuối kỳ</th><th className="ls-num">Đơn giá</th><th className="ls-num">Thành tiền tồn cuối</th></tr></thead>
          <tbody>
            {visible.map((r, idx) => (
              <tr key={r.item_id}>
                <td className="ls-stt">{idx + 1}</td>
                <td><code className="code-pill">{r.code}</code></td><td><strong>{r.name}</strong></td><td>{r.manufacturer || "-"}</td><td>{r.unit}</td>
                <td className="ls-num">{formatQuantity(r.opening)}</td><td className="ls-num">{formatQuantity(r.receipts)}</td><td className="ls-num">{formatQuantity(r.issues)}</td>
                <td className="ls-num">{formatQuantity(r.disposals)}</td><td className="ls-num">{formatQuantity(r.adjustments)}</td><td className="ls-num"><strong>{formatQuantity(r.closing)}</strong></td>
                <td className="ls-num">{formatMoney(r.unit_price)}</td><td className="ls-num"><strong>{formatMoney(r.closing_amount)}</strong></td>
              </tr>
            ))}
            {rows === null ? <tr><td colSpan={13}><div className="empty-state">Đang tải báo cáo…</div></td></tr> : null}
            {rows !== null && !visible.length ? <tr><td colSpan={13}><div className="empty-state">Không có số liệu trong kỳ.</div></td></tr> : null}
          </tbody>
          {rows !== null && visible.length ? <tfoot><tr><td colSpan={5} className="ls-num"><strong>Tổng giá trị (₫)</strong></td><td className="ls-num">{formatMoney(visible.reduce((s, r) => s + (r.opening_amount ?? 0), 0))}</td><td className="ls-num">{formatMoney(visible.reduce((s, r) => s + (r.receipts_amount ?? 0), 0))}</td><td className="ls-num">{formatMoney(visible.reduce((s, r) => s + (r.issues_amount ?? 0), 0))}</td><td colSpan={2} /><td className="ls-num" colSpan={2} /><td className="ls-num"><strong>{formatMoney(visible.reduce((s, r) => s + (r.closing_amount ?? 0), 0))}</strong></td></tr></tfoot> : null}
        </table>
      </div>
      <p className="muted tiny ls-note">Tổng giá trị theo cột: tồn đầu · nhập · xuất dùng · tồn cuối (thành tiền = số lượng × đơn giá hiện hành của vật tư; vật tư chưa có đơn giá không được tính). Tồn đầu kỳ = tổng sổ trước ngày bắt đầu; tồn cuối = tổng sổ đến hết ngày kết thúc. Không có số tồn nhập tay nên báo cáo luôn khớp sổ.</p>
    </>
  );
}

function ClosedPeriods({ periods, reopenings, supplyKind, onOpen }: { periods: PeriodView[]; reopenings: Reopening[]; supplyKind: SupplyKind; onOpen: (p: PeriodView, view: Sub) => void }) {
  const closed = periods.filter((p) => p.closed);
  return (
    <div className="ls-form-pad">
      <p className="muted tiny ls-note">Mỗi kỳ đã chốt vẫn xem lại được đầy đủ phiếu và báo cáo Nhập–Xuất–Tồn; chỉ không ghi thêm hoặc sửa được phiếu có ngày trong kỳ.</p>
      <div className="table-wrap">
        <table>
          <thead><tr><th className="ls-stt">STT</th><th>Kỳ</th><th>Ghi chú</th><th>Chốt bởi</th><th>Chốt lúc</th><th>Xem lại sổ</th></tr></thead>
          <tbody>
            {periods.map((p, idx) => (
              <tr key={p.key}>
                <td className="ls-stt">{idx + 1}</td>
                <td><strong>{p.from ? `${fmtDate(p.from)} → ${fmtDate(p.to)}` : `Đến ${fmtDate(p.to)}`}</strong> <span className={`status-badge ${p.closed ? "success" : "warning"}`}>{p.closed ? "Đã chốt" : "Đang mở"}</span></td>
                <td>{p.closing?.note || "-"}</td>
                <td>{p.closing?.created_by_name || "-"}</td>
                <td>{p.closing ? formatDateTime(p.closing.created_at) : "-"}</td>
                <td>
                  <div className="ls-bar">
                    <button type="button" className="button secondary small" onClick={() => onOpen(p, "ledger")}>Phiếu của kỳ</button>
                    <button type="button" className="button secondary small" onClick={() => onOpen(p, "report")}>Nhập–Xuất–Tồn</button>
                    <a className="button secondary small" href={`/api/lab-supplies/report?from=${periodRangeFrom(p)}&to=${p.to}&format=xlsx&kind=${supplyKind}`}><Icon name="download" size={14} /> Excel</a>
                  </div>
                </td>
              </tr>
            ))}
            {!closed.length ? <tr><td colSpan={6}><div className="empty-state">Chưa chốt kỳ nào. Chốt kỳ ở tab “Kiểm kê & chốt kỳ”.</div></td></tr> : null}
          </tbody>
        </table>
      </div>
      {reopenings.length ? (
        <>
          <h3 className="ls-sub-title">Lịch sử mở lại kỳ</h3>
          <div className="table-wrap">
            <table>
              <thead><tr><th className="ls-stt">STT</th><th>Kỳ đã mở lại</th><th>Lý do</th><th>Người mở lại</th><th>Mở lại lúc</th></tr></thead>
              <tbody>
                {reopenings.map((r, idx) => (
                  <tr key={r.id}><td className="ls-stt">{idx + 1}</td><td>Đến hết {fmtDate(r.period_end)}</td><td>{r.reason}</td><td>{r.reopened_by_name || "-"}</td><td>{formatDateTime(r.reopened_at)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </div>
  );
}

const periodRangeFrom = (p: PeriodView) => p.from ?? LEDGER_EPOCH;

function Journal() {
  const [type, setType] = useState("");
  const [page, setPage] = useState(1);
  const [events, setEvents] = useState<JournalEvent[]>([]);
  const [total, setTotal] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { setPage(1); }, [type]);
  useEffect(() => {
    let alive = true;
    setBusy(true);
    setError("");
    const qs = new URLSearchParams({ page: String(page), page_size: "50" });
    if (type) qs.set("type", type);
    callApi(`/api/lab-supplies/journal?${qs.toString()}`, "GET")
      .then((json) => { if (alive) { setEvents((json.events ?? []) as JournalEvent[]); setTotal(Number(json.total ?? 0)); } })
      .catch((err) => { if (alive) setError(err instanceof Error ? err.message : "Không tải được nhật ký sổ."); })
      .finally(() => { if (alive) setBusy(false); });
    return () => { alive = false; };
  }, [page, type]);

  const pages = Math.max(1, Math.ceil(total / 50));
  return (
    <div className="ls-form-pad">
      <div className="ls-bar">
        <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Lọc loại sự kiện">
          <option value="">Tất cả sự kiện</option>
          {Object.entries(JOURNAL_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <span className="ls-grow" />
        <span className="muted tiny">{busy ? "Đang tải…" : `${total} sự kiện`}</span>
      </div>
      {error ? <div className="alert error">{error}</div> : null}
      <div className="table-wrap">
        <table>
          <thead><tr><th className="ls-stt">STT</th><th>Thời điểm</th><th>Sự kiện</th><th>Chi tiết</th><th>Người thực hiện</th></tr></thead>
          <tbody>
            {events.map((e, i) => {
              const idx = (page - 1) * 50 + i;
              return (
              <tr key={e.id}><td className="ls-stt">{idx + 1}</td><td>{formatDateTime(e.created_at)}</td><td><strong>{e.label}</strong></td><td>{e.summary || "-"}</td><td>{e.actor_name}</td></tr>
              );
            })}
            {!events.length && !busy ? <tr><td colSpan={5}><div className="empty-state">Chưa có sự kiện nào.</div></td></tr> : null}
          </tbody>
        </table>
      </div>
      {total > 50 ? (
        <div className="ls-bar">
          <span className="muted tiny">Trang {page}/{pages}</span>
          <span className="ls-grow" />
          <button type="button" className="button secondary small" disabled={page <= 1 || busy} onClick={() => setPage(page - 1)}>← Trước</button>
          <button type="button" className="button secondary small" disabled={page >= pages || busy} onClick={() => setPage(page + 1)}>Sau →</button>
        </div>
      ) : null}
      <p className="muted tiny ls-note">Nhật ký chỉ đọc: không sửa hoặc xóa được. Mỗi lần chốt kỳ, mở lại kỳ, nhập Excel hay chuẩn hóa dữ liệu đều có một dòng ở đây.</p>
    </div>
  );
}
