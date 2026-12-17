-- Truy xuất chuẩn hóa chuyên đề (chỉ THÊM cột; không đổi/xóa dữ liệu hiện có).
-- Mục đích: ghi cụm trùng nội dung và bản chính ứng viên theo kế hoạch docs/bhyt/topic-dedup-plan-20261217.md,
-- KHÔNG hợp nhất, KHÔNG tắt quy tắc; thực thi và lịch sử nguồn giữ nguyên trên từng dòng.
alter table public.bhyt_review_topics add column if not exists dedup_cluster_id text;
alter table public.bhyt_review_topics add column if not exists dedup_action text;
alter table public.bhyt_review_topics add column if not exists dedup_canonical_key text;
do $$ begin
  alter table public.bhyt_review_topics add constraint bhyt_review_topics_dedup_action_chk
    check (dedup_action is null or dedup_action in ('ALIAS_REVIEW','GROUP_ONLY_REVIEW','KEEP_VARIANTS'));
exception when duplicate_object then null; end $$;
comment on column public.bhyt_review_topics.dedup_cluster_id is 'Mã cụm trùng nội dung (DEDUP-nnn) theo kế hoạch chuẩn hóa; null = không thuộc cụm.';
comment on column public.bhyt_review_topics.dedup_action is 'Kết luận rà soát cụm: ALIAS_REVIEW (cùng mã, ứng viên alias — chưa xác minh), GROUP_ONLY_REVIEW (chỉ khác nhóm), KEEP_VARIANTS (giữ riêng).';
comment on column public.bhyt_review_topics.dedup_canonical_key is 'topic_key của bản chính ứng viên (chỉ đề xuất, chưa phải kết luận pháp lý).';
