
-- === Bổ sung 17/12/2026 (V-20): sửa căn cứ thanh toán sai ký hiệu/khoản, đối chiếu TT 39/2024 Điều 4c ===
-- KT230: khoản 7,8 -> khoản 12
update bhyt_review_topics set payment_basis='Khoản 7,8 Điều 4c Thông tư 39/2024/QĐ-BYT ngày 17/11/2024'
 where id='40f976de-c9ec-494b-af5f-0b316384ae62';
-- Chuyên đề giường ngoại khoa sau phẫu thuật không đúng phân loại: khôi phục chuỗi cũ ("QĐ")
update bhyt_review_topics set payment_basis='Khoản 7,8 Điều 4c Thông tư 39/2024/QĐ-BYT ngày 17/11/2024'
 where id='e8610abc-d961-453e-9389-2534ea9cf66a';
