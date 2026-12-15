# Đối chiếu 51 chuyên đề ngày 15/12/2026

Tập đối chiếu gồm 49 mục đánh số và hai mục T78 trong bản chụp `topic-semantic-matrix.md`. Đối chiếu theo mã mục, không cộng các bản ghi lặp. Không dùng số dòng đã ánh xạ làm số chuyên đề đã xác minh pháp lý.

- 12 mục có kiểm tra liên quan từ trước, có mục chỉ được bao phủ một phần.
- 13 mục dùng 12 mã mới. 3.22 và T78:25 cùng dùng một kiểm tra. Bảy mã sàng lọc trả cảnh báo mức thấp và không tính tiền. Năm mã yêu cầu xem hồ sơ chỉ ghi thiếu dữ liệu, không tự ghi nhận vi phạm.
- 26 bộ lọc riêng trong màn hình nhập HIS. Chọn file rồi mở “Lọc hồ sơ cần đối chiếu”. Dùng một đơn vị, một kỳ dữ liệu. Kiểm tra trang và dòng trên file gốc. Không cộng số dòng thành số tiền hoặc số vi phạm. Thiếu tên, mã hay mốc thời gian có thể bỏ sót. Bộ lọc này không thay đổi kết quả của 321 mã trong danh mục.

## Nguồn và giới hạn

