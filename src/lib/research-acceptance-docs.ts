// Văn bản của buổi nghiệm thu dựng thành HTML: Bảng tổng hợp điểm chấm, Biên bản họp Hội đồng, Quyết định công nhận.
// Một bộ dựng dùng chung cho trang in (trình duyệt → PDF) và file Word (.doc), nên hai bản luôn giống nhau.
// Mọi chữ lấy từ dữ liệu đều được escape. Thuần hàm, chỉ import tương đối.

import { ITEM_TYPE_LABEL, dmy, hhmm, type CouncilRow, type ItemRow } from "./research-acceptance";
import {
  MEMBER_ROLE_LABEL, autoConclusion, bandsText, chairOf, fmtScore, groupTotal, longDate, refWithDate, secretaryOf, sortMembers, summarizeItemScores,
  type DecisionSettings, type MemberRow, type ScoreForms, type ScoreRow,
} from "./research-acceptance-scoring";

export const DOC_KINDS = ["score", "minutes", "decision"] as const;
export type DocKind = (typeof DOC_KINDS)[number];
export const DOC_KIND_LABEL: Record<DocKind, string> = { score: "Bảng điểm", minutes: "Biên bản họp", decision: "Quyết định" };

export function esc(value: unknown) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch] || ch));
}
const nl = (v: unknown) => esc(v).replace(/\r?\n/g, "<br>");
const pad2 = (n: number | null | undefined) => String(n ?? 0).padStart(2, "0");

export type DocContext = {
  round: { work_year: number; registration_decision_ref: string | null; council_decision_ref: string | null; council_decision_date: string | null; session_date: string | null; day_start: string | null; score_forms: ScoreForms; decision_settings: DecisionSettings };
  orgName: string;
  item: ItemRow;
  council: CouncilRow | null;
  members: MemberRow[];
  scores: ScoreRow[];
  deptName: string;
};

const typeWord = (it: ItemRow) => (it.item_type === "SKCT" ? "sáng kiến cải tiến" : "đề tài nghiên cứu khoa học");
const orgLines = (ctx: DocContext) => {
  const s = ctx.round.decision_settings;
  return [s.org_parent, s.org_name || ctx.orgName].filter(Boolean);
};
const placeDate = (ctx: DocContext, date: string | null | undefined) => `${esc(ctx.round.decision_settings.place ? `${ctx.round.decision_settings.place}, ` : "")}${longDate(date)}`;

function header(ctx: DocContext, numberLine: string | null, date: string | null | undefined) {
  const lines = orgLines(ctx);
  return `<table class="rad-head"><tr>
    <td>${lines.map((l, i) => `<div${i === lines.length - 1 ? ' class="b u"' : ""}>${esc(l.toUpperCase())}</div>`).join("")}${numberLine !== null ? `<div class="num">Số: ${esc(numberLine || "........")}</div>` : ""}</td>
    <td><div class="b">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div><div class="b u">Độc lập - Tự do - Hạnh phúc</div><div class="i">${placeDate(ctx, date)}</div></td>
  </tr></table>`;
}

function signBlock(left: { title: string; name: string } | null, right: { title: string; name: string }) {
  const cell = (s: { title: string; name: string } | null) => (s ? `<td><div class="b">${esc(s.title)}</div><div class="i">(Ký, ghi rõ họ tên)</div><div class="sign-space"></div><div class="b">${esc(s.name)}</div></td>` : "<td></td>");
  return `<table class="rad-sign"><tr>${cell(left)}${cell(right)}</tr></table>`;
}

function leadText(it: ItemRow) {
  return [it.lead_name, it.members ? `Cộng sự: ${it.members}` : ""].filter(Boolean).join("; ");
}

