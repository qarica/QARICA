"use client";

import { useRef } from "react";
import { VnDateInput } from "@/components/vn-date-input";

type Dept = { id: string; label: string };

/** Bộ lọc phạm vi Dashboard: đổi ngày/khoa là tự tải lại (không cần nút xác nhận), giống Tổng quan EMR. */
export function DashboardScopeForm({ from, asOf, maxDate, showDept, dept, departments }: {
  from: string; asOf: string; maxDate: string; showDept: boolean; dept: string; departments: Dept[];
}) {
  const ref = useRef<HTMLFormElement>(null);
  // Input ẩn của VnDateInput cập nhật sau khi onChange chạy → đợi một nhịp rồi mới gửi form.
  const submitSoon = () => { setTimeout(() => ref.current?.requestSubmit(), 0); };
  return (
    <form ref={ref} className="scope-controls" method="get">
      <VnDateInput name="from" defaultValue={from} max={asOf} className="button secondary" title="Từ ngày" onChange={submitSoon} />
      <VnDateInput name="asOf" defaultValue={asOf} max={maxDate} className="button secondary" title="Đến ngày" onChange={submitSoon} />
      {showDept ? (
        <select name="dept" defaultValue={dept} className="button secondary" onChange={submitSoon}>
          <option value="">Toàn bệnh viện</option>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
        </select>
      ) : null}
    </form>
  );
}
