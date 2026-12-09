-- Gán khoa/phòng phụ trách mặc định cho bộ TCCS 01:2026/BYT theo "PHÂN CHIA TIÊU CHUẨN"
-- (bảng tham chiếu 128 trang), ánh xạ sang tên khoa/phòng của từng tổ chức. Chỉ điền chỗ còn trống,
-- không ghi đè phân công đã có. Tiêu chuẩn 8.2/8.4/8.6 để trống (tài liệu không phân chia).
with m(std, lead_name, support_names) as (values
  ('1.1','Khoa Khám bệnh',array[]::text[]),
  ('1.2','Phòng Hành chính quản trị',array['Phòng Tài chính - Kế toán']),
  ('1.3','Phòng Điều dưỡng',array[]::text[]),
  ('1.4','Phòng Kế hoạch tổng hợp',array[]::text[]),
  ('2.1','Phòng Kế hoạch tổng hợp',array['Tổ Quản lý chất lượng']),
  ('2.2','Phòng Điều dưỡng',array[]::text[]),
  ('2.3','Khoa Dinh dưỡng',array[]::text[]),
  ('2.4','Khoa Dược',array[]::text[]),
  ('3.1','Phòng Kế hoạch tổng hợp',array['Ban Giám đốc']),
  ('3.2','Khoa Kiểm soát nhiễm khuẩn',array[]::text[]),
  ('3.3','Khoa Chẩn đoán hình ảnh',array['Khoa Xét nghiệm']),
  ('3.4','Phòng Kế hoạch tổng hợp',array['Ban Giám đốc']),
  ('3.5','Phòng Kế hoạch tổng hợp',array['Ban Giám đốc']),
  ('4.1','Ban Giám đốc',array[]::text[]),
  ('4.2','Ban Giám đốc',array['Phòng Tổ chức Nhân sự']),
  ('4.3','Ban Giám đốc',array['Phòng Tổ chức Nhân sự']),
  ('4.4','Ban Giám đốc',array['Phòng Tổ chức Nhân sự','Phòng Hành chính quản trị']),
  ('5.1','Phòng Kế hoạch tổng hợp',array[]::text[]),
  ('5.2','Phòng Công nghệ thông tin',array['Phòng Hành chính quản trị']),
  ('6.1','Tổ Quản lý chất lượng',array[]::text[]),
  ('6.2','Tổ Quản lý chất lượng',array[]::text[]),
  ('6.3','Tổ Quản lý chất lượng',array[]::text[]),
  ('7.1','Phòng Hành chính quản trị',array['Phòng Tài chính - Kế toán']),
  ('7.2','Tổ Trang thiết bị y tế',array[]::text[]),
  ('8.1','Khoa Phụ sản',array[]::text[]),
  ('8.3','Khoa Cấp cứu - Lọc Thận',array['Khoa Hồi sức tích cực chống độc']),
  ('8.5','Khoa Y học cổ truyền',array[]::text[])
)
update public.criteria_items i
set owner_department_id = ld.id,
    support_department_ids = coalesce((select array_agg(sd.id) from public.departments sd
        where sd.organization_id = ld.organization_id and sd.name = any(m.support_names)), '{}'::uuid[])
from public.criteria_set_versions v
join public.criteria_sets s on s.id = v.criteria_set_id and s.code = 'TCCS-01-2026-BYT'
join m on true
join public.departments ld on ld.organization_id = s.organization_id and ld.name = m.lead_name
where i.criteria_version_id = v.id
  and i.owner_department_id is null
  and split_part(i.standard_code,'.',1)||'.'||split_part(i.standard_code,'.',2) = m.std;