export function renderScoreSheet(ctx: DocContext) {
  const { item: it, round } = ctx;
  const form = round.score_forms[it.item_type];
  const sum = summarizeItemScores(it, ctx.members, ctx.scores, round.score_forms);
  const chair = chairOf(ctx.members, it.council_id);
  const sec = secretaryOf(ctx.members, it.council_id);
  const head = form.groups.map((g) => `<th>${esc(g.title)}<br><span class="i">(Tối đa ${g.max}đ)</span></th>`).join("");
  const rows = sum.sheets.map((s, i) => `<tr><td class="c">${i + 1}</td><td>${esc(s.member.full_name)}</td><td>${esc(MEMBER_ROLE_LABEL[s.member.role])}</td>${form.groups.map((g) => `<td class="c">${fmtScore(groupTotal(g, s.scores))}</td>`).join("")}<td class="c b">${fmtScore(s.total)}</td></tr>`).join("");
  const missing = sum.expected - sum.count;
  const comments = sum.sheets.filter((s) => s.comment);
  return `<section class="rad-doc">${header(ctx, null, it.meeting_date ?? round.session_date)}
    <div class="rad-h1" role="heading" aria-level="1">BẢNG TỔNG HỢP ĐIỂM CHẤM NGHIỆM THU</div><p class="sub">${esc(ITEM_TYPE_LABEL[it.item_type])}</p>
    <p><b>Tên ${esc(typeWord(it))}:</b> ${esc(it.title)}</p>
    <p><b>Mã số:</b> ${esc(it.reg_code || "")} &nbsp;&nbsp; <b>Khoa/Phòng:</b> ${esc(ctx.deptName)}</p>
    <p><b>Chủ nhiệm / Tác giả:</b> ${esc(leadText(it))}</p>
    <p><b>Hội đồng:</b> ${esc(ctx.council ? `${ctx.council.name}${ctx.council.location ? ` - ${ctx.council.location}` : ""}` : "Chưa phân bổ")}</p>
    <table class="rad-table"><thead><tr><th>STT</th><th>Họ và tên thành viên</th><th>Vai trò</th>${head}<th>Tổng<br>(/${form.max})</th></tr></thead>
    <tbody>${rows || `<tr><td colspan="${4 + form.groups.length}" class="c i">Chưa có phiếu chấm.</td></tr>`}
    <tr><td colspan="${3 + form.groups.length}" class="b">ĐIỂM TRUNG BÌNH CỘNG (${sum.count}/${sum.expected} phiếu)</td><td class="c b">${fmtScore(sum.average)}</td></tr></tbody></table>
    <p><b>Điểm trung bình cộng:</b> ${sum.average === null ? "chưa có" : `${fmtScore(sum.average)} / ${form.max} điểm`}${sum.grade ? ` — <b>Xếp loại:</b> ${esc(sum.grade.label)}` : ""}${missing > 0 ? ` <span class="i">(còn ${missing} thành viên chưa chấm)</span>` : ""}</p>
    <p class="i">Thang xếp loại (${esc(ITEM_TYPE_LABEL[it.item_type])}, thang ${form.max} điểm): ${esc(bandsText(form))}.</p>
    <p><b>Ý kiến nhận xét của thành viên Hội đồng:</b></p>
    ${comments.length ? `<ul>${comments.map((s) => `<li><b>${esc(s.member.full_name)}</b> (${esc(MEMBER_ROLE_LABEL[s.member.role])}): ${nl(s.comment)}</li>`).join("")}</ul>` : "<p>- Không có ý kiến nhận xét bổ sung.</p>"}
    ${signBlock(chair ? { title: "CHỦ TỊCH HỘI ĐỒNG", name: chair.full_name } : { title: "CHỦ TỊCH HỘI ĐỒNG", name: "" }, { title: "THƯ KÝ", name: sec?.full_name ?? "" })}
  </section>`;
}

export function minutesConclusion(ctx: DocContext) {
  const it = ctx.item;
  const form = ctx.round.score_forms[it.item_type];
  const sum = summarizeItemScores(it, ctx.members, ctx.scores, ctx.round.score_forms);
  return it.council_conclusion?.trim() || autoConclusion(it.item_type, form, sum.average, sum.grade);
}

