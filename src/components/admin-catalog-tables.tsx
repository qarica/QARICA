"use client";

import { DataTable } from "@/components/data-table";

type TypeRow = { code: string; route_template: string | null };
type DepartmentRow = { id: string; code: string | null; name: string; short_name: string | null; is_active: boolean };
type RoleRow = { id: string; code: string; name: string; is_active: boolean };

// Ba bảng CHỈ XEM của trang Danh mục, dùng DataTable chung (STT, cột mã nhỏ, tiêu đề rộng, Xem thêm, Xuất Excel).
export function RecordTypeTable({ rows }: { rows: TypeRow[] }) {
  return (
    <DataTable
      rows={rows}
      rowKey={(r) => r.code}
      exportName="Loai-ho-so-nghiep-vu"
      columns={[
        { key: "code", label: "Mã loại", kind: "code", render: (r) => r.code, exportValue: (r) => r.code },
        { key: "route", label: "Route", kind: "title", render: (r) => r.route_template || "-", exportValue: (r) => r.route_template || "-" },
      ]}
    />
  );
}

export function DepartmentTable({ rows }: { rows: DepartmentRow[] }) {
  return (
    <DataTable
      rows={rows}
      rowKey={(r) => r.id}
      exportName="Khoa-phong"
      columns={[
        { key: "code", label: "Mã", kind: "code", render: (r) => r.code || "-", exportValue: (r) => r.code || "-" },
        { key: "name", label: "Tên đơn vị", kind: "title", render: (r) => <strong>{r.name}</strong>, exportValue: (r) => r.name },
        { key: "short", label: "Tên ngắn", render: (r) => r.short_name || "-", exportValue: (r) => r.short_name || "-" },
        { key: "status", label: "Trạng thái", render: (r) => (r.is_active ? "Đang hoạt động" : "Ngưng"), exportValue: (r) => (r.is_active ? "Đang hoạt động" : "Ngưng") },
      ]}
    />
  );
}

export function RoleTable({ rows }: { rows: RoleRow[] }) {
  return (
    <DataTable
      rows={rows}
      rowKey={(r) => r.id}
      exportName="Vai-tro"
      columns={[
        { key: "code", label: "Mã", kind: "code", render: (r) => r.code, exportValue: (r) => r.code },
        { key: "name", label: "Tên vai trò", kind: "title", render: (r) => <strong>{r.name}</strong>, exportValue: (r) => r.name },
        { key: "status", label: "Trạng thái", render: (r) => (r.is_active ? "Đang hoạt động" : "Ngưng"), exportValue: (r) => (r.is_active ? "Đang hoạt động" : "Ngưng") },
      ]}
    />
  );
}
