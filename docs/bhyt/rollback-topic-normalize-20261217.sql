-- Hoàn tác chuẩn hóa chuyên đề 17/12/2026 (áp trực tiếp lên Supabase sống, kèm migration 20261217000001).
-- 1) Bật lại 2 dòng tiêu đề đã vô hiệu hóa
update bhyt_review_topics set is_active = true where topic_key in ('dvkt co dieu kien dvkt nhom','dvkt co dieu kien dvkt nhom dvkt');
-- 2) Bỏ nhóm "Thuốc" gán cho 26 chuyên đề TH## (trước đó group_name = null)
update bhyt_review_topics set group_name = null where code in ('TH01','TH04','TH06','TH14','TH15','TH19','TH21','TH28','TH32','TH34','TH51','TH60','TH62','TH65','TH72','TH73','TH75','TH77','TH81','TH84','TH85','TH88','TH90','TH91','TH97','TH98') and group_name = 'Thuốc' and topic_key is not null;
-- 3) Khôi phục chữ hoa "Tiền Giường" cho 18 dòng đã chuẩn hóa chữ thường
update bhyt_review_topics set group_name = 'Tiền Giường' where topic_key in ('giuong dieu tri ngoai khoa ap sai gia theo phan loai pttt','giuong tai khoa lien chuyen khoa','thanh toan ngay giuong bang ca giuong gap nguyen gia','giuong hoi suc tich cuc','giuong hoi suc cap cuu','giuong dieu tri bn mo phaco 01 mat','giuong dieu tri bn mo phaco 02 mat','giuong de mo','giuong ngoai khoa bn pt phaco sai phan loai','giuong cua benh nhan ra vien truoc 09h sang','giuong noi khoa loai 1 sai thong tu 37 15 39','giuong noi khoa loai 2 sai thong tu37 15 39','giuong thong ke thua','giuong 4h 24h thanh toan sai quy dinh','thanh toan tien giuong o cs kcb co so giuong thuc ke cao hon phe duyet sai quy dinh','giuong dieu tri noi tru 4h','giuong de nghi thanh toan nhieu hon tong so ngay dt','giuong bn dieu tri ngoai tru khong can thiet nhap vien phcn yhct cxk da day');
-- 4) Xóa dấu vết cụm trùng (cột mới chỉ có dữ liệu từ lần này)
update bhyt_review_topics set dedup_cluster_id = null, dedup_action = null, dedup_canonical_key = null;
-- Lưu ý: cost_codes của 72 chuyên đề DVKT có điều kiện (gắn trước đó, #892) không hoàn tác ở đây; trước đó là mảng rỗng.

-- === Bổ sung 17/12/2026 (V-20): sửa căn cứ thanh toán sai ký hiệu/khoản, đối chiếu TT 39/2024 Điều 4c ===
-- KT230: khoản 7,8 -> khoản 12 (khôi phục chuỗi cũ)
update bhyt_review_topics set payment_basis='Khoản 7,8 Điều 4c Thông tư 39/2024/QĐ-BYT ngày 17/11/2024'
 where id='40f976de-c9ec-494b-af5f-0b316384ae62';
-- Chuyên đề giường ngoại khoa sau phẫu thuật không đúng phân loại: khôi phục chuỗi cũ ("QĐ")
update bhyt_review_topics set payment_basis='Khoản 7,8 Điều 4c Thông tư 39/2024/QĐ-BYT ngày 17/11/2024'
 where id='e8610abc-d961-453e-9389-2534ea9cf66a';

-- === Bổ sung 17/12/2026 (V-21): khôi phục từ bảng sao lưu bhyt_topic_normalize_backup_20261217 ===
update bhyt_review_topics t set group_name = nullif(b.old_value,'') from bhyt_topic_normalize_backup_20261217 b where b.topic_id=t.id and b.field='group_name';
update bhyt_review_topics t set is_active = true from bhyt_topic_normalize_backup_20261217 b where b.topic_id=t.id and b.field='is_active';
update bhyt_review_topics t set cost_codes = '{}' from bhyt_topic_normalize_backup_20261217 b where b.topic_id=t.id and b.field='cost_codes';
update bhyt_review_topics t set audit_rule = b.old_value from bhyt_topic_normalize_backup_20261217 b where b.topic_id=t.id and b.field='audit_rule';