export function renderMinutes(ctx: DocContext) {
  const { item: it, round } = ctx;
  const form = round.score_forms[it.item_type];
  const sum = summarizeItemScores(it, ctx.members, ctx.scores, round.score_forms);
  const all = sortMembers(ctx.members.filter((m) => m.council_id === it.council_id));
  const chair = chairOf(ctx.members, it.council_id);
  const sec = secretaryOf(ctx.members, it.council_id);
  const present = it.present_count ?? all.length;
  const absent = it.absent_count ?? 0;
  const time = it.meeting_time ? hhmm(it.meeting_time) : hhmm(round.day_start);
  const [hh, mm] = (time || "..:..").split(":");
  const place = it.meeting_location || ctx.council?.location || "";
  const councilRef = refWithDate(round.council_decision_ref, round.council_decision_date);
  const judgeComments = sum.sheets.filter((s) => s.comment);
  const conclusion = minutesConclusion(ctx);
  return `<section class="rad-doc">${header(ctx, null, it.meeting_date ?? round.session_date)}
    <div class="rad-h1" role="heading" aria-level="1">BIÊN BẢN HỌP HỘI ĐỒNG</div><p class="sub">Nghiệm thu ${esc(it.item_type === "SKCT" ? "Sáng kiến cải tiến" : "Đề tài Nghiên cứu khoa học")}</p>
    <p><b>1. Tên ${esc(typeWord(it))}:</b> ${esc(it.title)}</p>
    <p><b>2. Mã số:</b> ${esc(it.reg_code || "")}</p>
    <p><b>3. Chủ nhiệm (và cộng sự nếu có):</b> ${esc(leadText(it))}</p>
    <p><b>4. Cơ quan chủ trì:</b> ${esc([round.decision_settings.org_name || ctx.orgName, ctx.deptName ? `(${ctx.deptName})` : ""].filter(Boolean).join(" "))}</p>
    <p><b>5. Thời gian, địa điểm họp:</b> Vào lúc ${esc(hh)} giờ ${esc(mm)} phút, ${longDate(it.meeting_date ?? round.session_date)}${place ? `, tại ${esc(place)}` : ""}${councilRef ? ` (theo Quyết định thành lập Hội đồng số ${esc(councilRef)})` : ""}.</p>
    <p><b>6. Số thành viên Hội đồng và người trình bày:</b> Tổng số ${pad2(all.length)} thành viên (Có mặt: ${pad2(present)} thành viên; Vắng mặt: ${pad2(absent)} thành viên). Người trình bày: ${esc(it.presenter || it.lead_name || "")}.</p>
    ${all.length ? `<ol>${all.map((m) => `<li><b>${esc(m.full_name)}</b> — ${esc(MEMBER_ROLE_LABEL[m.role])}${m.is_scorer ? "" : " (không chấm điểm)"}.</li>`).join("")}</ol>` : ""}
    <p><b>7. Kết quả chấm điểm trung bình:</b></p>
    <ul><li>Số phiếu chấm hợp lệ: ${sum.count}/${sum.expected} thành viên chấm điểm${sec ? " (Thư ký không chấm điểm)" : ""}.</li>
    <li>Điểm trung bình cộng: <b>${sum.average === null ? "chưa có" : `${fmtScore(sum.average)} / ${form.max} điểm`}</b>${sum.grade ? ` — Xếp loại${it.item_type === "NCKH" ? " kiến nghị" : ""}: <b>${esc(sum.grade.label)}</b>` : ""}.</li></ul>
    <p><b>8. Nhận xét và kết luận của Hội đồng:</b></p>
    <p>a) Nhận xét của Hội đồng:</p>
    ${judgeComments.length || it.council_comments ? `<ul>${judgeComments.map((s) => `<li><b>${esc(s.member.full_name)}</b> (${esc(MEMBER_ROLE_LABEL[s.member.role])}): ${nl(s.comment)}</li>`).join("")}${it.council_comments ? `<li>${nl(it.council_comments)}</li>` : ""}</ul>` : "<ul><li>Không có ý kiến góp ý bổ sung.</li></ul>"}
    <p>b) Kết luận của Hội đồng:</p><p>${nl(conclusion || "……")}</p>
    <p>Biên bản được thông qua trước toàn thể Hội đồng và nhất trí ký tên dưới đây./.</p>
    ${signBlock({ title: "CHỦ TỊCH HỘI ĐỒNG", name: chair?.full_name ?? "" }, { title: "THƯ KÝ", name: sec?.full_name ?? "" })}
  </section>`;
}

