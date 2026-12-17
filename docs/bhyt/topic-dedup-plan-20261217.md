# Chuẩn hóa chuyên đề BHYT — sổ quyết định 17/12/2026

Phạm vi: 1.062 dòng đang hoạt động trên Supabase, một tổ chức. Đọc chỉ-đọc; không sửa Production. Thời điểm chụp sau #892, trước khi #893 hoàn tất. File dữ liệu `topic-dedup-plan-20261217.json` là hàng đợi xử lý cụ thể, không phải cấu hình đã áp dụng. Không chứa định danh tổ chức, bệnh nhân, nhân viên, hay giá trị của các điều kiện nghiệp vụ.

## Phương pháp và kết quả
- Ghép cùng mã chuyên đề hoặc cùng tên chuẩn hóa kiểu `topicContentKey` (#892); dùng thành phần liên thông để không đếm hai lần cụm giao nhau. 108 cụm độc lập, 221 dòng (bảng cũ đếm 110 cụm). **Không** suy từ tên giống nhau ra nội dung giống nhau.
- So sánh group_name, error_type, cost_codes (sắp xếp), legal_basis, payment_basis, audit_rule, deduction_code, deduction_reason, min_interval_days. Chuẩn hóa khoảng trắng, NFC và chữ hoa/thường, không bỏ dấu hoặc số trong điều kiện. So sánh các giá trị có dữ liệu; thiếu dữ liệu không phải bằng chứng tương đương.
- 0 cụm giống hoàn toàn trên các trường nghiệp vụ; 27 ALIAS_REVIEW (56 dòng, 29 ứng viên alias) có cùng một mã, không khác giá trị không rỗng và một bản chính chứa toàn bộ trường có dữ liệu. Cần xác minh tên/ý nghĩa/phạm vi; có thể gom giao diện trước, không tự tắt quy tắc.
- 39 GROUP_ONLY_REVIEW: khác phân nhóm, không thấy xung đột trường nghiệp vụ khác khi so các giá trị không rỗng. Chưa xác minh điều kiện; không hợp nhất thực thi.
- 42 KEEP_VARIANTS: xung đột ít nhất một trường nghiệp vụ ngoài group_name hoặc có nhiều code. Giữ riêng, kiểm tra văn bản và phiên bản hiệu lực.
- 280 chưa có nhóm: 225 không code; 55 có code, chỉ 2 có một nhóm ứng viên từ cụm liên quan. Không tự phân loại 278 dòng còn lại khi thiếu căn cứ.
- 2 dòng tiêu đề (`dvkt co dieu kien dvkt nhom`, `dvkt co dieu kien dvkt nhom dvkt`) có code/cost_codes/audit_rule/legal_basis/min_interval_days trống, payment_basis chỉ là nhãn cột. Đề nghị vô hiệu hóa bằng cờ is_active qua quy trình sao lưu/rollback, không xóa.

## Bàn giao cấu hình
1. Đọc lại snapshot hiện hành (Claude có PR #893 đang mở lúc rà), kiểm tra topic_key, code, group và các trường nghiệp vụ trước cập nhật. Không ghi khi snapshot đã thay đổi.
2. Với ALIAS_REVIEW: đối chiếu tên và căn cứ; canonical_candidate_key là đề xuất bản chính, lưu alias và quyền truy xuất nguồn. Nếu không đủ bằng chứng tương đương, giữ nguyên. Không chuyển một alias thành kết luận pháp lý.
3. GROUP_ONLY_REVIEW: thống nhất taxonomy, không loại điều kiện riêng; KEEP_VARIANTS: phân tách điều kiện/phiên bản/văn bản, giữ các nguồn và mã cũ.
4. Backup được xác minh; dry-run; không xóa hoặc gộp dữ liệu tổ chức khác. Thử tính năng và test finding/money trước-sau; lỗi hoặc mất kết quả thì rollback. Chỉ khi đủ điều kiện mới vô hiệu hóa 2 dòng tiêu đề.
5. Cấu hình một engine, danh mục hiển thị theo chủ đề chuẩn và alias; khử trùng phát hiện theo dòng chi phí, điều kiện và phiên bản. Không trùng tiền, không dùng mỗi tên để hợp nhất rule.
6. Đề xuất 29 alias chưa phải số dòng được loại. Không báo còn 951 hay 949 chuyên đề cho đến khi nghiệm thu bằng dữ liệu thật. Hãy rà 399 quy tắc bằng fingerprint logic/ngưỡng/phạm vi; không chỉ nhãn. Đây là công việc tiếp theo, chưa thực hiện trong hồ sơ này.

## Danh sách các cụm
| Cụm | Hành động đề xuất | Số dòng | Bản chính ứng viên | Trường xung đột |
|---|---|---:|---|---|
| DEDUP-001 | ALIAS_REVIEW | 2 | benh nhan kcb ngoai tru nhieu noi trong cung ngay | — |
| DEDUP-002 | ALIAS_REVIEW | 2 | bo mo mau sai chi dinh | — |
| DEDUP-003 | ALIAS_REVIEW | 2 | bo mo mau sai khoang cach | — |
| DEDUP-004 | ALIAS_REVIEW | 2 | trung du lieu xml | — |
| DEDUP-005 | ALIAS_REVIEW | 2 | chup cat lop vi tinh so nao khong tiem thuoc can quang | — |
| DEDUP-006 | ALIAS_REVIEW | 3 | thanh toan dvkt chuyen khoa nhi doi voi bn 16t | — |
| DEDUP-007 | ALIAS_REVIEW | 2 | dien tim | — |
| DEDUP-008 | ALIAS_REVIEW | 2 | dinh luong acid uric mau | — |
| DEDUP-009 | ALIAS_REVIEW | 2 | dinh luong creatinin | — |
| DEDUP-010 | ALIAS_REVIEW | 2 | do hoat do ck mb isozym mb of creatine kinase mau | — |
| DEDUP-011 | ALIAS_REVIEW | 2 | tien giuong benh nhan yhct | — |
| DEDUP-012 | ALIAS_REVIEW | 3 | giuong hoi suc cap cuu | — |
| DEDUP-013 | ALIAS_REVIEW | 2 | giuong noi khoa loai 1 sai thong tu 37 15 39 | — |
| DEDUP-014 | ALIAS_REVIEW | 2 | giuong cua benh nhan ra vien truoc 09h sang | — |
| DEDUP-015 | ALIAS_REVIEW | 2 | thanh toan tien giuong o cs kcb co so giuong thuc ke cao hon phe duyet sai quy dinh | — |
| DEDUP-016 | ALIAS_REVIEW | 2 | kham rang ham mat nhieu lan | — |
| DEDUP-017 | ALIAS_REVIEW | 2 | lay nut bieu bi ong tai ngoai | — |
| DEDUP-018 | ALIAS_REVIEW | 2 | do hoat do ast got alt gpt ggt | — |
| DEDUP-019 | ALIAS_REVIEW | 2 | nhan vien y te kham benh ke don trong thoi gian phat sinh dot kcb | — |
| DEDUP-020 | ALIAS_REVIEW | 2 | phau thuat thu thuat lan 2 tro di trong cung ca thuc hien | — |
| DEDUP-021 | ALIAS_REVIEW | 2 | sieu am o bung | — |
| DEDUP-022 | ALIAS_REVIEW | 2 | thanh toan sai quy dinh doi voi cac truong hop nguoi den kham suc khoe tai co so kcb | — |
| DEDUP-023 | ALIAS_REVIEW | 2 | thanh toan vtyt ngoai co cau gia pttt khi khong thuc hien pttt co ghi chu chua bao gom | — |
| DEDUP-024 | ALIAS_REVIEW | 2 | thuoc te me trong co cau phau thuat thu thuat | — |
| DEDUP-025 | ALIAS_REVIEW | 2 | thanh toan vtyt co ghi chu khong thanh toan rieng trong tt04 | — |
| DEDUP-026 | ALIAS_REVIEW | 2 | xet nghiem bilirubin khong phu hop | — |
| DEDUP-027 | ALIAS_REVIEW | 2 | xet nghiem ldl noi suy | — |
| DEDUP-028 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-029 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-030 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-031 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-032 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-033 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-034 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-035 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-036 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-037 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-038 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-039 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-040 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-041 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-042 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-043 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-044 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-045 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-046 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-047 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-048 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-049 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-050 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-051 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-052 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-053 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-054 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-055 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-056 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-057 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-058 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-059 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-060 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-061 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-062 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-063 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-064 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-065 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-066 | GROUP_ONLY_REVIEW | 2 | — | group_name |
| DEDUP-067 | KEEP_VARIANTS | 2 | — | group_name, payment_basis |
| DEDUP-068 | KEEP_VARIANTS | 2 | — | group_name, payment_basis |
| DEDUP-069 | KEEP_VARIANTS | 2 | — | group_name, payment_basis |
| DEDUP-070 | KEEP_VARIANTS | 2 | — | group_name, legal_basis, payment_basis |
| DEDUP-071 | KEEP_VARIANTS | 2 | — | group_name, payment_basis |
| DEDUP-072 | KEEP_VARIANTS | 2 | — | group_name, payment_basis |
| DEDUP-073 | KEEP_VARIANTS | 2 | — | group_name, payment_basis |
| DEDUP-074 | KEEP_VARIANTS | 2 | — | legal_basis |
| DEDUP-075 | KEEP_VARIANTS | 2 | — | group_name, payment_basis |
| DEDUP-076 | KEEP_VARIANTS | 2 | — | payment_basis |
| DEDUP-077 | KEEP_VARIANTS | 2 | — | payment_basis |
| DEDUP-078 | KEEP_VARIANTS | 2 | — | group_name, payment_basis |
| DEDUP-079 | KEEP_VARIANTS | 2 | — | legal_basis, payment_basis |
| DEDUP-080 | KEEP_VARIANTS | 2 | — | legal_basis, payment_basis |
| DEDUP-081 | KEEP_VARIANTS | 2 | — | legal_basis, payment_basis |
| DEDUP-082 | KEEP_VARIANTS | 2 | — | legal_basis, payment_basis |
| DEDUP-083 | KEEP_VARIANTS | 2 | — | legal_basis, payment_basis |
| DEDUP-084 | KEEP_VARIANTS | 2 | — | payment_basis |
| DEDUP-085 | KEEP_VARIANTS | 2 | — | legal_basis, payment_basis |
| DEDUP-086 | KEEP_VARIANTS | 2 | — | legal_basis, payment_basis |
| DEDUP-087 | KEEP_VARIANTS | 2 | — | legal_basis, payment_basis |
| DEDUP-088 | KEEP_VARIANTS | 2 | — | legal_basis, payment_basis |
| DEDUP-089 | KEEP_VARIANTS | 2 | — | legal_basis, payment_basis |
| DEDUP-090 | KEEP_VARIANTS | 2 | — | payment_basis |
| DEDUP-091 | KEEP_VARIANTS | 2 | — | legal_basis, payment_basis |
| DEDUP-092 | KEEP_VARIANTS | 2 | — | legal_basis, payment_basis |
| DEDUP-093 | KEEP_VARIANTS | 2 | — | payment_basis |
| DEDUP-094 | KEEP_VARIANTS | 2 | — | legal_basis, payment_basis |
| DEDUP-095 | KEEP_VARIANTS | 2 | — | legal_basis, payment_basis |
| DEDUP-096 | KEEP_VARIANTS | 2 | — | payment_basis |
| DEDUP-097 | KEEP_VARIANTS | 2 | — | legal_basis, payment_basis |
| DEDUP-098 | KEEP_VARIANTS | 2 | — | payment_basis |
| DEDUP-099 | KEEP_VARIANTS | 2 | — | legal_basis, payment_basis |
| DEDUP-100 | KEEP_VARIANTS | 2 | — | payment_basis |
| DEDUP-101 | KEEP_VARIANTS | 2 | — | legal_basis, payment_basis |
| DEDUP-102 | KEEP_VARIANTS | 2 | — | legal_basis, payment_basis |
| DEDUP-103 | KEEP_VARIANTS | 4 | — | legal_basis, payment_basis |
| DEDUP-104 | KEEP_VARIANTS | 2 | — | legal_basis, payment_basis |
| DEDUP-105 | KEEP_VARIANTS | 2 | — | legal_basis, payment_basis |
| DEDUP-106 | KEEP_VARIANTS | 2 | — | legal_basis, payment_basis |
| DEDUP-107 | KEEP_VARIANTS | 3 | — | legal_basis |
| DEDUP-108 | KEEP_VARIANTS | 2 | — | group_name, payment_basis |
