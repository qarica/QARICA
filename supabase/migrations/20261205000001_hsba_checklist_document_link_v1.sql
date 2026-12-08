-- Bảng kiểm Phác đồ / QTKT bám vào văn bản đã ban hành trong Thư viện văn bản (document_publications).
-- Liên kết tùy chọn: bảng kiểm HSBA và bảng kiểm chưa gắn văn bản vẫn hoạt động như cũ.
-- ON DELETE SET NULL: xóa văn bản không được kéo theo xóa bảng kiểm/lượt kiểm tra đã có.
alter table public.hsba_checklist_templates
  add column if not exists document_publication_id uuid references public.document_publications(id) on delete set null;

create index if not exists hsba_checklist_templates_document_idx
  on public.hsba_checklist_templates(document_publication_id)
  where document_publication_id is not null;
