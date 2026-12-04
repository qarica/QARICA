import { describe, expect, it } from "vitest";
import { departmentIconName } from "./department-icons";

describe("departmentIconName: icon theo chuyên khoa suy từ tên khoa", () => {
  const cases: [string, string][] = [
    ["Khoa Nhi", "baby"], ["Khoa Phụ sản", "pregnant"], ["Khoa Răng Hàm Mặt", "tooth"], ["Đơn vị Nội soi", "stomach"], ["Khoa Mắt", "eye"], ["Khoa Ung bướu", "ribbon"], ["Đơn vị Lọc máu", "droplets"],
    ["Khoa Phẫu thuật - Gây mê hồi sức", "scissors"], ["Khoa Cấp cứu - Lọc Thận", "siren"], ["Khoa Kiểm soát nhiễm khuẩn", "shield-plus"],
    ["Tổ Quản lý chất lượng", "badge-check"], ["Tổ Chăm sóc khách hàng", "hand-heart"], ["Phòng Kế hoạch tổng hợp", "clipboard-list"],
    ["Tổ Bảo vệ", "shield"], ["Tổ Kinh doanh", "headset"], ["Tổ Kỹ thuật", "wrench"], ["Tổ Trang thiết bị y tế", "wrench"],
    ["Tổ Khám sức khỏe", "stethoscope"], ["[QC-TEST] Khoa kiểm thử", "folder-archive"], ["", "folder-archive"],
  ];
  for (const [name, icon] of cases) it(`${name || "(trống)"} -> ${icon}`, () => expect(departmentIconName(name)).toBe(icon));
});