export function renderDecision(ctx: DocContext) {
  const { item: it, round } = ctx;
  const s = round.decision_settings;
  const form = round.score_forms[it.item_type];
  const sum = summarizeItemScores(it, ctx.members, ctx.scores, round.score_forms);
  const org = s.org_name || ctx.orgName;
  const councilRef = refWithDate(round.council_decision_ref, round.council_decision_date);
  const bases = [
    ...s.bases.split(/\r?\n/).map((x) => x.trim()).filter(Boolean),
    `Căn cứ Biên bản nghiệm thu ${typeWord(it)} của Hội đồng đánh giá, nghiệm thu${councilRef ? ` (thành lập theo Quyết định số ${councilRef})` : ""} họp ${longDate(it.meeting_date ?? round.session_date)};`,
    ...(round.registration_decision_ref ? [`Căn cứ Quyết định số ${round.registration_decision_ref} về việc giao nhiệm vụ thực hiện nghiên cứu khoa học, sáng kiến cải tiến năm ${round.work_year};`] : []),
  ];
  const funding = it.funding_source || s.funding_default;
  return `<section class="rad-doc">${header(ctx, it.decision_no ?? "", it.decision_date)}
    <div class="rad-h1" role="heading" aria-level="1">QUYẾT ĐỊNH</div><p class="sub b">Về việc công nhận ${it.item_type === "SKCT" ? "sáng kiến cải tiến" : "kết quả nghiệm thu đề tài nghiên cứu khoa học"}</p>
    <p class="c b">${esc((s.issuer || "GIÁM ĐỐC").toUpperCase())}${s.issuer && org && !s.issuer.toUpperCase().includes(org.toUpperCase()) ? ` ${esc(org.toUpperCase())}` : ""}</p>
    ${bases.map((b) => `<p class="i">${esc(b)}</p>`).join("")}
    ${s.proposer ? `<p class="i">${esc(s.proposer)}</p>` : ""}
    <p class="c b">QUYẾT ĐỊNH:</p>
    <p><b>Điều 1.</b> Công nhận kết quả nghiệm thu ${esc(typeWord(it))} với các nội dung cụ thể như sau:</p>
    <ul>
      <li><b>Tên ${esc(typeWord(it))}:</b> ${esc(it.title)}</li>
      <li><b>Mã số:</b> ${esc(it.reg_code || "")}</li>
      <li><b>Đơn vị chủ trì:</b> ${esc([org, ctx.deptName].filter(Boolean).join(" - "))}</li>
      <li><b>Chủ nhiệm (và cộng sự):</b> ${esc(leadText(it))}</li>
      <li><b>Thời gian thực hiện:</b> ${esc(it.implement_period || "................................")}</li>
      ${funding ? `<li><b>Nguồn kinh phí:</b> ${esc(funding)}</li>` : ""}
      <li><b>Kết quả đánh giá:</b> <b>${sum.average === null ? "chưa có điểm" : `${fmtScore(sum.average)}/${form.max} điểm`}${sum.grade ? ` — Xếp loại: ${esc(sum.grade.label)}` : ""}.</b></li>
    </ul>
    ${s.article2 ? `<p><b>Điều 2.</b> ${nl(s.article2)}</p>` : ""}
    ${s.article3 ? `<p><b>Điều 3.</b> ${nl(s.article3)}</p>` : ""}
    ${s.article4 ? `<p><b>Điều 4.</b> ${nl(s.article4)}</p>` : ""}
    <table class="rad-sign"><tr><td class="l"><div class="b i">Nơi nhận:</div><div class="small">${nl(s.recipients)}</div></td>
      <td><div class="b">${esc((s.signer_title || "GIÁM ĐỐC").toUpperCase())}</div><div class="sign-space"></div><div class="b">${esc(s.signer_name)}</div></td></tr></table>
  </section>`;
}

