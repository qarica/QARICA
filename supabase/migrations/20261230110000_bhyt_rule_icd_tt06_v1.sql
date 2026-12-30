-- Rà mã ICD trong bộ quy tắc chỉ định / chống chỉ định (bhyt_review_rules) theo danh mục ICD-10 của TT 06/2026/TT-BYT
-- (hiệu lực 01/07/2026; danh mục 15.844 mã = ICD10_VN_2026_ACTIVE trong src/lib/bhyt-icd10-vn-data.ts).
-- Đối chiếu thêm trong Drive người dùng: QĐ 1849/QĐ-BYT (23/6/2026) PL4 (mã huỷ so với QĐ 4469), PL5 (mã bổ sung),
-- và sheet "ICD-10" của Phụ lục VN-DRG 1.0 Q2 (15.844 mã, khớp 100% danh mục trong mã nguồn).
-- Kết quả: 943 mẫu khác nhau trong 3.404 dòng; 15 mẫu (28 dòng) không có trong TT 06 → sửa như dưới. Mọi mẫu còn lại khớp TT 06.
-- Chỉ sửa dòng có đúng id VÀ đúng mã cũ (chạy lại không đổi gì thêm).
--
-- HOÀN TÁC (nếu cần):
--   update bhyt_review_rules set icd_prefix = 'B99.9' where id in ('0d7cf39a-9c2f-45ef-b011-c65921998843','d6bc52b0-c3cd-4ee1-9698-8d11fde88bdd');
--   update bhyt_review_rules set icd_prefix = 'E83.52' where id = '1d4b2115-cf86-46b9-99b8-4c0489764da6';
--   update bhyt_review_rules set icd_prefix = 'I77.7' where id = '2a061607-b51f-40e9-bd23-7ec6ed795d3d';
--   update bhyt_review_rules set icd_prefix = 'K58.0' where id in ('1decf4f9-488a-407b-8b98-4732147ca6f2','e5dc5a5c-282d-4bf0-8947-9924a4de3bcc','fec34198-f8b1-4923-86d3-c388b7865f82','622c80cf-c712-4a6e-96a5-b5bf32dec2c3','a9c6e2c1-5444-40f5-9a65-9fe4c7b4d7ba');
--   (5 dòng K58.9 và 4 dòng K70.5–K70.8 đã xoá: nội dung đầy đủ ở bảng _icd_tt06_backup_20261230 do migration này tạo)
--   update bhyt_review_rules set icd_prefix = 'K65.1' where id in ('808eb854-4878-4cd2-8219-4b467ac97fbf','cfbb230c-470f-45c1-b5c3-89bee3b5abb7','6dbbd7c6-bd65-4c7d-b139-9742d0bedb21','cd8423c7-0f98-4b39-a4e6-12ac54e1a16b');
--   update bhyt_review_rules set icd_prefix = 'R19.7' where id = 'beb65aa2-5db4-4733-b073-37edb10ce261';
--   update bhyt_review_rules set icd_prefix = 'R91.1' where id = '817657d0-460e-4d2b-9fa5-ee312b5dd509';
--   update bhyt_review_rules set icd_prefix = 'T86.5' where id = '414ae18e-6957-453b-844a-fd241afea630';
--   update bhyt_review_rules set icd_prefix = 'T87.8' where id = 'afc4c359-8ef7-4a59-a158-569199c065c9';
--   update bhyt_review_rules set icd_prefix = 'Z79.0' where id in ('ad58618a-f6b4-4e57-816e-a77fab491bf1','7696ab94-0e89-46f8-a84b-78503c1a74a7');

begin;

create table if not exists public._icd_tt06_backup_20261230 as
  select * from public.bhyt_review_rules where false;
alter table public._icd_tt06_backup_20261230 enable row level security;
insert into public._icd_tt06_backup_20261230
  select r.* from public.bhyt_review_rules r
  where r.icd_prefix in ('B99.9','E83.52','I77.7','K58.0','K58.9','K65.1','K70.5','K70.6','K70.7','K70.8','R19.7','R91.1','T86.5','T87.8','Z79.0')
    and not exists (select 1 from public._icd_tt06_backup_20261230 b where b.id = r.id);

