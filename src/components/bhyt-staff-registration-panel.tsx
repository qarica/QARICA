"use client";
import { useEffect, useRef, useState } from "react";
import { VnDateInput } from "@/components/vn-date-input";
import { readHisSheets } from "@/lib/bhyt-file-read";
import { parseStaffRegistrationRows, type StaffRegistration } from "@/lib/bhyt-staff-registration";
import { adaptRosterRows, parseDeptMapText } from "@/lib/bhyt-staff-roster-adapter";
import { adaptContractAppendix, type DeptRef } from "@/lib/bhyt-staff-contract-appendix";

// Danh sách nhân sự đăng ký KCB BHYT với BHXH: nạp thẳng file Phụ lục hợp đồng KCB BHYT (Phụ lục 04 người hành nghề + Phụ lục 02 khoa),
// hoặc file Excel có cột MA_KHOA, MA_BHXH, MACCHN, THOIGIAN_NGAY, THOIGIAN_TUAN…
// Chỉ gửi lên mã định danh nghề nghiệp; họ tên và cột cá nhân khác bị bỏ ngay ở trình duyệt.
export function BhytStaffRegistrationPanel() {
  const [info, setInfo] = useState<{ available: boolean; count: number; completeness?: string } | null>(null);
  const [pending, setPending] = useState<StaffRegistration[] | null>(null);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [completeness, setCompleteness] = useState<"FULL" | "PARTIAL" | "UNKNOWN">("UNKNOWN");
  const [asOf, setAsOf] = useState("");
  const [deptText, setDeptText] = useState("");
  const [depts, setDepts] = useState<DeptRef[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const reload = () => fetch("/api/bhyt-review/staff-registrations", { cache: "no-store" }).then((r) => r.json()).then((j) => setInfo({ available: !!j.available, count: j.count ?? 0, completeness: j.completeness })).catch(() => setInfo({ available: false, count: 0 }));
  useEffect(() => {
    void reload();
    // Mã khoa HIS đã lưu ở Cấu hình (mã thật trong file XML) để đổi tên khoa trong phụ lục hợp đồng sang mã khoa.
    fetch("/api/bhyt-review/department-codes").then((r) => r.json()).then((j) => setDepts(((j.items ?? []) as { his_code: string; his_name?: string | null; kind?: string | null }[]).filter((d) => d.his_name).map((d) => ({ code: d.his_code, name: String(d.his_name), kind: d.kind })))).catch(() => setDepts([]));
  }, []);
  const loadFile = async (file: File | undefined) => {
    if (!file) return;
    setMsg(null);
    try {
      const sheets = await readHisSheets(file);
      // Phụ lục hợp đồng KCB BHYT (Phụ lục 04/HĐ): đọc trực tiếp, khoa đổi sang mã HIS đã lưu (ô ánh xạ bên dưới được ưu tiên nếu có khai).
      const apx = adaptContractAppendix(sheets, { savedDepts: depts, manualMap: parseDeptMapText(deptText) });
      if (apx.found) {
        const sk = apx.issues.filter((i) => i.severity === "SKIP");
        setPending(apx.items.length ? apx.items : null);
        setMsg({ tone: apx.items.length ? "success" : "error", text: `Phụ lục hợp đồng (${apx.sheet}): ${apx.summary.people} người, ${apx.items.length} khung giờ đăng ký${apx.summary.deptFromAppendix ? `; ${apx.summary.deptFromAppendix} dòng lấy mã khoa theo Phụ lục 02 vì chưa có trong mã khoa đã lưu` : ""}. Bỏ ${sk.length} dòng${sk.length ? ` (${sk.slice(0, 3).map((i) => `dòng ${i.row}: ${i.reason}`).join("; ")}${sk.length > 3 ? "…" : ""})` : ""}${apx.summary.warnings ? `, ${apx.summary.warnings} cảnh báo` : ""}.${apx.unmappedDepts.length ? ` Khoa chưa khớp: ${apx.unmappedDepts.slice(0, 5).join(", ")} (khai ở ô ánh xạ rồi nạp lại nếu cần).` : ""} Bấm Lưu để thay danh sách hiện tại.` });
        if (fileRef.current) fileRef.current.value = "";
        return;
      }
      const all = sheets.map((s) => parseStaffRegistrationRows(s.rows));
      if (!all.some((p) => p.headerFound)) {
        // Mẫu "Quản lý người hành nghề" (khoa bằng tên, lịch bằng chữ): chuyển đổi qua bảng ánh xạ tên khoa → mã khoa HIS do tổ chức khai.
        const ad = sheets.map((s) => adaptRosterRows(s.rows, { deptMap: parseDeptMapText(deptText), asOf: asOf || undefined }));
        if (ad.some((a) => a.headerFound)) {
          const items = ad.flatMap((a) => a.items), issues = ad.flatMap((a) => a.issues), unm = [...new Set(ad.flatMap((a) => a.unmappedDepts))];
          setPending(items);
          setMsg({ tone: items.length ? "success" : "error", text: `Mẫu người hành nghề: ${items.length} dòng đăng ký hợp lệ; bỏ ${issues.filter((i) => i.severity === "SKIP").length} dòng, ${issues.filter((i) => i.severity === "WARN").length} cảnh báo${unm.length ? `. Khoa chưa ánh xạ: ${unm.slice(0, 5).join(", ")}${unm.length > 5 ? "…" : ""} (khai ở ô ánh xạ rồi nạp lại)` : ""}${issues.slice(0, 2).map((i) => `; dòng ${i.row}: ${i.reason}`).join("")}. Bấm Lưu để thay danh sách hiện tại.` });
          if (fileRef.current) fileRef.current.value = "";
          return;
        } setMsg({ tone: "error", text: "Không thấy cột MA_KHOA và MA_BHXH/MACCHN trong file. File PDF dạng ảnh cần nhập lại sang Excel." }); return; }
      const items = all.flatMap((p) => p.items);
      const skipped = all.flatMap((p) => p.skipped);
      setPending(items);
      setMsg({ tone: items.length ? "success" : "error", text: `Đọc ${items.length} dòng hợp lệ${skipped.length ? `, bỏ ${skipped.length} dòng (${skipped.slice(0, 3).map((s) => `dòng ${s.row}: ${s.reason}`).join("; ")}${skipped.length > 3 ? "…" : ""})` : ""}. Bấm Lưu để thay danh sách hiện tại.` });
    } catch (e) { setMsg({ tone: "error", text: e instanceof Error ? e.message : "Không đọc được file." }); }
    if (fileRef.current) fileRef.current.value = "";
  };
  const save = async () => {
    if (!pending?.length) return;
    setBusy(true); setMsg(null);
    const res = await fetch("/api/bhyt-review/staff-registrations", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ items: pending, list_completeness: completeness, as_of_date: asOf || undefined }) });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) { setPending(null); setInfo({ available: true, count: Number(j.count ?? 0), completeness }); void reload(); }
    setMsg(res.ok ? { tone: "success", text: `Đã lưu ${j.count} dòng đăng ký.` } : { tone: "error", text: j.error ?? "Không lưu được." });
  };
  return (
    <div>
      <p className="subline">Danh sách nhân sự đã đăng ký KCB BHYT với cơ quan BHXH (mã khoa, mã BHXH/CCHN, khung giờ, thứ làm việc, hiệu lực). Nạp thẳng file phụ lục hợp đồng KCB BHYT đã ký (sheet Phụ lục 04 người hành nghề): hệ thống tự đổi tên khoa sang mã khoa đã lưu và chỉ giữ số CCHN/GPHĐ. Dùng để kiểm tra người thực hiện có đăng ký đúng khoa và khung giờ không. Chưa nạp thì các quy tắc này được ghi là “chưa đánh giá được”, không phải đạt.</p>
      <p className="subline">{info === null ? "Đang tải…" : !info.available ? "Chức năng chưa được kích hoạt trên môi trường này." : `Hiện có ${info.count} dòng đăng ký${info.completeness ? ` (mức đầy đủ: ${info.completeness === "FULL" ? "đầy đủ" : info.completeness === "PARTIAL" ? "một phần" : "chưa xác định"})` : ""}.`}{pending ? ` Chờ lưu: ${pending.length} dòng.` : ""}</p>
      <div className="field-row">
        <label>Mức đầy đủ của danh sách
          <select value={completeness} onChange={(e) => setCompleteness(e.target.value as typeof completeness)}>
            <option value="UNKNOWN">Chưa xác định — chỉ ghi nhận thiếu dữ liệu, không kết luận “chưa đăng ký”</option>
            <option value="PARTIAL">Một phần — danh sách chưa đủ nhân sự của cơ sở</option>
            <option value="FULL">Đầy đủ — mọi nhân sự KCB BHYT của cơ sở có trong danh sách</option>
          </select>
        </label>
        <label>Ngày chốt danh sách<VnDateInput value={asOf} onChange={(e) => setAsOf(e.target.value)} /></label>
      </div>
      <p className="subline">Chỉ chọn “Đầy đủ” khi chắc chắn danh sách đủ: khi đó nhân sự vắng trong danh sách, sai khoa hoặc ngoài khung giờ THỰC HIỆN (NGAY_TH_YL; không dùng giờ chỉ định) mới được đưa ra để đối chiếu. Ngoại lệ trực/tăng cường/luân chuyển: thêm cột LOAI_DANG_KY (Trực / Tăng cường / Luân chuyển) và TU_NGAY–DEN_NGAY cho các dòng đó; hệ thống chỉ áp dụng ngoại lệ do bệnh viện khai.</p>
      <label>Ánh xạ tên khoa → mã khoa HIS (chỉ cần khi khoa trong file không khớp mã khoa đã lưu; mỗi dòng “Tên khoa = MÃ”)
        <textarea rows={3} value={deptText} onChange={(e) => setDeptText(e.target.value)} placeholder="Khoa Nội = K01" />
      </label>
      <div className="tc-actions">
        <input ref={fileRef} type="file" accept=".xlsx,.csv" aria-label="Nạp danh sách nhân sự đăng ký KCB BHYT" onChange={(e) => void loadFile(e.target.files?.[0])} />
        <button type="button" className="button primary" disabled={busy || !pending?.length} onClick={save}>Lưu danh sách</button>
      </div>
      {msg ? <div className={`alert ${msg.tone}`}>{msg.text}</div> : null}
    </div>
  );
}