export function renderDoc(kind: DocKind, ctx: DocContext) {
  return kind === "score" ? renderScoreSheet(ctx) : kind === "minutes" ? renderMinutes(ctx) : renderDecision(ctx);
}

// Kiểu trình bày chung (A4, Times New Roman 13pt). Trang in bọc trong .rad-wrap; file Word dùng ngay ở body.
export const DOC_CSS = `
.rad-wrap .rad-doc,.rad-doc{font-family:"Times New Roman",Times,serif;font-size:13pt;line-height:1.45;color:#111}
.rad-doc :is(p,li,td,th,div,span,b){font-family:"Times New Roman",Times,serif!important;letter-spacing:0!important;color:#111!important}
.rad-doc .rad-h1{text-align:center;font-size:15pt;font-weight:700;margin:16px 0 2px}
.rad-doc p{margin:4px 0}
.rad-doc .sub{text-align:center;font-style:italic;margin:0 0 10px}
.rad-doc .c{text-align:center}.rad-doc .b{font-weight:700}.rad-doc .i{font-style:italic}.rad-doc .u{text-decoration:underline}.rad-doc .small{font-size:11pt}
.rad-doc table.rad-head{width:100%;border-collapse:collapse;margin:0 0 6px}
.rad-doc table.rad-head td{border:0!important;padding:0 4px!important;vertical-align:top;text-align:center;width:50%;font-size:12pt!important}
.rad-doc table.rad-head .num{margin-top:6px}
.rad-doc table.rad-table{width:100%;border-collapse:collapse;margin:6px 0 10px}
.rad-doc table.rad-table th,.rad-doc table.rad-table td{border:1px solid #333!important;padding:4px 6px!important;font-size:12pt!important;vertical-align:top;background:none!important;text-transform:none!important}
.rad-doc table.rad-sign{width:100%;border-collapse:collapse;margin-top:14px}
.rad-doc table.rad-sign td{border:0!important;width:50%;text-align:center;vertical-align:top;padding:0 4px!important}
.rad-doc table.rad-sign td.l{text-align:left}
.rad-doc .sign-space{height:70px}
.rad-doc ul,.rad-doc ol{margin:2px 0 6px;padding-left:22px}
`;

// File Word (.doc dạng HTML, Word mở được): các văn bản nối nhau, mỗi văn bản sang trang mới.
export function wordDocument(title: string, sections: string[]) {
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>
@page{size:21cm 29.7cm;margin:2cm 1.5cm 2cm 3cm}
body{font-family:"Times New Roman",serif;font-size:13pt}
${DOC_CSS}
.rad-break{page-break-before:always}
</style></head><body>${sections.map((s, i) => (i ? `<div class="rad-break"></div>${s}` : s)).join("")}</body></html>`;
}

export function docFileName(kind: DocKind | "all", code: string | null, year: number) {
  const base = kind === "score" ? "bang-diem" : kind === "minutes" ? "bien-ban" : kind === "decision" ? "quyet-dinh" : "ho-so-nghiem-thu";
  const safe = String(code || "").replace(/[^A-Za-z0-9._-]+/g, "_").replace(/^_+|_+$/g, "");
  return `${base}${safe ? `-${safe}` : ""}-${year}.doc`;
}

// Chọn hồ sơ cho bản in / file hàng loạt: chỉ hồ sơ đã phân bổ hội đồng, theo hội đồng rồi thứ tự báo cáo.
export function docItems(items: ItemRow[], councils: CouncilRow[], councilId?: string | null) {
  const order = new Map(councils.map((c) => [c.id, c.sort_order]));
  return items.filter((it) => it.council_id && (!councilId || it.council_id === councilId))
    .sort((a, b) => (order.get(a.council_id!) ?? 99) - (order.get(b.council_id!) ?? 99) || (a.present_order ?? 999) - (b.present_order ?? 999) || String(a.reg_code ?? "").localeCompare(String(b.reg_code ?? ""), "vi", { numeric: true }));
}

export const dmyOrBlank = (v: string | null | undefined) => (v ? dmy(v) : "");
