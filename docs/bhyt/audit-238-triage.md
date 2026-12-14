# Đối chiếu audit "238 quy tắc" (snapshot 5e8113c6) với HEAD hiện tại — 14/12/2026

Audit gốc là ảnh chụp nhánh `claude/test-account-migration-issues-e3qyfo` @ 5e8113c6, KHÔNG phải nhánh PR #839. Các nghi vấn mức "Suy từ code" chưa phải kết luận pháp lý. Cột "Kiểm ở HEAD" chỉ ghi điều tôi thật sự đã đọc/grep trong lượt này; mục không ghi là CHƯA kiểm lại ở HEAD (không được hiểu là đã sửa).
Head PR #839: `f9e38213` là tổ tiên của HEAD (đủ commit, không mất commit nào).

| ID | Kiểm ở HEAD (bằng chứng) | Trạng thái |
|---|---|---|
| T01 | `item_name` alias đặt `ten cp` đầu (route/engine dòng 105); `MA_BENH_KT` đã đọc vào ICD (engine ~268, `ma benh kt`); alias người thực hiện có `ma nguoi thuc hien` (dòng 119). Chưa kiểm: chọn cặp mã/tên theo loại chi phí, mã nhân sự rỗng nhưng tên có giá trị | ALREADY FIXED (một phần) — chưa kiểm hết các ca test T01 |
| T02 | Có `bhyt-cost-type.ts` + `isDrugGroup/isSupplyGroup` dùng chung (reference-rules, vtyt-tender-rules). Chưa đối chiếu lại bảng MA_NHOM với QĐ 3556 trong lượt này | ALREADY FIXED (một phần) |
| T03 | Có `bhyt-cross-partition.ts` + `bhyt-order-invariance.test.ts` (đảo/chia lô); chưa kiểm ca "bệnh nhân vượt kích thước chunk" riêng | PARTIAL |
| T04 | Mã khoa theo kỳ hiệu lực + ngày dịch vụ (route ~117). Chưa kiểm `technique_department_approvals.effective_date` | PARTIAL — chưa kiểm |
| T05 | Giá NQ theo `effective_from/to`, không dùng `decision_date` (route 157–192) | ALREADY FIXED (cần ca test biên) |
| T06 | RPC chunk 300 (staff-scope:85); `bhyt-staff-scope-coverage.test.ts` tồn tại; chưa kiểm cap 400 đã bỏ/401 người | PARTIAL — chưa kiểm |
| T07, T08 | Có `bhyt-shared-bed*.test.ts`, bed v3 (phiên trước) — xem `money-formula-matrix.md`; chưa kiểm CV644/KT251 theo văn bản gốc (nguồn bị chặn) | BLOCKED BY SOURCE (ngưỡng 4h/50%/33% chưa xác minh nguyên văn) |
| T09 | Regex có ranh giới từ cho "búi trĩ" ≠ "bìu" (dvkt-rules:119) | ALREADY FIXED (một phần) |
| T10 | OXYCODONE sửa (oral); DIACEREIN allow/deny, carvedilol… chưa kiểm lại | NOT VERIFIED |
| T11 | EQUIP_REQUIRED explicit (migration 20261213000001); chưa kiểm ca file thiếu MA_MAY | PARTIAL |
| T12 | Phân loại MA_LOAI_KCB một nơi (`bhyt-data-quality.ts` 26–51, mã ngoài 01–16 không kết luận) | ALREADY FIXED |
| T13 | Thiếu MA_BN/ngày → `R.noData` (interval-rules:36) | ALREADY FIXED |
| T14 | Đã sửa thiếu ngày (phiên trước); chưa rà đơn vị/scope | PARTIAL |
| T15 | Rule Master sinh bởi script (`docs/bhyt-rule-master.md`, 305 quy tắc) — KHÔNG phải checklist 238 dòng nguyên bản (audit gốc không có trong repo; chỉ có phần dán trong hội thoại) | NOT DONE (cần file audit gốc để đối chiếu ID) |
| T16 | Phân trang đầy đủ (route 136, không `.limit` cắt im lặng) ✔; nhánh `kind=INSURER` vẫn còn (route 99, 475) — chưa gỡ vì chưa kiểm caller | PARTIAL |
| T17 | `bhyt-rule-assurance.ts`, evidence `insufficient/noData`; UI đã có cảnh báo "không có phát hiện ≠ đúng"; chưa có đủ 6 trạng thái PASS/FAIL/REVIEW_REQUIRED/INSUFFICIENT_DATA/REFERENCE_MISSING/NOT_APPLICABLE ở schema | PARTIAL |
| T18 | Không còn 79463/235/49 trong mã sản xuất (chỉ trong test); RLS siết (migration 20261214000001/2, test 2 tổ chức giả lập) | ALREADY FIXED / test mô phỏng; CHƯA áp production |

## Thay đổi thực tế trong lượt này (có test)
- `DVKT_CHEMO_INPATIENT_OUTPATIENT_PRICE` (chuyên đề DV.AG.0003, TT 22/2023 PL3 STT 1181/1182): mã `03.2793.1169`/`12.0368.1169` ở ca nội trú (MA_LOAI_KCB=3) → cảnh báo cần đối chiếu; thiếu/sai loại KCB → noData; tiền chênh null (thiếu bảng giá). 3 test.
- `EXAM_VISIT_RATIO_SCALE` (lượt trước).

## Chuyên đề nhóm A đã đọc nguyên văn (bảng TTH, Drive) và quyết định
| Chuyên đề | Quyết định |
|---|---|
| 3.44 truyền hóa chất nội trú áp giá ngoại trú | ĐÃ TRIỂN KHAI (trên) |
| 8.1 VTYT tiêm truyền nội trú / VT.SQ.0003-0004 | ĐÃ CÓ `LAB_PAIR_INJECTION_SUPPLIES_WITH_INJECTION_SERVICE` (phần "cùng ngày y lệnh với DV tiêm truyền"); VT.SQ.0003 (VTYT khi không có thuốc tiêm cùng ngày/khoa) chưa có — cần phân loại thuốc tiêm bằng `route` đã parse; để lại |
| 3.101 PHCN vượt định mức (tối đa 6 DVKT/ngày; 3 vận động trị liệu…) | BLOCKED — cần danh mục phân loại DVKT PHCN (vận động/hoạt động/ngôn ngữ/vật lý trị liệu) theo mã; nguồn ghi "từ 20/9/2023 không chạy chuyên đề chung do trùng thông báo định kỳ của TTĐT" |
| 7.70 / TH.CC.0004-0005 thuốc cản quang trong cơ cấu giá / ở BN không có DVKT "chưa bao gồm" | BLOCKED — cần cờ "chưa bao gồm thuốc cản quang" trong danh mục DVKT |
| 6.68 XN.CC.0001 Cartridge Xpert | BLOCKED — cần xác nhận nguồn viện trợ (không có trong dữ liệu XML); giảm trừ 231.000/759.000 đ theo thời điểm giá TT13/TT22 |
| 7.72 Tenofovir alafenamide ngoài danh mục TT20/2022 | Nguồn ghi "Không chạy do CĐ TTĐT"; cần danh mục thuốc TT20/2022 theo mã — NOT DONE |
| 3.58 nội soi TMH sai chỉ định (QĐ 5643) | Điều kiện nằm ở QĐ 5643 (không đọc được) — BLOCKED |
| 3.22, 3.97, 9.27 | Chưa đọc nguyên văn lượt này — NOT DONE |
