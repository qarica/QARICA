"use client";

import { useEffect, useRef, useState } from "react";
import type { TenderSummary } from "@/lib/bhyt-vtyt-tender";
import type { CheckCaseInput, CheckCaseItem, CheckCaseSummary, CheckRuleResult } from "@/lib/bhyt-check-case";
import type { DrugPayHit, DvktPayView } from "@/lib/bhyt-pay-conditions-meta";
import { PaySheetCard } from "./pay-sheet";
import { buildPaySheet, drugToSheet, techToSheet, type CompanionVtyt, type LookupDrugLite, type LookupTechLite, type SheetCaseFinding, type SheetItem } from "@/lib/bhyt-pay-sheet";
import { VnDateInput } from "@/components/vn-date-input";

type Dept = { id: string; name: string };
type Equiv = { code: string; name: string | null; price_bhyt: number | null };
type Tech = { code: string; name: string; group_name?: string | null; price_bhyt: number | null; pay_conditions?: DvktPayView[]; conditions?: { equivs?: Equiv[] } };
type Drug = { code: string; active: string; brands: string[]; routes: { route: string; hits: DrugPayHit[] }[]; star: boolean };
type Found = { techniques: Tech[]; drugs?: Drug[]; vtyt?: TenderSummary[] };
/** Một dòng của ca: dữ liệu gửi máy chủ + dữ liệu hiển thị (điều kiện riêng, lựa chọn mã/tên/đường dùng). */
type Row = CheckCaseItem & { key: string; equivs?: Equiv[]; brands?: string[]; routes?: Drug["routes"]; star?: boolean; pay?: DvktPayView[]; vtyt?: TenderSummary; tech?: LookupTechLite; drug?: LookupDrugLite; open?: boolean };

const money = (v: number | null | undefined) => (v === null || v === undefined ? "—" : new Intl.NumberFormat("vi-VN").format(v) + " đ");
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
const num = (v: string) => { const n = Number(v.replace(/[^\d.]/g, "")); return v.trim() && Number.isFinite(n) ? n : null; };
const VISIT_TYPES: [string, string][] = [["", "Chưa chọn"], ["01", "01 · Khám bệnh"], ["02", "02 · Điều trị ngoại trú"], ["03", "03 · Điều trị nội trú"], ["04", "04 · Điều trị nội trú ban ngày"], ["05", "05 · Điều trị ngoại trú bệnh mạn tính dài ngày"], ["09", "09 · Điều trị nội trú dưới 4 giờ"]];
const NEED_LABEL: Record<NonNullable<CheckRuleResult["need"]>, string> = { INPUT: "Cần nhập thêm để kiểm", CATALOG: "Chưa có danh mục hoặc cấu hình trong QARICA", FILE: "Chỉ kiểm được khi nạp file XML" };

/** Màn duy nhất của Tra cứu: gõ DVKT/thuốc/VTYT là thấy ngay phiếu điều kiện thanh toán; nhập ICD (khoa nếu có) rồi Kiểm thì phiếu kết luận theo ca.
 *  Chạy cùng bộ quy tắc với Rà soát, chỉ cảnh báo, không ghi vào sổ. */
