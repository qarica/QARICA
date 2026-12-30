import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BrowserPrintButton } from "@/components/browser-print-button";
import { hasAnyPermission, requireUserContext } from "@/lib/auth";
import {
  CHECK_LABEL, CONCLUSIONS, CONCLUSION_LABEL, CONCLUSION_SHORT, COUNCIL_SELECT, ITEM_SELECT, ITEM_TYPE_LABEL, ITEM_TYPE_SHORT, ROUND_SELECT, SECTION_TITLE,
  applicableCriteria, councilOrder, dmy, hhmm, isoToVnParts, normalizeCriteria, renderRequirement, sortItems, type CheckValue, type ItemRow,
} from "@/lib/research-acceptance";
import { createClient } from "@/lib/supabase/server";
import { DOC_CSS, DOC_KINDS, docItems, renderDoc, type DocKind } from "@/lib/research-acceptance-docs";
import { MEMBER_SELECT, SCORE_SELECT, membersLine, normalizeDecisionSettings, normalizeScoreForms } from "@/lib/research-acceptance-scoring";

// Bản in của đợt nghiệm thu: Phiếu kiểm tra hồ sơ và sàng lọc (view=sheet&item=), Phụ lục bảng tổng hợp (view=appendix), Lịch báo cáo (view=schedule),
// Bảng điểm / Biên bản họp / Quyết định công nhận (view=score|minutes|decision, kèm &item= một hồ sơ, hoặc &council= / không kèm: in hàng loạt),
// Trọn bộ hồ sơ (view=all&item=).
// Đọc theo RLS của người dùng (projects.view/projects.manage trong tổ chức).
export default async function AcceptancePrintPage({ searchParams }: { searchParams: Promise<{ round?: string; view?: string; item?: string; eligible?: string; council?: string }> }) {
  const { user, organization } = await requireUserContext();
  if (!hasAnyPermission(user, ["projects.view", "projects.manage"])) redirect("/dashboard?forbidden=1");
  const sp = await searchParams;
  if (!sp.round) notFound();
  const supabase = await createClient();
  const { data: roundRaw } = await supabase.from("research_acceptance_rounds").select(ROUND_SELECT).eq("id", sp.round).maybeSingle();
  if (!roundRaw) notFound();
  const round = { ...(roundRaw as any), criteria: normalizeCriteria((roundRaw as any).criteria), score_forms: normalizeScoreForms((roundRaw as any).score_forms), decision_settings: normalizeDecisionSettings((roundRaw as any).decision_settings) };
  const [{ data: itemsRaw }, { data: councilsRaw }, { data: deps }] = await Promise.all([
    supabase.from("research_acceptance_items").select(ITEM_SELECT).eq("round_id", round.id),
    supabase.from("research_acceptance_councils").select(COUNCIL_SELECT).eq("round_id", round.id).order("sort_order"),
    supabase.from("departments").select("id,name").eq("organization_id", user.organizationId),
  ]);
  const items = sortItems((itemsRaw ?? []) as ItemRow[]);
  const councils = (councilsRaw ?? []) as any[];
  const [{ data: membersRaw }, { data: scoresRaw }] = await Promise.all([
    councils.length ? supabase.from("research_acceptance_council_members").select(MEMBER_SELECT).in("council_id", councils.map((c) => c.id)) : Promise.resolve({ data: [] as any[] }),
    items.length ? supabase.from("research_acceptance_scores").select(SCORE_SELECT).in("item_id", items.map((i) => i.id)) : Promise.resolve({ data: [] as any[] }),
  ]);
  const members = ((membersRaw ?? []) as any[]);
  const scores = ((scoresRaw ?? []) as any[]).map((x) => ({ ...x, total: Number(x.total) }));
  const depName = new Map(((deps ?? []) as any[]).map((d) => [d.id, d.name]));
  const deptOf = (it: ItemRow) => (it.department_id ? depName.get(it.department_id) ?? "" : it.department_text ?? "");
  const councilName = new Map(councils.map((c) => [c.id, c.name]));
  const orgName = organization?.name || "";
  const docView = sp.view === "all" || (DOC_KINDS as readonly string[]).includes(sp.view ?? "");
  const view = sp.view === "schedule" || sp.view === "sheet" ? sp.view : docView ? "doc" : "appendix";
  const box = (on: boolean) => (on ? "☒" : "☐");

  let body: React.ReactNode;
  if (view === "doc") {
    const targets = sp.item ? items.filter((x) => x.id === sp.item && x.council_id) : docItems(items, councils, sp.council || null);
    if (sp.item && !targets.length) notFound();
    const kinds: DocKind[] = sp.view === "all" ? ["score", "minutes", "decision"] : [sp.view as DocKind];
    const html = targets.flatMap((it) => kinds.map((k) => renderDoc(k, { round, orgName, item: it, council: councils.find((c) => c.id === it.council_id) ?? null, members, scores, deptName: deptOf(it) })));
    body = html.length ? <div className="rad-wrap">{html.map((h, i) => <div key={i} className={i ? "rad-page-break" : undefined} dangerouslySetInnerHTML={{ __html: h }} />)}</div>
      : <p className="muted">Chưa có hồ sơ nào được phân bổ hội đồng.</p>;
  } else if (view === "sheet") {
    const it = items.find((x) => x.id === sp.item);
    if (!it) notFound();
    const crit = applicableCriteria(round.criteria, it.item_type);
    const p = isoToVnParts(it.submitted_at);
    body = <article className="rap-sheet">
      <div className="rap-title" role="heading" aria-level={1}>PHIẾU KIỂM TRA HỒ SƠ VÀ SÀNG LỌC BÁO CÁO<br />ĐỀ TÀI NCKH / SÁNG KIẾN CẢI TIẾN NĂM {round.work_year}</div>
      <p className="rap-sub">(Phục vụ kiểm duyệt, đánh giá điều kiện hồ sơ trước khi trình Hội đồng Nghiệm thu năm {round.work_year})</p>
      <h2>I. THÔNG TIN CHUNG VỀ HỒ SƠ ĐĂNG KÝ NGHIỆM THU</h2>
      <ol className="rap-info">
        <li>Loại hình sản phẩm: {box(it.item_type === "NCKH")} Đề tài Nghiên cứu khoa học (NCKH) &nbsp; {box(it.item_type === "SKCT")} Sáng kiến Cải tiến chất lượng (SKCT)</li>
        <li>Tên Đề tài / Sáng kiến cải tiến: <b>{it.title}</b></li>
        <li>Mã số đăng ký{round.registration_decision_ref ? ` (theo ${round.registration_decision_ref})` : ""}: <b>{it.reg_code || "……"}</b></li>
        <li>Đơn vị thực hiện (Khoa / Phòng / Bộ phận): <b>{deptOf(it) || "……"}</b></li>
        <li>Chủ nhiệm đề tài / Người phụ trách chính: <b>{it.lead_name || "……"}</b></li>
        <li>Thời gian nộp hồ sơ thực tế: <b>{it.submitted_at ? `${p.time.replace(":", " giờ ")} phút, ngày ${dmy(p.date)}` : "……"}</b>{round.submit_deadline ? ` (Hạn chót quy định: ${hhmm(round.submit_deadline_time)} ngày ${dmy(round.submit_deadline)})` : ""}</li>
        <li>Hình thức nộp hồ sơ: {box(it.submit_email)} Tệp điện tử{round.submit_email ? ` (Email: ${round.submit_email})` : ""} &nbsp; {box(it.submit_paper)} Bản giấy có xác nhận</li>
      </ol>
      <h2>II. TIÊU CHÍ KIỂM TRA BẢN NỘP HỒ SƠ VÀ SÀNG LỌC ĐO LƯỜNG BẮT BUỘC</h2>
      {(["FORM", it.item_type, "CONTENT"] as const).map((sec) => {
        const list = crit.filter((c) => c.section === sec);
        if (!list.length) return null;
        return <section key={sec}>
          <h3>{SECTION_TITLE[sec]}</h3>
          <table><thead><tr><th>STT</th><th>Tiêu chí</th><th>Chỉ số đo lường / Yêu cầu đạt chuẩn</th><th>Kết quả</th></tr></thead>
            <tbody>{list.map((c, i) => <tr key={c.key}><td className="c">{i + 1}</td><td>{c.title}</td><td>{renderRequirement(c.requirement, round)}</td>
              <td className="opts">{c.options.map((o: CheckValue) => <div key={o}>{box(it.checks?.[c.key] === o)} {CHECK_LABEL[o]}</div>)}</td></tr>)}</tbody></table>
        </section>;
      })}
      {it.check_note ? <p><b>Ghi chú kiểm tra:</b> {it.check_note}</p> : null}
      <h2>IV. KẾT LUẬN VÀ KIẾN NGHỊ SÀNG LỌC CỦA TỔ QUẢN LÝ CHẤT LƯỢNG</h2>
      <p>Căn cứ kết quả kiểm tra hình thức và thẩm định nội dung, Tổ Quản lý chất lượng kết luận:</p>
      {CONCLUSIONS.map((cc, i) => <div key={cc} className="rap-concl">
        <b>{box(it.conclusion === cc)} {i + 1}. {CONCLUSION_LABEL[cc].toUpperCase()} {cc !== "NEEDS_SUPPLEMENT" ? `NĂM ${round.work_year}` : ""}</b>
        {cc === "ELIGIBLE" ? <div className="muted">(Đưa vào Danh sách chính thức gửi Hội đồng{round.official_list_date ? ` đọc trước ngày ${dmy(round.official_list_date)}` : ""}{round.session_date ? ` và báo cáo ngày ${dmy(round.session_date)}` : ""}).</div> : null}
        {cc === "NEEDS_SUPPLEMENT" ? <><div className="muted">Hạn chót nộp bản hoàn thiện: trước {hhmm(round.supplement_deadline_time)} ngày {dmy(round.supplement_deadline) || "……"}.</div><div>- Các nội dung yêu cầu bổ sung/chỉnh sửa: {it.conclusion === cc ? it.supplement_request : "……"}</div></> : null}
        {cc === "INELIGIBLE" ? <div>- Lý do không đủ điều kiện: {it.conclusion === cc ? it.ineligible_reason : "……"}</div> : null}
      </div>)}
      <p className="rap-date">{it.checked_on ? `Ngày kiểm tra: ${dmy(it.checked_on)}` : ""}</p>
      <div className="rap-sign"><div><b>CHỦ NHIỆM ĐỀ TÀI</b><span>{it.lead_name || ""}</span></div><div><b>CÁN BỘ KIỂM TRA</b><span>{it.checked_by_name || ""}</span></div><div><b>PHÒNG KẾ HOẠCH TỔNG HỢP</b><span /></div></div>
    </article>;
  } else if (view === "schedule") {
    body = <article>
      <div className="rap-title" role="heading" aria-level={1}>LỊCH BÁO CÁO NGHIỆM THU ĐỀ TÀI NCKH VÀ SÁNG KIẾN CẢI TIẾN NĂM {round.work_year}</div>
      <p className="rap-sub">{round.session_date ? `Ngày ${dmy(round.session_date)}, từ ${hhmm(round.day_start)} đến ${hhmm(round.day_end)}. ` : ""}Mỗi hồ sơ {round.present_minutes} phút trình bày, {round.discuss_minutes} phút trao đổi; chủ nhiệm có mặt trước giờ báo cáo ít nhất {round.arrive_before_minutes} phút.</p>
      {councils.map((c) => {
        const list = councilOrder(items.filter((x) => x.council_id === c.id));
        return <section key={c.id}>
          <h2>{c.name}{c.location ? ` - ${c.location}` : ""}</h2>
          {membersLine(members, c.id) ? <p className="muted">{membersLine(members, c.id)}</p> : null}
          <table><thead><tr><th>TT</th><th>Giờ</th><th>Mã số</th><th>Tên đề tài / sáng kiến</th><th>Loại</th><th>Khoa / Phòng</th><th>Chủ nhiệm</th></tr></thead>
            <tbody>{list.map((it, i) => <tr key={it.id}><td className="c">{it.present_order ?? i + 1}</td><td className="nw">{it.slot_start ? `${hhmm(it.slot_start)} - ${hhmm(it.slot_end)}` : ""}</td><td>{it.reg_code}</td><td>{it.title}</td><td>{ITEM_TYPE_SHORT[it.item_type]}</td><td>{deptOf(it)}</td><td>{it.lead_name}</td></tr>)}
              {!list.length ? <tr><td colSpan={7} className="c muted">Chưa phân bổ hồ sơ.</td></tr> : null}</tbody></table>
        </section>;
      })}
    </article>;
  } else {
    const eligibleOnly = sp.eligible === "1";
    const rows = eligibleOnly ? items.filter((it) => it.conclusion === "ELIGIBLE") : items;
    body = <article>
      <div className="rap-title" role="heading" aria-level={1}>PHỤ LỤC<br />BẢNG TỔNG HỢP KẾT QUẢ SÀNG LỌC VÀ DANH SÁCH SKCT, NCKH<br />ĐỦ ĐIỀU KIỆN TRÌNH HỘI ĐỒNG NGHIỆM THU NĂM {round.work_year}</div>
      <p className="rap-sub">(Tổng hợp kết quả kiểm duyệt hồ sơ{round.screening_cutoff_date ? ` tính đến ngày ${dmy(round.screening_cutoff_date)}` : ""}{eligibleOnly ? " - danh sách đủ điều kiện" : ""})</p>
      <table><thead><tr><th>STT</th><th>Mã số</th><th>Tên Đề tài / Sáng kiến cải tiến</th><th>Loại hình</th><th>Khoa / Phòng chủ trì</th><th>Kết quả kiểm duyệt</th><th>Hội đồng phân bổ</th></tr></thead>
        <tbody>{rows.map((it, i) => <tr key={it.id}><td className="c">{i + 1}</td><td>{it.reg_code}</td><td>{it.title}</td><td>{ITEM_TYPE_SHORT[it.item_type]}</td><td>{deptOf(it)}</td><td>{it.conclusion ? CONCLUSION_SHORT[it.conclusion] : "Chưa kiểm tra"}</td><td>{it.council_id ? councilName.get(it.council_id) : ""}</td></tr>)}
          {!rows.length ? <tr><td colSpan={7} className="c muted">Chưa có hồ sơ.</td></tr> : null}</tbody></table>
      <p className="muted">Tổng: {rows.filter((r) => r.item_type === "NCKH").length} {ITEM_TYPE_LABEL.NCKH.toLowerCase()}, {rows.filter((r) => r.item_type === "SKCT").length} {ITEM_TYPE_LABEL.SKCT.toLowerCase()}.</p>
    </article>;
  }

  return <div className="rap-page">
    <style>{`
      .rap-page{max-width:980px;margin:0 auto;background:#fff;color:#111827;padding:26px 30px;box-shadow:0 8px 24px rgba(15,23,42,.08);font-family:"Times New Roman",Times,serif;font-size:14px;line-height:1.45}
      .rap-page,.rap-page :is(h2,h3,p,li,td,th,div,b,span){font-family:"Times New Roman",Times,serif!important;letter-spacing:0!important}
      .rap-page h2,.rap-page h3{color:#111!important}
      .rap-page .rap-toolbar{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:16px;font-family:inherit}
      .rap-page .rap-toolbar a{color:#1D4ED8;font-weight:700;text-decoration:none;font-family:system-ui,sans-serif;font-size:13px}
      .rap-page .dpp-print{border:1px solid #1D4ED8;background:#1D4ED8;color:#fff;border-radius:10px;padding:9px 12px;font-size:13px;font-weight:700;cursor:pointer;font-family:system-ui,sans-serif}
      .rap-page .rap-org{font-weight:700;text-transform:uppercase;font-size:13px}
      .rap-page .rap-title{text-align:center;font-size:17px;font-weight:700;margin:14px 0 4px;line-height:1.4}
      .rap-page h2{font-size:14px;margin:16px 0 6px}
      .rap-page h3{font-size:14px;margin:12px 0 6px;font-style:italic}
      .rap-page .rap-sub{text-align:center;font-style:italic;margin:0 0 10px}
      .rap-page table{width:100%;border-collapse:collapse;margin:6px 0 10px}
      .rap-page th,.rap-page td{border:1px solid #333!important;padding:5px 7px!important;font-size:13px!important;vertical-align:top;text-transform:none!important;background:none!important;color:#111!important;white-space:normal;letter-spacing:0!important}
      .rap-page th{font-weight:700;text-align:center}
      .rap-page td.c{text-align:center}.rap-page td.nw{white-space:nowrap}
      .rap-page td.opts{white-space:nowrap}
      .rap-page .rap-info{margin:0;padding-left:20px}.rap-page .rap-info li{margin:3px 0}
      .rap-page .rap-concl{margin:6px 0}
      .rap-page .muted{color:#475569;font-style:italic}
      .rap-page .rap-date{text-align:right;font-style:italic;margin-top:12px}
      .rap-page .rap-sign{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;text-align:center;margin-top:18px;min-height:110px}
      .rap-page .rap-sign div{display:flex;flex-direction:column;justify-content:space-between}
      ${DOC_CSS}
      .rap-page .rad-doc table.rad-table tr :is(th,td),.rap-page .rad-doc table.rad-table tbody tr:last-child td{border:1px solid #333!important;color:#111!important}
      .rap-page .rad-doc table.rad-table th{font-weight:700!important;text-align:center}
      .rap-page .rad-page-break{break-before:page;border-top:1px dashed #cbd5e1;margin-top:28px;padding-top:20px}
      @media print{.rap-page .rad-page-break{border-top:0;margin-top:0;padding-top:0}}
      @media print{@page{size:A4;margin:14mm}body{background:#fff!important}.sidebar,.topbar,.workspace-strip,.mobile-bottom-nav,.global-back-bar,.route-progress,.no-print{display:none!important}.main-shell{margin:0!important;padding:0!important}.content{padding:0!important;margin:0!important;max-width:none!important}.rap-page{box-shadow:none!important;max-width:none!important;margin:0!important;padding:0!important}.rap-page tr{break-inside:avoid}}
    `}</style>
    <div className="rap-toolbar no-print"><Link href={`/improvement/acceptance?round=${round.id}`}>← Quay lại đợt nghiệm thu</Link><BrowserPrintButton /></div>
    {view !== "doc" ? <div className="rap-org">{orgName}<br />TỔ QUẢN LÝ CHẤT LƯỢNG</div> : null}
    {body}
  </div>;
}
