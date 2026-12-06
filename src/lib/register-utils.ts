// Tiện ích dùng chung cho các sổ theo dõi (kiến nghị tham mưu, nghiên cứu khoa học): làm sạch dữ liệu nhập và kiểm tra ngày.
export const clean = (v: unknown) => (typeof v === "string" ? v.trim() : "");
export const cleanOrNull = (v: unknown) => clean(v) || null;
export const isDate = (v: unknown) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
export const dateOrNull = (v: unknown) => (v === null || v === undefined || v === "" ? null : isDate(v) ? (v as string) : undefined);
