// Quyết định thành lập khoa/phòng — một nguồn kiểm tra cho cả API tạo (POST) và sửa (PATCH).
export type DepartmentEstablishment = {
  establishment_decision_no: string | null;
  establishment_decision_date: string | null;
  establishment_issuer: string | null;
  establishment_note: string | null;
};

const text = (v: unknown) => (v === null || v === undefined ? null : String(v).trim() || null);

export function parseEstablishment(body: Record<string, unknown>): { value: DepartmentEstablishment } | { error: string } {
  const date = text(body.establishment_decision_date);
  if (date !== null) {
    const ok = /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(new Date(`${date}T00:00:00Z`).getTime()) && new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date;
    if (!ok) return { error: "Ngày ký quyết định thành lập không hợp lệ." };
  }
  return {
    value: {
      establishment_decision_no: text(body.establishment_decision_no),
      establishment_decision_date: date,
      establishment_issuer: text(body.establishment_issuer),
      establishment_note: text(body.establishment_note),
    },
  };
}

// "1262/QĐ/TCNS-HĐIII · 01/02/2019" — hiển thị gọn trên ô sơ đồ.
export function formatEstablishment(d: { establishment_decision_no?: string | null; establishment_decision_date?: string | null }): string | null {
  const day = d.establishment_decision_date ? d.establishment_decision_date.slice(0, 10).split("-").reverse().join("/") : null;
  const parts = [d.establishment_decision_no ? `QĐ ${d.establishment_decision_no}` : null, day].filter(Boolean);
  return parts.length ? parts.join(" · ") : null;
}