export function BhytCheckCasePanel({ departments, initialTech }: { departments: Dept[]; initialTech?: string }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [q, setQ] = useState("");
  const [found, setFound] = useState<Found | null>(null);
  const [searching, setSearching] = useState(false);
  const [c, setC] = useState({ icd_main: "", icd_other: "", order_date: today(), department: "", visit_type: "", birth_date: "", age_years: "", gender: "", card_no: "", kcb_object_code: "", benefit_rate: "", admit_date: "", discharge_date: "", weight_kg: "", ordering_staff: "", performing_staff: "" });
  const [res, setRes] = useState<CheckCaseSummary | null>(null);
  const [ran, setRan] = useState<{ icds: string[]; department: string | null } | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  const set = (k: keyof typeof c) => (e: { target: { value: string } }) => { setC((x) => ({ ...x, [k]: e.target.value })); setRes(null); };
  const upd = (key: string, patch: Partial<Row>) => { setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r))); setRes(null); };

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setFound(null); return; }
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const r = await fetch(`/api/bhyt-review/lookup?q=${encodeURIComponent(term)}`);
        const j = await r.json().catch(() => ({}));
        setFound(r.ok ? j : null);
      } catch { setFound(null); }
      setSearching(false);
    }, 350);
    return () => clearTimeout(t);
  }, [q]);

  // Mở từ nút "Kiểm ca với kỹ thuật này" ở Danh mục kỹ thuật: điền sẵn đúng kỹ thuật đó, người dùng chỉ nhập ICD.
  const preset = useRef(false);
  useEffect(() => {
    if (!initialTech || preset.current) return;
    preset.current = true;
    (async () => {
      try {
        const r = await fetch(`/api/bhyt-review/lookup?q=${encodeURIComponent(initialTech)}`);
        const j = (await r.json().catch(() => ({}))) as Found;
        const t = (j.techniques ?? []).find((x) => String(x.code).toLowerCase() === initialTech.toLowerCase());
        if (r.ok && t) addTech(t); else setErr(`Không tìm thấy kỹ thuật ${initialTech} trong danh mục đã duyệt; gõ tên ở ô tìm để thêm.`);
      } catch { setErr("Không tải được kỹ thuật được chọn; gõ tên ở ô tìm để thêm."); }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTech]);

  const add = (row: Omit<Row, "key">) => { setRows((rs) => [...rs, { ...row, key: `${Date.now()}-${rs.length}` }]); setQ(""); setFound(null); setRes(null); };
  const addTech = (t: Tech) => { const eq = t.conditions?.equivs ?? []; add({ kind: "DVKT", code: eq[0]?.code ?? t.code, name: eq[0]?.name || t.name, unit_price: eq[0]?.price_bhyt ?? t.price_bhyt, quantity: 1, equivs: eq, pay: t.pay_conditions ?? [], tech: t as LookupTechLite }); };
  const addDrug = (d: Drug) => add({ kind: "THUOC", code: d.code, name: d.brands[0] ?? d.active, route: d.routes[0]?.route && d.routes[0].route !== "—" ? d.routes[0].route : null, quantity: 1, brands: d.brands.length ? d.brands : [d.active], routes: d.routes, star: d.star, drug: d as unknown as LookupDrugLite });
  // VTYT thanh toán riêng đi kèm kỹ thuật (từ phiếu): thêm thẳng vào ca, không phải tìm lại.
  const addCompanion = (v: CompanionVtyt, dvktCode: string) => { if (rows.some((x) => x.kind === "VTYT" && x.code === v.code)) return; add({ kind: "VTYT", code: v.code, name: v.name ?? v.code, unit_price: v.price_bh, quantity: 1, vtyt: { code: v.code, name: v.name, status: v.status, valid_to: v.valid_to, payment_rule: v.payment_rule, price_bh: v.price_bh, price: v.price_bh, pay_ratio: null, dvkt_codes: [dvktCode], ma_hieu_lines: [], valid_from: null, brand_codes: null, supplier: null, unit: null, tender_decision: null, tender_package: null, payment_cap: null, payment_cap_unit: null, facility_code: null, dvkt_count: 0 } }); };
  const addVtyt = (v: TenderSummary) => add({ kind: "VTYT", code: v.code, name: v.name ?? v.code, unit_price: v.price_bh ?? v.price, pay_ratio: v.pay_ratio, quantity: 1, vtyt: v });

  async function run() {
    setErr(""); setRes(null);
    if (!rows.length) { setErr("Chọn ít nhất một dịch vụ kỹ thuật hoặc thuốc."); return; }
    if (!c.icd_main.trim()) { setErr("Nhập mã ICD chính (ví dụ E11 hoặc I10)."); return; }
    const input: CheckCaseInput = {
      items: rows.map(({ key: _k, equivs: _e, brands: _b, routes: _r, star: _s, pay: _p, vtyt: _v, tech: _t, drug: _d, open: _o, ...it }) => it),
      icd_main: c.icd_main, icd_other: c.icd_other || null, order_date: c.order_date || null, department: c.department || null, visit_type: c.visit_type || null,
      birth_date: c.birth_date || null, age_years: num(c.age_years), gender: c.gender || null, card_no: c.card_no.trim() || null, kcb_object_code: c.kcb_object_code.trim() || null,
      benefit_rate: num(c.benefit_rate), admit_date: c.admit_date || null, discharge_date: c.discharge_date || null, weight_kg: num(c.weight_kg),
      ordering_staff: c.ordering_staff.trim() || null, performing_staff: c.performing_staff.trim() || null,
    };
    setBusy(true);
    try {
      const r = await fetch(`/api/bhyt-review/check-case?c=${encodeURIComponent(JSON.stringify(input))}`);
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "Không kiểm được ca này.");
      setRes(j);
      setRan({ icds: [input.icd_main, ...String(input.icd_other ?? "").split(/[;,\s]+/)].map((x) => x.trim().toUpperCase()).filter(Boolean), department: input.department ?? null });
      setTimeout(() => sheetRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    } catch (e: any) { setErr(e.message); }
    setBusy(false);
  }

  const groups = res ? {
    fail: res.rules.filter((r) => r.status === "FAIL"),
    input: res.rules.filter((r) => r.need === "INPUT"),
    catalog: res.rules.filter((r) => r.need === "CATALOG"),
    file: res.rules.filter((r) => r.need === "FILE"),
    pass: res.rules.filter((r) => r.status === "PASS"),
  } : null;
  const hintsAll = groups ? [...new Set(groups.input.flatMap((r) => r.hint))] : [];
  // Phiếu từng dòng: điều kiện của dòng + ICD, khoa của ca + kết quả quy tắc rà soát gắn đúng mã dòng.
  const kaseReady = !!(res && ran);
  const sheets = rows.map((r) => {
    const item: SheetItem = r.kind === "DVKT" ? (r.tech ? techToSheet(r.tech, r.code) : { kind: "DVKT", code: r.code, name: r.name ?? r.code, pay_conditions: r.pay })
      : r.kind === "THUOC" ? (r.drug ? drugToSheet(r.drug, r.route, r.name ?? undefined) : { kind: "THUOC", code: r.code, name: r.name ?? r.code })
      : { kind: "VTYT", code: r.code, name: r.name ?? r.code, tender: r.vtyt ?? null };
    if (!res || !ran) return { r, sheet: buildPaySheet(item) };
    const findings: SheetCaseFinding[] = res.rules.filter((x) => x.status === "FAIL").flatMap((x) => x.findings.filter((f) => f.code.toUpperCase() === r.code.toUpperCase()).map((f) => ({ rule_code: x.code, label: x.label, description: f.description, guide: x.guide })));
    return { r, sheet: buildPaySheet(item, { icds: ran.icds, department: ran.department, itemCodes: rows.map((x) => x.code), findings }) };
  });
  const sheetFail = sheets.filter((x) => x.sheet.verdict === "FAIL").length;
  const sheetUnknown = sheets.filter((x) => x.sheet.verdict === "UNKNOWN").length;

  return (
    <section className="panel">
      <div className="panel-head"><h2>Kiểm điều kiện thanh toán BHYT</h2></div>
      <div className="panel-body bhyt-case">
        <p className="scope-note">Gõ tên hoặc mã dịch vụ kỹ thuật, thuốc, vật tư: mỗi mục hiện ngay điều kiện để BHYT thanh toán. Nhập thêm ICD (và khoa nếu có) rồi bấm <strong>Kiểm ca này</strong> để biết ca có được thanh toán không, thiếu gì và cần làm gì. Dùng <strong>cùng bộ quy tắc với Rà soát</strong>; kết quả chỉ để cảnh báo, không ghi vào sổ.</p>

        <h3>1. Dịch vụ, thuốc, vật tư</h3>
        <label className="search-box"><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Gõ mã hoặc tên dịch vụ kỹ thuật, thuốc, vật tư…" aria-label="Tìm dịch vụ, thuốc, vật tư" /></label>
        {searching ? <p className="tiny" role="status">Đang tìm…</p> : null}
        {found && q.trim().length >= 2 ? (
          <div className="bhyt-case-pick" role="listbox" aria-label="Kết quả để thêm">
            {found.techniques.map((t) => <button type="button" role="option" aria-selected={false} key={`t-${t.code}`} onClick={() => addTech(t)}><span className="status-badge info">DVKT</span><strong>{t.name}</strong><span className="subline">{t.code}{t.conditions?.equivs?.[0] ? ` · ${t.conditions.equivs[0].code}` : ""} · {money(t.conditions?.equivs?.[0]?.price_bhyt ?? t.price_bhyt)}</span></button>)}
            {(found.drugs ?? []).map((d) => <button type="button" role="option" aria-selected={false} key={`d-${d.code}-${d.active}`} onClick={() => addDrug(d)}><span className="status-badge warning">Thuốc</span><strong>{d.active}</strong><span className="subline">{d.code} · {d.brands.join(", ")}</span></button>)}
            {(found.vtyt ?? []).slice(0, 6).map((v, i) => <button type="button" role="option" aria-selected={false} key={`v-${v.code}-${i}`} onClick={() => addVtyt(v)}><span className="status-badge muted">VTYT</span><strong>{v.name ?? v.code}</strong><span className="subline">{v.code} · {money(v.price_bh ?? v.price)}</span></button>)}
            {!found.techniques.length && !(found.drugs ?? []).length && !(found.vtyt ?? []).length ? <p className="empty-state compact">Không thấy trong danh mục kỹ thuật, thuốc, vật tư của bệnh viện.</p> : null}
          </div>
        ) : null}
        {rows.length ? (
          <div className="table-wrap"><table className="bhyt-case-items">
            <thead><tr><th>STT</th><th>Dịch vụ / thuốc</th><th>Số lượng</th><th>Đơn giá BHYT</th><th></th></tr></thead>
            <tbody>{rows.map((r, i) => (
              <tr key={r.key}>
                <td>{i + 1}</td>
                <td>
                  <span className={`status-badge ${r.kind === "THUOC" ? "warning" : r.kind === "VTYT" ? "muted" : "info"}`}>{r.kind === "THUOC" ? "Thuốc" : r.kind}</span> <strong>{r.name}</strong>
                  <span className="subline">Mã gửi kiểm: {r.code}{r.kind === "THUOC" && r.route ? ` · ${r.route}` : ""}</span>
                  {r.open ? (
                    <div className="bhyt-case-more">
                      {r.equivs && r.equivs.length > 1 ? <label><span>Mã tương đương</span><select value={r.code} onChange={(e) => { const eq = r.equivs!.find((x) => x.code === e.target.value); upd(r.key, { code: e.target.value, name: eq?.name || r.name, unit_price: eq?.price_bhyt ?? r.unit_price }); }}>{r.equivs.map((e) => <option key={e.code} value={e.code}>{e.code} · {e.name ?? ""} · {money(e.price_bhyt)}</option>)}</select></label> : null}
                      {r.kind === "THUOC" && r.brands && r.brands.length > 1 ? <label><span>Tên thuốc</span><select value={r.name} onChange={(e) => upd(r.key, { name: e.target.value })}>{r.brands.map((b) => <option key={b}>{b}</option>)}</select></label> : null}
                      {r.kind === "THUOC" ? <label><span>Đường dùng</span><input value={r.route ?? ""} onChange={(e) => upd(r.key, { route: e.target.value || null })} placeholder="Uống, Tiêm, Tiêm truyền…" list={`routes-${r.key}`} /><datalist id={`routes-${r.key}`}>{(r.routes ?? []).map((x) => <option key={x.route} value={x.route} />)}</datalist></label> : null}
                      {r.kind === "THUOC" ? <label><span>Liều dùng</span><input value={r.dose ?? ""} onChange={(e) => upd(r.key, { dose: e.target.value || null })} placeholder="Ví dụ 1 viên x 2 lần/ngày" /></label> : null}
                      {r.kind === "THUOC" ? <label><span>Số ngày dùng thuốc</span><input inputMode="numeric" value={r.drug_days ?? ""} onChange={(e) => upd(r.key, { drug_days: num(e.target.value) })} /></label> : null}
                      <label><span>Tỷ lệ thanh toán (%)</span><input inputMode="numeric" value={r.pay_ratio ?? ""} onChange={(e) => upd(r.key, { pay_ratio: num(e.target.value) })} placeholder="Ví dụ 100, albumin 70" /></label>
                      <label><span>Ngày y lệnh riêng</span><VnDateInput value={r.order_date ?? ""} onChange={(e) => upd(r.key, { order_date: e.target.value || null })} /></label>
                      {r.kind !== "THUOC" ? <label><span>Người thực hiện (mã CCHN)</span><input value={r.performing_staff ?? ""} onChange={(e) => upd(r.key, { performing_staff: e.target.value || null })} /></label> : null}
                      {r.kind === "DVKT" ? <label><span>Mã máy</span><input value={r.device_code ?? ""} onChange={(e) => upd(r.key, { device_code: e.target.value || null })} /></label> : null}
                      {r.kind === "DVKT" ? <label><span>Kết quả xét nghiệm</span><input value={r.result_value ?? ""} onChange={(e) => upd(r.key, { result_value: e.target.value || null })} placeholder="Ví dụ eGFR 25" /></label> : null}
                    </div>
                  ) : null}
                </td>
                <td><input className="bhyt-case-num" inputMode="decimal" aria-label="Số lượng" value={r.quantity ?? ""} onChange={(e) => upd(r.key, { quantity: num(e.target.value) })} /></td>
                <td><input className="bhyt-case-num" inputMode="numeric" aria-label="Đơn giá BHYT" value={r.unit_price ?? ""} onChange={(e) => upd(r.key, { unit_price: num(e.target.value) })} /></td>
                <td className="bhyt-case-actions"><button type="button" className="button small secondary" aria-expanded={!!r.open} onClick={() => upd(r.key, { open: !r.open })}>{r.open ? "Thu gọn" : "Thêm chi tiết"}</button><button type="button" className="button small danger" onClick={() => { setRows((rs) => rs.filter((x) => x.key !== r.key)); setRes(null); }}>Bỏ</button></td>
              </tr>
            ))}</tbody>
          </table></div>
        ) : <p className="tiny muted">Chưa có mục nào. Thêm được nhiều dịch vụ, thuốc, vật tư cùng ca để kiểm cả quy tắc đi kèm, không thanh toán đồng thời.</p>}
        {sheets.length ? (
          <div className="bhyt-case-sheets" ref={sheetRef} aria-live="polite">
            {kaseReady && res ? (
              <div className={`alert ${sheetFail || res.verdict === "FAIL" ? "error" : !sheetUnknown && res.verdict === "PASS" ? "success" : "warning"}`}>
                <strong>{sheetFail ? `${sheetFail}/${sheets.length} mục chưa đủ điều kiện thanh toán.` : sheetUnknown ? `Chưa kiểm được đủ ${sheetUnknown}/${sheets.length} mục.` : res.verdict === "PASS" ? "Các mục đủ điều kiện theo dữ liệu đã nhập." : "Chưa thấy mục nào thiếu điều kiện."}</strong>{" "}
                {res.unknown ? `Còn ${res.unknown} quy tắc chưa kiểm được${hintsAll.length ? `; nhập thêm ${hintsAll.map((h) => h.charAt(0).toLowerCase() + h.slice(1)).join(", ")} để kiểm tiếp` : ""}.` : ""}
              </div>
            ) : null}
            {sheets.map(({ r, sheet }) => <PaySheetCard key={r.key} sheet={sheet} sub={`Số lượng ${r.quantity ?? 1} · đơn giá ${money(r.unit_price)}`} open={kaseReady ? sheet.verdict !== "OK" : sheets.length === 1} onAddCompanion={(v) => addCompanion(v, r.code)} />)}
            {!kaseReady ? <p className="tiny muted">Phiếu đang ghi điều kiện chung. Nhập ICD ở mục 2 và bấm Kiểm ca này để phiếu kết luận theo ca.</p> : null}
          </div>
        ) : null}

        <h3>2. Chẩn đoán và thông tin ca</h3>
        <div className="form-grid bhyt-case-grid">
          <label><span>ICD chính *</span><input value={c.icd_main} onChange={set("icd_main")} placeholder="Ví dụ E11" aria-required="true" /></label>
          <label><span>ICD kèm theo</span><input value={c.icd_other} onChange={set("icd_other")} placeholder="Cách nhau bằng dấu ; (ví dụ I10;N18.3)" /></label>
          <label><span>Ngày y lệnh</span><VnDateInput value={c.order_date} onChange={set("order_date")} /></label>
          <label><span>Khoa</span><select value={c.department} onChange={set("department")}><option value="">Chưa chọn</option>{departments.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}</select></label>
          <label><span>Loại khám chữa bệnh</span><select value={c.visit_type} onChange={set("visit_type")}>{VISIT_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        </div>
        <details className="bhyt-case-extra">
          <summary>Thông tin thêm (không bắt buộc): người bệnh, thẻ, ngày vào ra, người chỉ định</summary>
          <div className="form-grid bhyt-case-grid">
            <label><span>Ngày sinh</span><VnDateInput value={c.birth_date} onChange={set("birth_date")} /></label>
            <label><span>Tuổi (khi không có ngày sinh)</span><input inputMode="numeric" value={c.age_years} onChange={set("age_years")} /></label>
            <label><span>Giới tính</span><select value={c.gender} onChange={set("gender")}><option value="">Chưa chọn</option><option value="1">Nam</option><option value="2">Nữ</option><option value="3">Chưa xác định</option></select></label>
            <label><span>Cân nặng (kg)</span><input inputMode="decimal" value={c.weight_kg} onChange={set("weight_kg")} /></label>
            <label><span>Mã thẻ BHYT</span><input value={c.card_no} onChange={set("card_no")} /></label>
            <label><span>Mã đối tượng KCB</span><input value={c.kcb_object_code} onChange={set("kcb_object_code")} placeholder="Ví dụ 1.1, 2, 3.3" /></label>
            <label><span>Mức hưởng (%)</span><input inputMode="numeric" value={c.benefit_rate} onChange={set("benefit_rate")} placeholder="Ví dụ 80" /></label>
            <label><span>Ngày vào viện</span><VnDateInput value={c.admit_date} onChange={set("admit_date")} /></label>
            <label><span>Ngày ra viện</span><VnDateInput value={c.discharge_date} onChange={set("discharge_date")} /></label>
            <label><span>Người chỉ định (mã CCHN)</span><input value={c.ordering_staff} onChange={set("ordering_staff")} /></label>
            <label><span>Người thực hiện (mã CCHN)</span><input value={c.performing_staff} onChange={set("performing_staff")} /></label>
          </div>
        </details>
        <div className="bhyt-case-run"><button type="button" className="button primary" disabled={busy} onClick={run}>{busy ? "Đang kiểm…" : "Kiểm ca này"}</button></div>
        {err ? <div className="alert error" role="alert">{err}</div> : null}

        {res && groups && ran ? (
          <details className="bhyt-case-result bhyt-case-group">
            <summary>Chi tiết theo từng quy tắc rà soát: {res.fail} không đạt, {res.pass} đạt, {res.unknown} chưa kiểm được</summary>
            {groups.fail.length ? <RuleTable title={`Không đạt (${groups.fail.length})`} rules={groups.fail} kind="fail" /> : null}
            {groups.input.length ? <RuleTable title={`${NEED_LABEL.INPUT} (${groups.input.length})`} rules={groups.input} kind="input" /> : null}
            {groups.catalog.length ? <RuleTable title={`${NEED_LABEL.CATALOG} (${groups.catalog.length})`} rules={groups.catalog} kind="catalog" /> : null}
            {groups.file.length ? <RuleTable title={`${NEED_LABEL.FILE} (${groups.file.length})`} rules={groups.file} kind="catalog" /> : null}
            {groups.pass.length ? <RuleTable title={`Đạt (${groups.pass.length})`} rules={groups.pass} kind="pass" /> : null}
            <p className="tiny muted">{res.not_applicable} quy tắc không áp dụng cho ca này, {res.disabled} quy tắc đang tắt ở Cấu hình nên không tính. Kết quả chỉ để cảnh báo, không kết luận xuất toán.</p>
          </details>
        ) : null}
      </div>
    </section>
  );
}

function RuleTable({ title, rules, kind }: { title?: string; rules: CheckRuleResult[]; kind: "fail" | "input" | "catalog" | "pass" }) {
  const col3 = kind === "fail" ? "Vì sao" : kind === "input" ? "Cần nhập thêm" : kind === "pass" ? "Kết quả" : "Lý do";
  return (
    <>
      {title ? <h3>{title}</h3> : null}
      <div className="table-wrap"><table className="bhyt-case-rules">
        <thead><tr><th>STT</th><th>Quy tắc</th><th>{col3}</th>{kind === "fail" ? <th>Cần làm</th> : null}</tr></thead>
        <tbody>{rules.map((r, i) => (
          <tr key={r.code}>
            <td data-label="STT">{i + 1}</td>
            <td data-label="Quy tắc">{r.label}<span className="subline">{r.code}</span></td>
            <td data-label={col3}>{kind === "fail" ? r.findings.map((f, j) => <span key={j} className="bhyt-case-why">{f.item ? <strong>{f.item}: </strong> : null}{f.description}</span>)
              : kind === "input" ? <><strong>{r.hint.join(", ")}</strong><span className="subline">{r.reasons.join(" ")}</span></>
              : kind === "pass" ? <span className="status-badge success">Đạt</span>
              : <span className="subline">{r.reasons.join(" ") || "—"}</span>}</td>
            {kind === "fail" ? <td data-label="Cần làm"><span className="subline">{r.guide || "—"}</span></td> : null}
          </tr>
        ))}</tbody>
      </table></div>
    </>
  );
}