Đối chiếu [bảng chuyên đề nội bộ](https://docs.google.com/spreadsheets/d/1eep4yxgsZAbOxvz1GsMHItvfWv5ZPDXq/edit) theo trang nghiệp vụ và STT cho 49 mục đánh số. Hai mục T78 lấy từ ma trận lưu trong dự án, chưa có bản gốc KT95/KT144. Sổ tay dùng để tìm hồ sơ cần xem, không phải văn bản quy phạm.

DM1 và DM2 dưới đây là các danh mục trong [17/VBHN-BYT](https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf). Đã đọc các mục nêu trong bảng. [Phụ lục TT 39/2024/TT-BYT, trang 13](https://datafiles.chinhphu.vn/cpp/files/vbpq/2024/11/39-byt-kem.pdf#page=13) xác nhận ngưỡng PHCN theo ngày là 6 kỹ thuật tổng cộng, trong đó tối đa 4 vật lý trị liệu và 3 kỹ thuật khác. Bản OCR trước đây thiếu số 6. Đọc điều khoản chưa đủ để kết luận về hiệu lực cho từng ngày dịch vụ, mã tương đương hoặc giá được duyệt tại cơ sở. Không nâng trạng thái tự động sang VERIFIED.

Điều 4 khoản 4 điểm a cần đối chiếu cả hai yếu tố, dịch vụ nằm trong quy trình và chi phí đã có trong giá dịch vụ khác. Trùng phút hoặc trùng ca không chứng minh được hai yếu tố. Không dùng [TT 22/2023/TT-BYT](https://vanban.chinhphu.vn/?classid=1&docid=209133&orggroupid=4&pageid=27160) làm bảng giá hiện hành khi chưa đối chiếu hiệu lực và quyết định giá cụ thể.

3.18 chỉ quy đổi giờ/ngày theo tỷ lệ có trong dữ liệu và đối chiếu tổng ngày giường, không áp lưu lượng giả định khi đơn vị là lít. 3.43 dùng ngày y lệnh và dung sai một giờ từ sổ tay, không áp cho ca vào ra cùng ngày. 3.31 và 6.42 chỉ xem mã lặp trong cùng lượt ngoại trú, đơn vị lần. 9.27 không tính xét nghiệm máy và không suy diễn trùng thời gian là vi phạm. 6.48 chưa có quyết định giá gộp. 7.72 không kết luận loại thuốc chỉ vì khác dạng hoạt chất. Mọi quyết định giảm trừ cần đối chiếu hồ sơ và căn cứ còn hiệu lực.

| Mục | Tên rút gọn | Cách xử lý | Mã kiểm tra | Điều khoản đã đọc hoặc phần còn thiếu |
|---|---|---|---|---|
| 3.6 | Dịch vụ kỹ thuật PHCN đề nghị thanh toán BHYT vượt định mức | Có sẵn, một phần | `DVKT_REHAB_DAILY + REF_STAFF_OUT_OF_SCOPE` | DM2 mục 18 chỉ xác nhận ngưỡng theo ngày, cần hồ sơ hành nghề |
| 3.7 | Các dịch vụ kỹ thuật phục hồi chức năng thanh toán vượt liệu trình | Có sẵn, một phần | `DVKT_REHAB_DAILY` | DM2 mục 18, chưa đủ căn cứ tính theo liệu trình |
| 3.8 | DVKT PHCN không có tác dụng với bệnh Thoái hóa cột sống cổ/ cột sống thắt lưng- cùng | Lọc tại thiết bị | `manualTopics 3.8` | Chưa xác minh đủ văn bản và phạm vi áp dụng |
| 3.9 | Vận động trị liệu hô hấp | Lọc tại thiết bị | `manualTopics 3.9` | Chưa xác minh đủ văn bản và phạm vi áp dụng |
| 3.10 | PHCN: Bó Parafin, Hồng ngoại, Chườm nóng, từ trường nhiệt, bùn khoáng | Lọc tại thiết bị | `manualTopics 3.10` | Chưa xác minh đủ văn bản và phạm vi áp dụng |
| 3.11 | DVKT Đông y, PHCN sai chỉ định | Lọc tại thiết bị | `manualTopics 3.11` | Chưa xác minh đủ văn bản và phạm vi áp dụng |
| 3.13 | Dịch vụ kỹ thuật không được thực hiện cho bệnh nhân điều trị nội trú | Lọc tại thiết bị | `manualTopics 3.13` | Chưa xác minh đủ văn bản và phạm vi áp dụng |
| 3.18 | Thở máy, Oxy vượt quá số ngày điều trị | Sàng lọc mới | `DVKT_RESP_BED_DAYS` | Chưa xác minh đủ văn bản và phạm vi áp dụng |
| 3.22 | Siêu âm thực hiện đồng thời với DVKT điện quang can thiệp | Sàng lọc mới | `DVKT_BIOPSY_GUIDANCE` | Điều 4 khoản 4 điểm a, chưa xác minh riêng từng cấu phần giá |
| 3.27 | Các dịch vụ kỹ thuật: Siêu âm trong lòng mạch hoặc Đo dự trữ lưu lượng động mạch vành | Có sẵn, một phần | `DVKT_CORONARY_SUPPORT` | DM2 mục 51, cần chứng từ can thiệp |
| 3.31 | Bệnh nhân thừa dịch vụ kỹ thuật ngoại trú | Sàng lọc mới | `DVKT_OUTPATIENT_REPEAT` | Chưa xác minh đủ văn bản và phạm vi áp dụng |
| 3.37 | Truyền hóa chất tĩnh mạch thống kê thanh toán nhiều hơn ngày sử dụng hóa chất | Lọc tại thiết bị | `manualTopics 3.37` | Chưa xác minh đủ văn bản và phạm vi áp dụng |
| 3.43 | Thở máy thống kê thừa so với thời gian ra, vào viện | Sàng lọc mới | `DVKT_VENT_BOUNDARY_HOURS` | Chưa xác minh đủ văn bản và phạm vi áp dụng |
| 3.44 | Truyền hóa chất tĩnh mạch ở bệnh nhân nội trú áp sai giá ngoại trú | Có sẵn, một phần | `DVKT_CHEMO_INPATIENT_OUTPATIENT_PRICE` | Chưa xác nhận quyết định giá áp dụng tại cơ sở |
| 3.48 | Nội soi thực quản, dạ dày, tá tràng sai chỉ định | Lọc tại thiết bị | `manualTopics 3.48` | Chưa xác minh đủ văn bản và phạm vi áp dụng |
| 3.57 | Lấy nút biểu bì ống tai ngoài | Lọc tại thiết bị | `manualTopics 3.57` | Chưa xác minh đủ văn bản và phạm vi áp dụng |
| 3.58 | Nội soi tai mũi họng không đúng chỉ định theo Quyết định: 5643/QĐ - BYT ngày 31/12/20 | Lọc tại thiết bị | `manualTopics 3.58` | Chưa xác minh đủ văn bản và phạm vi áp dụng |
| 3.74 | Tắm điều trị bệnh nhân bỏng | Có sẵn, một phần | `DVKT_BURN_BATH_OVER_CASE_CAP` | DM1 mục 2, kiểm tra ngoại lệ bỏng nặng |
| 3.78 | Tập nuốt | Có sẵn, một phần | `DVKT_SWALLOW_VISIT_COUNT + DVKT_SWALLOW_SUPPORT` | DM2 mục 39, cần xác nhận rối loạn nuốt |
| 3.79 | Điều trị bằng bồn xoáy hoặc bể sục | Có sẵn, một phần | `DVKT_WHIRLPOOL_OVER_CASE_CAP` | DM2 mục 40, đối chiếu chỉ định |
| 3.84 | Thở máy xâm nhập hai phổi độc lập | Có sẵn, một phần | `DVKT_LUNG_SUPPORT` | DM2 mục 5, kiểm tra hồ sơ thực hiện |
| 3.86 | Điều trị rối loạn nhịp tim phức tạp bằng sóng cao tần | Yêu cầu hồ sơ | `DVKT_COMPLEX_RF_RECORD` | DM2 mục 7 |
| 3.88 | Đo đa ký hô hấp | Có sẵn, một phần | `DVKT_SLEEP_SUPPORT` | DM2 mục 9, không suy ra mục đích chẩn đoán chỉ bằng ICD |
| 3.91 | Tiêm khớp (khớp/gân /điểm bám gân/ cân/cạnh cột sống /ngoài màng cứng) | Có sẵn, một phần | `DVKT_JOINT_INJECTION_OVER_CASE_CAP` | DM2 mục 13, cần vị trí và lịch sử 12 tháng |
| 3.93 | Tiêm Botulinum toxine vào cơ thành bàng quang để điều trị bàng quang tăng hoạt động | Yêu cầu hồ sơ | `DVKT_BLADDER_RECORD` | DM2 mục 41 |
| 3.97 | Thanh toán các DVKT phục hồi chức năng đối với các trường hợp chống chỉ định theo Quy | Lọc tại thiết bị | `manualTopics 3.97` | Chưa xác minh đủ văn bản và phạm vi áp dụng |
| 3.101 | Thanh toán dịch vụ kỹ thuật vật lý trị liệu vượt quá số lượng quy định tại Thông tư s | Có sẵn, một phần | `DVKT_REHAB_DAILY` | DM2 mục 18, cần xác nhận phân nhóm mã |
| 4.2 | Bơm thông lệ đạo | Lọc tại thiết bị | `manualTopics 4.2` | Chưa xác minh đủ văn bản và phạm vi áp dụng |
| 4.5 | Phẫu thuật Viêm phúc mạc ruột thừa | Lọc tại thiết bị | `manualTopics 4.5` | Chưa xác minh đủ văn bản và phạm vi áp dụng |
| 4.6 | Tạo thông Động tĩnh mạch | Lọc tại thiết bị | `manualTopics 4.6` | Chưa xác minh đủ văn bản và phạm vi áp dụng |
| 4.8 | Điều trị bằng máy kéo giãn cột sống | Lọc tại thiết bị | `manualTopics 4.8` | Chưa xác minh đủ văn bản và phạm vi áp dụng |
| 5.30 | CT scanner ổ bụng rộng rãi | Lọc tại thiết bị | `manualTopics 5.30` | Chưa xác minh đủ văn bản và phạm vi áp dụng |
| 5.33 | Chụp cắt lớp vi tính sọ não không tiêm thuốc cản quang | Lọc tại thiết bị | `manualTopics 5.33` | Chưa xác minh đủ văn bản và phạm vi áp dụng |
| 6.31 | Đo hoạt độ CK | Lọc tại thiết bị | `manualTopics 6.31` | Chưa xác minh đủ văn bản và phạm vi áp dụng |
| 6.36 | Xét nghiệm Bilirubin không phù hợp | Lọc tại thiết bị | `manualTopics 6.36` | Chưa xác minh đủ văn bản và phạm vi áp dụng |
| 6.42 | Thừa xét nghiệm ở BN ngoại trú | Sàng lọc mới | `DVKT_LAB_OUTPATIENT_REPEAT` | Chưa xác minh đủ văn bản và phạm vi áp dụng |
| 6.43 | Xét nghiệm Giải phẫu bệnh thống kê thừa | Lọc tại thiết bị | `manualTopics 6.43` | Chưa xác minh đủ văn bản và phạm vi áp dụng |
| 6.48 | Xét nghiệm Kháng thể kháng dsDNA và Kháng thể kháng nhân thống kê thanh toán sai | Sàng lọc mới | `DVKT_ANA_DSDNA_PAIR` | Chưa xác minh đủ văn bản và phạm vi áp dụng |
| 6.57 | Xét nghiệm đột biến gen BRAF | Yêu cầu hồ sơ | `DVKT_BRAF_RECORD` | DM2 mục 97 |
| 6.58 | Xét nghiệm đột biến gen EGFR | Yêu cầu hồ sơ | `DVKT_EGFR_RECORD` | DM2 mục 98 |
| 6.59 | Xét nghiệm đột biến gen KRAS | Yêu cầu hồ sơ | `DVKT_KRAS_RECORD` | DM2 mục 99 |
| 6.68 | Thanh toán chí phí Cartrige trong cơ cấu giá Xét nghiệm Mycobacterium tuberculosis đị | Có sẵn, một phần | `LAB_PAIR_XPERT_CARTRIDGE_IN_PRICE` | Thiếu cơ cấu giá gốc và chứng từ nguồn viện trợ |
| 6.76 | XN Helicobacter pylori ab test (máu) không thanh toán do chưa thống nhất phiên tương  | Lọc tại thiết bị | `manualTopics 6.76` | Chưa xác minh đủ văn bản và phạm vi áp dụng |
| 7.70 | Thanh toán thuốc cản quang ở BN không thực hiện DVKT được thanh toán thuốc cản quang  | Lọc tại thiết bị | `manualTopics 7.70` | Chưa xác minh đủ văn bản và phạm vi áp dụng |
| 7.72 | Thuốc có hoạt chất Tenofovir alafenamide, không thuộc danh mục thanh toán BHYT tại Th | Lọc tại thiết bị | `manualTopics 7.72` | Chưa xác minh đủ văn bản và phạm vi áp dụng |
| 8.1 | Vật tư y tế của bệnh nhân nội trú không sử dụng thuốc tiêm | Lọc tại thiết bị | `manualTopics 8.1` | Đối chiếu chi phí ngày giường và ngoại lệ, không mặc định vật tư thừa |
| 9.25 | Chỉ định thuốc trước khi có kết quả cận lâm sàng | Lọc tại thiết bị | `manualTopics 9.25` | Chưa xác minh đủ văn bản và phạm vi áp dụng |
| 9.27 | Một người bệnh được thực hiện đồng thời nhiều DVKT khác nhau bởi nhiều nhân viên y tế | Sàng lọc mới | `DVKT_PARALLEL_STAFF` | Chưa xác minh đủ văn bản và phạm vi áp dụng |
| 9.46 | Đề nghị thanh toán số lượng không phù hợp (Bệnh án YHCT ngày vào, ngày ra không phù h | Lọc tại thiết bị | `manualTopics 9.46` | Chưa xác minh đủ văn bản và phạm vi áp dụng |
| T78:25 | Không thanh toán thêm dịch vụ Siêu âm khi đã thanh toán dịch vụ Chọc sinh thiết u, hạ | Sàng lọc mới | `DVKT_BIOPSY_GUIDANCE` | Điều 4 khoản 4 điểm a, chưa xác minh nguồn KT95 |
| T78:43 | Không thanh toán DVKT tiêm bắp, tiêm tĩnh mạch, truyền tĩnh mạch, tháo bột, cắt chỉ,  | Lọc tại thiết bị | `manualTopics T78:43` | Điều 4 khoản 4 điểm a, chưa xác minh nguồn KT144 |
