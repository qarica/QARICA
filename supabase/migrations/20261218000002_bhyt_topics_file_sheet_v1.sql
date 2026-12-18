-- Thư viện chuyên đề theo file (18/12/2026): giữ đúng sheet, thứ tự dòng và mọi cột của file chuyên đề
-- (vd bộ v4: sheet 70 chuyên đề Sổ tay BHYT và sheet 27 chuyên đề đối soát BV & BHXH).
-- Chỉ THÊM cột, không đổi hay xóa cột có sẵn.

alter table public.bhyt_review_topics
  -- Tên sheet trong file, giữ nguyên chữ.
  add column if not exists sheet_name text,
  -- Thứ tự dòng trong file (đếm liên tục qua các sheet theo thứ tự sheet), để hiện đúng như file.
  add column if not exists sort_order integer,
  -- Mọi cột của dòng theo đúng thứ tự cột trong file: [{"h": tiêu đề cột, "v": nội dung ô}].
  add column if not exists file_columns jsonb not null default '[]'::jsonb;

create index if not exists bhyt_topics_org_order_idx on public.bhyt_review_topics (organization_id, sort_order);
