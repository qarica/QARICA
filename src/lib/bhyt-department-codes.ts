// Mã khoa trong dữ liệu HIS/XML (MA_KHOA, ví dụ "K03") → tên khoa của tổ chức. Cấu hình theo tổ chức (bảng bhyt_department_codes), không viết cứng.

/** Tách mã khoa khỏi ô khoa: "K03", "k03 - Khoa Nội", "K03: Khoa Nội", "K03 Khoa Nội". Trả về mã (chữ thường) hoặc null. */
export function leadingDeptCode(raw: string | null | undefined): string | null {
  const t = String(raw ?? "").trim();
  if (!t) return null;
  const m = /^([A-Za-z]{1,3}\d{1,4}[A-Za-z]?)(?=$|[\s:;,\-–.])/.exec(t);
  return m ? m[1].toLowerCase() : null;
}

/** Đổi ô khoa của file thành tên khoa (chữ thường) nếu ô là/đứng đầu bằng một mã đã cấu hình; ngược lại giữ nguyên ô. */
export function translateDeptCode(raw: string | null | undefined, codeToName: ReadonlyMap<string, string>): string | null {
  if (raw === null || raw === undefined) return null;
  const whole = String(raw).trim().toLowerCase();
  if (codeToName.has(whole)) return codeToName.get(whole)!;
  const code = leadingDeptCode(raw);
  if (code && codeToName.has(code)) return codeToName.get(code)!;
  return String(raw);
}

/** Đọc cấu hình mã khoa của tổ chức thành Map(mã chữ thường → tên khoa chữ thường). */
export async function loadDeptCodeMap(admin: any, organizationId: string): Promise<Map<string, string>> {
  const { data } = await admin.from("bhyt_department_codes").select("his_code,departments(name)").eq("organization_id", organizationId);
  const m = new Map<string, string>();
  for (const r of (data ?? []) as any[]) { const name = Array.isArray(r.departments) ? r.departments[0]?.name : r.departments?.name; if (name) m.set(String(r.his_code).trim().toLowerCase(), String(name).trim().toLowerCase()); }
  return m;
}