-- 1. Mã con không có trong TT 06 → mã cha có trong TT 06 (TT 06 chỉ có mã 3/4 ký tự này)
update public.bhyt_review_rules set icd_prefix = 'B99'  where icd_prefix = 'B99.9'  and id in ('0d7cf39a-9c2f-45ef-b011-c65921998843','d6bc52b0-c3cd-4ee1-9698-8d11fde88bdd'); -- CRP/CRP hs; Procalcitonin
update public.bhyt_review_rules set icd_prefix = 'E83.5' where icd_prefix = 'E83.52' and id = '1d4b2115-cf86-46b9-99b8-4c0489764da6'; -- IHYBES-H 150 (chống chỉ định tăng calci)
update public.bhyt_review_rules set icd_prefix = 'R91'  where icd_prefix = 'R91.1'  and id = '817657d0-460e-4d2b-9fa5-ee312b5dd509'; -- PET/CT (nốt mờ phổi)

-- 2. K58.0 và K58.9 đã huỷ (TT 06 thay bằng K58.1, K58.2, K58.3, K58.8). Hai mã cũ cùng nhau phủ cả nhóm K58 → dùng K58, bỏ dòng trùng.
update public.bhyt_review_rules set icd_prefix = 'K58' where icd_prefix = 'K58.0' and id in ('1decf4f9-488a-407b-8b98-4732147ca6f2','e5dc5a5c-282d-4bf0-8947-9924a4de3bcc','fec34198-f8b1-4923-86d3-c388b7865f82','622c80cf-c712-4a6e-96a5-b5bf32dec2c3','a9c6e2c1-5444-40f5-9a65-9fe4c7b4d7ba');
delete from public.bhyt_review_rules where icd_prefix = 'K58.9' and id in ('25660429-f2a6-4785-a1d2-ef8925fc983c','3caa22d7-1b91-4af1-aa61-ba2a765e5c43','1e4e9cd2-03fa-4bcf-b9dc-8c2be77e4765','3a3cc9de-9e48-46c2-9ca7-74b49bc4b6b7','1d55a857-ab28-4d84-959e-913e0caccdaf');

-- 3. K70.5–K70.8 không có trong TT 06 (K70 chỉ có .0–.4 và .9); CYTAN đã có K70.1–K70.4, K70.9 → xoá 4 dòng không khớp mã nào.
delete from public.bhyt_review_rules where icd_prefix in ('K70.5','K70.6','K70.7','K70.8') and id in ('c5d54dd6-e163-4233-9a98-28f19394b1de','333256b6-4d5c-441a-a5a7-b6a58470c83f','132d5291-d9d8-4e1c-af49-20e1eab985af','a1eba76b-ad16-4699-ae80-152822cbe91a');

-- 4. Mã chỉ có ở ICD-10-CM (Hoa Kỳ), không có trong TT 06 → mã TT 06 cùng nghĩa (tên theo TT 06)
update public.bhyt_review_rules set icd_prefix = 'I72.0' where icd_prefix = 'I77.7' and id = '2a061607-b51f-40e9-bd23-7ec6ed795d3d'; -- Phình và/hoặc tách động mạch cảnh (CLVT động mạch cảnh)
update public.bhyt_review_rules set icd_prefix = 'K65.0' where icd_prefix = 'K65.1' and id in ('808eb854-4878-4cd2-8219-4b467ac97fbf','cfbb230c-470f-45c1-b5c3-89bee3b5abb7','6dbbd7c6-bd65-4c7d-b139-9742d0bedb21','cd8423c7-0f98-4b39-a4e6-12ac54e1a16b'); -- Viêm phúc mạc cấp tính (gồm áp xe phúc mạc)
update public.bhyt_review_rules set icd_prefix = 'A09'   where icd_prefix = 'R19.7' and id = 'beb65aa2-5db4-4733-b073-37edb10ce261'; -- Tiêu chảy (Clostridium): A09 viêm dạ dày-ruột/đại tràng
update public.bhyt_review_rules set icd_prefix = 'T86.0' where icd_prefix = 'T86.5' and id = '414ae18e-6957-453b-844a-fd241afea630'; -- Thải ghép tủy xương (giải trình tự gen)
update public.bhyt_review_rules set icd_prefix = 'T87.6' where icd_prefix = 'T87.8' and id = 'afc4c359-8ef7-4a59-a158-569199c065c9'; -- Biến chứng khác/không xác định của mỏm cụt (bồn xoáy)
update public.bhyt_review_rules set icd_prefix = 'Z92.1' where icd_prefix = 'Z79.0' and id in ('ad58618a-f6b4-4e57-816e-a77fab491bf1','7696ab94-0e89-46f8-a84b-78503c1a74a7'); -- (Đang) dùng dài ngày thuốc chống đông

commit;
