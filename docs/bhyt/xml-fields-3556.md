# Chỉ tiêu dữ liệu XML BHYT — QĐ 3556/QĐ-BYT (sửa đổi QĐ 130, 4750, 3176)

Nguồn: file "QĐ 3556 QĐBYT_Chuẩn dữ liệu đầu ra (sửa 3176)" trên Drive. Mỗi chỉ tiêu: kiểu, kích thước tối đa, **diễn giải hiệu lực** (ưu tiên nội dung sửa đổi theo 3556, rồi theo 3176, rồi QĐ 130). Cuối mỗi chỉ tiêu ghi nguồn của diễn giải.


## XML0 — Bảng chỉ tiêu dữ liệu về trạng thái khám bệnh, chữa bệnh (Ban hành kèm theo Quyết định số /QĐ-BYT ngày / /2026 của Bộ trưởng Bộ Y tế)

### MA_LK (Chuỗi, tối đa 100)
Là mã đợt điều trị duy nhất (dùng để liên kết giữa Bảng chỉ tiêu tổng hợp khám bệnh, chữa bệnh (bảng XML 1) và các bảng còn lại ban hành kèm theo Quyết định này trong một lần khám bệnh, chữa bệnh (PRIMARY KEY)).
*Nguồn: 130*

### STT (Số, tối đa 10)
Là số thứ tự tăng từ 1 đến hết trong một lần gửi dữ liệu.
*Nguồn: 130*

### MA_BN (Chuỗi, tối đa 100)
Là mã người bệnh theo quy định của cơ sở KBCB
*Nguồn: 130*

### HO_TEN (Chuỗi, tối đa 255)
Là họ và tên của người bệnh.
- Lưu ý: Trường hợp trẻ sau khi sinh ra được hưởng quyền lợi BHYT theo quy định của Luật BHYT nhưng chưa được cơ quan BHXH cấp thẻ BHYT do chưa làm thủ tục cấp giấy khai sinh thì cơ sở KBCB thực hiện ghi họ và tên của trẻ theo quy định tại điểm b khoản 1 Điều 10 Thông tư số 30/2020/TT-BYT ngày 31 tháng 12 năm 2020 của Bộ trưởng Bộ Y tế quy định chi tiết và hướng dẫn biện pháp thi hành một số điều của Nghị định số 146/2018/NĐ-CP ngày 17/10/2018 của Chính phủ quy định chi tiết và hướng dẫn biện pháp thi hành một số điều của Luật BHYT, cụ thể:
+ Nếu trẻ sơ sinh có mẹ hoặc cha (bố): ghi theo họ và tên của mẹ hoặc của cha (bố);
+ Nếu trẻ sơ sinh không có mẹ hoặc cha (bố) nhưng có người giám hộ: ghi theo họ và tên của người giám hộ;
+ Nếu trẻ sơ sinh không có người nhận hoặc bỏ rơi tại cơ sở KBCB: ghi tên cơ sở KBCB nơi đang thực hiện việc điều trị cho trẻ.
*Nguồn: 130*

### SO_CCCD (Chuỗi, tối đa n)
Sửa đổi toàn bộ nội dung diễn giải:
- Ghi số căn cước công dân hoặc số định danh cá nhân trên thẻ căn cước hoặc giấy chứng nhận căn cước hoặc giấy khai sinh của người bệnh. 
- Trường hợp người bệnh là người nước ngoài thì ghi số hộ chiếu.
- Trường hợp bất khả kháng như trẻ sơ sinh hoặc người bệnh mất ý thức, tâm thần không thể lấy được thông tin số định danh cá nhân của người bệnh thì để trống.
- Thay đổi kích thước tối đa n ký tự.
*Nguồn: 3556/3176*

### NGAY_SINH (Chuỗi, tối đa 12)
Ghi ngày, tháng, năm sinh ghi trên thẻ BHYT của người bệnh, gồm 12 ký tự, bao gồm: 04 ký tự năm + 02 ký tự tháng + 02 ký tự ngày + 02 ký tự giờ + 02 ký tự phút. 
Lưu ý:
- Trường hợp không có thông tin giờ, phút sinh thì ký tự giờ và phút được mặc định là 0000; 
- Trường hợp không có thông tin ngày sinh, tháng sinh thì ký tự ngày sinh, tháng sinh được mặc định là 0000;
- Trường hợp trẻ mới sinh (từ đủ 28 ngày tuổi trở xuống) thì phải ghi đầy đủ thông tin ngày, tháng, năm, giờ, phút sinh của trẻ (nếu có);
- Trường hợp trẻ bị bỏ rơi mà không xác định được thông tin chính xác ngày, tháng, năm, giờ, phút sinh của trẻ thì ghi theo thời điểm mà cơ sở KBCB tiếp nhận trẻ.
*Nguồn: 130*

### GIOI_TINH (Số, tối đa 1)
Là mã giới tính của người bệnh (1: Nam; 2: Nữ; 3: Chưa xác định)
*Nguồn: 130*

### MA_THE_BHYT (Chuỗi, tối đa n)
Bổ sung nội dung diễn giải:
Tăng kích thước tối đa lên "n" ký tự
*Nguồn: 3556*

### MA_DKBD (Chuỗi, tối đa 5)
Ghi mã cơ sở KBCB nơi người bệnh đăng ký ban đầu ghi trên thẻ BHYT, gồm có 05 ký tự. 
Lưu ý đối với một số trường hợp sau:
- Trường hợp người bệnh chưa có thẻ BHYT nhưng được cơ quan BHXH cấp mã thẻ tạm thời: Ghi theo 02 ký tự cuối của mã đơn vị hành chính của tỉnh, thành phố trực thuộc Trung ương nơi người bệnh cư trú (Quy định tại Phụ lục 1 Thông tư số 07/2016/TT-BCA ngày 01 tháng 2 năm 2016 của Bộ trưởng Bộ Công an) + 000. Ví dụ: Hà Nội thì ghi là 01000.
- Riêng đối với trẻ em hoặc người đã hiến bộ phận cơ thể người thì thực hiện theo quy định tại Điều 10 Thông tư số 30/2020/TT-BYT;
- Trường hợp người bệnh không KBCB BHYT thì để trống trường thông tin này.
*Nguồn: 130*

### GT_THE_TU (Chuỗi, tối đa n)
Bổ sung nội dung diễn giải:
Tăng kích thước tối đa lên "n" ký tự
*Nguồn: 3556*

### GT_THE_DEN (Chuỗi, tối đa n)
Bổ sung nội dung diễn giải:
Tăng kích thước tối đa lên "n" ký tự
*Nguồn: 3556*

### MA_DOITUONG_KCB (Chuỗi, tối đa 50)
Sửa đổi toàn bộ nội dung diễn giải:
- Ghi mã đối tượng đến KBCB theo Bộ mã DMDC do Bộ trưởng Bộ Y tế ban hành;
- Tăng kích thước tối đa lên 50 ký tự, trường hợp có nhiều mã đối tượng đến KBCB thì ghi đầy đủ các mã đối tượng đến KBCB, phân cách bằng dấu chấm phẩy “;”.
*Nguồn: 3556*

### NGAY_VAO (Chuỗi, tối đa 12)
Ghi thời điểm người bệnh đến KBCB, gồm 12 ký tự, trong đó: 04 ký tự năm + 02 ký tự tháng + 02 ký tự ngày + 02 ký tự giờ (định dạng theo 24 giờ) + 02 ký tự phút.
Ví dụ: người bệnh đến KBCB lúc 15 giờ 20 phút ngày 31/03/2017 được hiển thị là: 201703311520
*Nguồn: 130*

### NGAY_VAO_NOI_TRU (Chuỗi, tối đa 12)
Bổ sung trường mới: Ghi thời điểm người bệnh vào điều trị nội trú hoặc điều trị ban ngày, gồm 12 ký tự, theo định dạng yyyymmddHHMM.
*Nguồn: 3556/3176*

### LY_DO_VNT (Chuỗi, tối đa n)
Bổ sung trường mới: Ghi lý do vào nội trú, áp dụng đối với trường hợp điều trị nội trú hoặc điều trị ban ngày (bao gồm cả triệu chứng lâm sàng hoặc các lý do khác khiến cho người bệnh đến cơ sở KBCB).
*Nguồn: 3556/3176*

### MA_LY_DO_VNT (Chuỗi, tối đa 5)
Bổ sung trường mới: Ghi mã lý do người bệnh vào điều trị nội trú theo quy định của Bộ Y tế. 
Lưu ý: Trường thông tin này áp dụng bắt buộc thực hiện khi Bộ Y tế ban hành danh mục mã lý do vào điều trị nội trú và có văn bản hướng dẫn.
*Nguồn: 3176*

### MA_LOAI_KCB (Chuỗi, tối đa 10)
Sửa đổi toàn bộ nội dung diễn giải:
- Ghi mã loại hình KBCB theo Phụ lục 01 ban hành kèm theo Quyết định số 1804/QĐ-BYT ngày 19/6/2026 của Bộ trưởng Bộ Y tế và các văn bản sửa đổi, bổ sung;
- Tăng kích thước tối đa lên 10 ký tự;
- Trường hợp người bệnh trong một lần KBCB có nhiều loại hình KBCB (Ví dụ: Khám bệnh ngoại trú sau đó được chỉ định nhập viện điều trị nội trú theo yêu cầu chuyên môn...) thì cơ sở KBCB ghi đầy đủ các mã loại hình KBCB, phân cách bằng dấu chấm phẩy (;).
*Nguồn: 3556*

### MA_CSKCB (Chuỗi, tối đa 5)
Ghi mã cơ sở KBCB nơi người bệnh đến khám bệnh, điều trị do cơ quan có thẩm quyền cấp.
*Nguồn: 130*

### MA_DICH_VU (Chuỗi, tối đa 50)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi mã dịch vụ kỹ thuật hoặc mã dịch vụ khám bệnh thực hiện đối với người bệnh, theo quy định tại Bộ mã danh mục dùng chung (DMDC) do Bộ trưởng Bộ Y tế ban hành trong trường hợp phát sinh chi phí đầu tiên tại khoa điều trị nội trú hoặc khoa điều trị ban ngày hoặc khoa điều trị ngoại trú là dịch vụ kỹ thuật hoặc tiền khám bệnh.
*Nguồn: 3556/3176*

### TEN_DICH_VU (Chuỗi, tối đa 1024)
Sửa lại diễn giải: Ghi tên dịch vụ kỹ thuật hoặc tên dịch vụ khám bệnh tương ứng trong trường hợp phát sinh chi phí đầu tiên tại khoa điều trị nội trú hoặc khoa điều trị nội trú ban ngày hoặc khoa điều trị ngoại trú là dịch vụ kỹ thuật hoặc tiền khám bệnh.
*Nguồn: 3176*

### MA_THUOC (Chuỗi, tối đa 255)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi mã hoạt chất của thuốc theo quy định tại Bộ mã danh mục dùng chung do Bộ Y tế ban hành trong trường hợp phát sinh chi phí đầu tiên tại khoa điều trị nội trú hoặc khoa điều trị nội trú ban ngày hoặc khoa điều trị ngoại trú là thuốc.
Đối với thuốc do cơ sở KBCB tự bào chế, pha chế: ghi mã thuốc gồm mã các hoạt chất/thành phần, cách nhau bằng dấu cộng "+". Các hoạt chất/thành phần của thuốc nằm ngoài danh mục thuốc thuộc phạm vi thanh toán của quỹ BHYT thì ghi mã hoạt chất/thành phần theo cấu trúc YYYY.SĐK, trong đó YYYY là năm cấp số đăng ký lưu hành nguyên liệu làm thuốc và SĐK là số đăng ký lưu hành nguyên liệu làm thuốc.
- Thuốc thành phẩm không thuộc phạm vi chi trả của quỹ BHYT thì để trống trường này.
*Nguồn: 3556/3176*

### TEN_THUOC (Chuỗi, tối đa 1024)
Bổ sung trường mới: Ghi tên thuốc tương ứng trong trường hợp phát sinh chi phí đầu tiên tại khoa điều trị nội trú hoặc khoa điều trị nội trú ban ngày hoặc khoa điều trị ngoại trú là thuốc.
*Nguồn: 3176*

### MA_VAT_TU (Chuỗi, tối đa 255)
Bổ sung hướng dẫn:
Ghi mã vật tư y tế là mã nhóm VTYT quy định tại Thông tư số 04/2017/TT-BYT.
*Nguồn: 3556/3176*

### TEN_VAT_TU (Chuỗi, tối đa 1024)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi tên thương mại của VTYT theo quyết định trúng thầu.
*Nguồn: 3556*

### NGAY_YL (Chuỗi, tối đa 12)
Ghi thời điểm ra y lệnh (gồm 12 ký tự, theo cấu trúc: yyyymmddHHmm, bao gồm: 04 ký tự năm + 02 ký tự tháng + 02 ký tự ngày + 02 ký tự giờ (24 giờ) + 02 ký tự phút).
Ví dụ: Thời điểm ra y lệnh lúc 15 giờ 20 phút ngày 31 tháng 03 năm 2017 được hiển thị là: 201703311520
*Nguồn: 130*

### DU_PHONG (Chuỗi, tối đa n)
Bổ sung trường mới: Trường dữ liệu dự phòng khi cần thiết.
*Nguồn: 3176*


## XML1 — Bảng 1. Chỉ tiêu tổng hợp khám bệnh, chữa bệnh (Ban hành kèm theo Quyết định số /QĐ-BYT ngày / /2026 của Bộ trưởng Bộ Y tế)

### MA_LK (Chuỗi, tối đa 100)
Là mã đợt điều trị duy nhất (dùng để liên kết giữa Bảng chỉ tiêu tổng hợp khám bệnh, chữa bệnh (bảng XML 1) và các bảng còn lại ban hành kèm theo Quyết định này trong một lần khám bệnh, chữa bệnh (PRIMARY KEY)).
*Nguồn: 130*

### STT (Số, tối đa 10)
Là số thứ tự tăng từ 1 đến hết trong một lần gửi dữ liệu.
*Nguồn: 130*

### MA_BN (Chuỗi, tối đa 100)
Là mã người bệnh theo quy định của cơ sở KBCB
*Nguồn: 130*

### HO_TEN (Chuỗi, tối đa 255)
Là họ và tên của người bệnh.
- Lưu ý: Trường hợp trẻ sau khi sinh ra được hưởng quyền lợi BHYT theo quy định của Luật BHYT nhưng chưa được cơ quan BHXH cấp thẻ BHYT do chưa làm thủ tục cấp giấy khai sinh thì cơ sở KBCB thực hiện ghi họ và tên của trẻ theo quy định tại điểm b khoản 1 Điều 10 Thông tư số 30/2020/TT-BYT ngày 31 tháng 12 năm 2020 của Bộ trưởng Bộ Y tế quy định chi tiết và hướng dẫn biện pháp thi hành một số điều của Nghị định số 146/2018/NĐ-CP ngày 17/10/2018 của Chính phủ quy định chi tiết và hướng dẫn biện pháp thi hành một số điều của Luật BHYT, cụ thể:
+ Nếu trẻ sơ sinh có mẹ hoặc cha (bố): ghi theo họ và tên của mẹ hoặc của cha (bố);
+ Nếu trẻ sơ sinh không có mẹ hoặc cha (bố) nhưng có người giám hộ: ghi theo họ và tên của người giám hộ;
+ Nếu trẻ sơ sinh không có người nhận hoặc bỏ rơi tại cơ sở KBCB: ghi tên cơ sở KBCB nơi đang thực hiện việc điều trị cho trẻ.
*Nguồn: 130*

### SO_CCCD (Chuỗi, tối đa n)
Sửa đổi toàn bộ nội dung diễn giải:
- Ghi số căn cước công dân hoặc số định danh cá nhân trên thẻ căn cước hoặc giấy chứng nhận căn cước hoặc giấy khai sinh của người bệnh. 
- Trường hợp người bệnh là người nước ngoài thì ghi số hộ chiếu.
- Trường hợp bất khả kháng như trẻ sơ sinh hoặc người bệnh mất ý thức, tâm thần không thể lấy được thông tin số định danh cá nhân của người bệnh thì để trống.
- Thay đổi kích thước tối đa n ký tự.
*Nguồn: 3556/3176*

### NGAY_SINH (Chuỗi, tối đa 12)
Ghi ngày, tháng, năm sinh ghi trên thẻ BHYT của người bệnh, gồm 12 ký tự theo định dạng yyyymmddHHMM.
Lưu ý:
- Trường hợp không có thông tin giờ, phút sinh thì ký tự giờ và phút được mặc định là 0000; 
- Trường hợp không có thông tin ngày sinh, tháng sinh thì ký tự ngày sinh, tháng sinh được mặc định là 0000;
- Trường hợp trẻ mới sinh (từ đủ 28 ngày tuổi trở xuống) thì phải ghi đầy đủ thông tin ngày, tháng, năm, giờ, phút sinh của trẻ (nếu có);
- Trường hợp trẻ bị bỏ rơi mà không xác định được thông tin chính xác ngày, tháng, năm, giờ, phút sinh của trẻ thì ghi theo thời điểm mà cơ sở KBCB tiếp nhận trẻ.
*Nguồn: 130*

### GIOI_TINH (Số, tối đa 1)
Là mã giới tính của người bệnh (1: Nam; 2: Nữ; 3: Chưa xác định)
*Nguồn: 130*

### NHOM_MAU (Chuỗi, tối đa 5)
Ghi nhóm máu của người bệnh trong trường hợp có thông tin
*Nguồn: 3176*

### MA_QUOCTICH (Chuỗi, tối đa 3)
Đổi kiểu dữ liệu thành chuỗi
*Nguồn: 3176*

### MA_DANTOC (Chuỗi, tối đa 2)
Đổi kiểu dữ liệu thành chuỗi
*Nguồn: 3176*

### MA_NGHE_NGHIEP (Chuỗi, tối đa 2)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi mã nghề nghiệp của người bệnh. Ghi mã nghề nghiệp theo quy định tại Quyết định số 34/2020/QĐ-TTg ngày 26/11/2020 của Thủ tướng Chính phủ (lấy đến mã cấp 2).
- Lưu ý: 
+ Trường hợp người bệnh không có hoặc chưa có nghề nghiệp thì ghi mã 00; 
+ Trường hợp người bệnh ngoài độ tuổi lao động hoặc không có nghề nghiệp trong danh mục mã nghề nghiệp thì lấy theo danh mục được cập nhật trên Cổng tiếp nhận dữ liệu thuộc Hệ thống thông tin giám định BHYT của BHXH Việt Nam;
+ Trường hợp người bệnh có nhiều nghề thì ghi mã nghề nghiệp chính hoặc nghề nghiệp hiện tại;
*Nguồn: 3556/3176*

### DIA_CHI (Chuỗi, tối đa 1024)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi địa chỉ nơi cư trú hiện tại của người bệnh.
- Lưu ý: 
+ Trường hợp người bệnh là người Việt Nam: Ghi địa chỉ theo địa chỉ nơi cư trú hiện tại của người bệnh đã được cập nhật thông tin trong Cơ sở dữ liệu quốc gia về dân cư, Cơ sở dữ liệu dân cư về cư trú, gồm: số nhà (nếu có); thôn, xóm hoặc đường, phố (nếu có); xã, phường, thị trấn; tỉnh, thành phố trực thuộc Trung ương.
+ Trường hợp trẻ sau khi sinh ra được hưởng quyền lợi BHYT theo quy định của Luật BHYT nhưng chưa được cơ quan BHXH cấp thẻ BHYT do chưa làm thủ tục cấp giấy khai sinh thì cơ sở KBCB thực hiện ghi theo địa chỉ nơi người mẹ hoặc người giám hộ hợp pháp cư trú hoặc nơi cơ sở KBCB đặt trụ sở đối với trường hợp trẻ sơ sinh không có người nhận hoặc bị bỏ rơi.
+ Trường hợp người bệnh là người nước ngoài thì ghi theo địa chỉ do người bệnh tự khai báo.
*Nguồn: 3556*

### MATINH_CU_TRU (Chuỗi, tối đa 3)
Sửa đổi toàn bộ nội dung diễn giải:
Mã đơn vị hành chính cấp tỉnh nơi người bệnh đang cư trú (thường trú hoặc tạm trú). Ghi theo quy định tại Phụ lục I Quyết định số 19/2025/QĐ-TTg ngày 30/6/2025 của Thủ tướng Chính phủ.
*Nguồn: 3556*

### MAHUYEN_CU_TRU (Chuỗi, tối đa 3)
Bổ sung nội dung diễn giải:
Để giá trị null
*Nguồn: 3556*

### MAXA_CU_TRU (Chuỗi, tối đa 5)
Sửa đổi toàn bộ nội dung diễn giải:
Mã đơn vị hành chính cấp xã nơi người bệnh đang cư trú (thường trú hoặc tạm trú). Ghi theo quy định tại Phụ lục II Quyết định số 19/2025/QĐ-TTg ngày 30/6/2025 của Thủ tướng Chính phủ.
*Nguồn: 3556*

### DIEN_THOAI (Chuỗi, tối đa 15)
Đổi kiểu dữ liệu thành chuỗi
*Nguồn: 3176*

### MA_THE_BHYT (Chuỗi, tối đa n)
Ghi mã thẻ BHYT của người bệnh do cơ quan BHXH cấp.
Lưu ý:
- Khi tiếp đón người bệnh, cơ sở KBCB có trách nhiệm tra cứu trên Cổng tiếp nhận dữ liệu Hệ thống thông tin giám định BHYT của BHXH Việt Nam để kiểm tra thông tin thẻ BHYT. Trường hợp cấp cứu mà người bệnh hoặc thân nhân người bệnh không xuất trình được thẻ BHYT ngay thì cơ sở KBCB tra cứu thông tin thẻ BHYT trước khi người bệnh ra viện.
- Đối với thẻ BHYT của các đối tượng có các mã QN, HC, LS, XK, CY, CA do BHXH Bộ Quốc phòng, BHXH Bộ Công an cấp: Tra cứu để kiểm tra thời hạn sử dụng của thẻ BHYT trong trường hợp các đối tượng này không còn phục vụ trong lực lượng Quân đội, Công an, Cơ yếu.
- Trường hợp trong thời gian điều trị, người bệnh được cấp thẻ BHYT mới có thay đổi thông tin liên quan đến mã thẻ thì ghi tiếp mã thẻ mới (mỗi mã thẻ gồm có 15 ký tự), giữa các mã thẻ cách nhau bằng dấu chấm phẩy “;”;
- Trường hợp người bệnh chưa có thẻ BHYT, cơ sở KBCB sử dụng chức năng “Thông tuyến khám chữa bệnh\Tra cứu thẻ tạm của trẻ em hoặc của người hiến tạng” trên Cổng tiếp nhận dữ liệu Hệ thống thông tin giám định BHYT của BHXH Việt Nam để tra cứu mã thẻ BHYT tạm thời.
- Trường hợp người bệnh không KBCB BHYT thì để trống trường thông tin này.
*Nguồn: 130*

### MA_DKBD (Chuỗi, tối đa n)
Ghi mã cơ sở KBCB nơi người bệnh đăng ký ban đầu ghi trên thẻ BHYT, gồm có 05 ký tự. 
Lưu ý:
- Trường hợp trong thời gian điều trị, người bệnh được cấp thẻ BHYT mới có thay đổi thông tin liên quan đến mã cơ sở KBCB BHYT ban đầu thì ghi tiếp mã cơ sở KBCB BHYT ban đầu trên thẻ mới sau mã cơ sở KBCB BHYT ban đầu ghi trên thẻ BHYT trước đó, cách nhau bằng dấu chấm phẩy “;”;
- Trường hợp người bệnh chưa có thẻ BHYT nhưng được cơ quan BHXH cấp mã thẻ tạm thời: Ghi theo 02 ký tự cuối của mã đơn vị hành chính của tỉnh, thành phố trực thuộc Trung ương nơi người bệnh cư trú (Quy định tại Phụ lục 1 Thông tư số 07/2016/TT-BCA ngày 01 tháng 2 năm 2016 của Bộ trưởng Bộ Công an) + 000. Ví dụ: Hà Nội thì ghi là 01000.
- Riêng đối với trẻ em hoặc người đã hiến bộ phận cơ thể người thì thực hiện theo quy định tại Điều 10 Thông tư số 30/2020/TT-BYT;
- Trường hợp người bệnh không KBCB BHYT thì để trống trường thông tin này.
*Nguồn: 130*

### GT_THE_TU (Chuỗi, tối đa n)
Ghi thời điểm thẻ BHYT bắt đầu có giá trị sử dụng, gồm 08 ký tự theo định dạng yyyymmdd.
Lưu ý:
- Trường hợp trong thời gian điều trị, người bệnh được cấp thẻ BHYT mới có thay đổi thông tin liên quan đến thời điểm thẻ bắt đầu có giá trị sử dụng thì ghi tiếp thời điểm sử dụng của thẻ mới (gồm 08 ký tự theo định dạng yyyymmdd), cách nhau bằng dấu chấm phẩy “;”;
- Trường hợp người bệnh KBCB BHYT nhưng chưa có thẻ BHYT: Thay thời điểm thẻ BHYT có giá trị bằng thời gian người bệnh vào cơ sở KBCB (gồm 08 ký tự theo định dạng yyyymmdd);
- Trường hợp thẻ BHYT các đối tượng có mã QN, HC, LS, XK, CY, CA do BHXH Bộ Quốc phòng, BHXH Bộ Công an cấp mà không tra cứu được thì ghi thời điểm thẻ có giá trị sử dụng ghi trên thẻ giấy;
- Trường hợp người bệnh không KBCB BHYT thì để trống trường thông tin này.
*Nguồn: 130*

### GT_THE_DEN (Chuỗi, tối đa n)
Ghi thời điểm thẻ BHYT hết giá trị sử dụng, gồm 08 ký tự theo định dạng yyyymmdd.
Lưu ý:
- Trường hợp trong thời gian điều trị, người bệnh được cấp thẻ BHYT mới có thay đổi thông tin liên quan đến thời điểm hết giá trị sử dụng của thẻ BHYT thì ghi tiếp thời điểm thẻ BHYT hết giá trị sử dụng ghi trên thẻ mới (gồm 08 ký tự theo định dạng yyyymmdd), cách nhau bằng dấu chấm phẩy “;”;
- Trường hợp người bệnh KBCB BHYT nhưng chưa có thẻ BHYT: Thay thời điểm thẻ hết giá trị bằng thời gian người bệnh ra viện (gồm 08 ký tự, theo định dạng yyyymmdd).
- Trường hợp thẻ BHYT của các đối tượng có mã QN, HC, LS, XK, CY, CA do BHXH Bộ Quốc phòng, BHXH Bộ Công an cấp mà không tra cứu được trên Cổng tiếp nhận dữ liệu Hệ thống thông tin giám định BHYT của BHXH Việt Nam thì để trống trường thông tin này;
- Trường hợp người bệnh không KBCB BHYT thì để trống trường thông tin này.
*Nguồn: 130*

### NGAY_MIEN_CCT (Chuỗi, tối đa 12)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi thời điểm người bệnh tham gia BHYT được hưởng chế độ miễn cùng chi trả dựa trên cơ sở thông tin tra cứu trên Cổng tiếp nhận dữ liệu của BHXH Việt Nam.
Bãi bỏ phần lưu ý.
*Nguồn: 3556*

### LY_DO_VV (Chuỗi, tối đa n)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi lý do người bệnh đến KBCB.
Bãi bỏ phần lưu ý.
*Nguồn: 3556/3176*

### LY_DO_VNT (Chuỗi, tối đa n)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi lý do vào nội trú, áp dụng đối với trường hợp điều trị nội trú hoặc điều trị ban ngày (bao gồm cả triệu chứng lâm sàng hoặc các lý do khác khiến cho người bệnh đến cơ sở KBCB).
*Nguồn: 3556/3176*

### MA_LY_DO_VNT (Chuỗi, tối đa 5)
Ghi mã lý do người bệnh vào điều trị nội trú theo quy định của Bộ Y tế. 
Lưu ý: Trường thông tin này áp dụng bắt buộc thực hiện khi Bộ Y tế ban hành danh mục mã lý do vào điều trị nội trú và có văn bản hướng dẫn.
*Nguồn: 130*

### CHAN_DOAN_VAO (Chuỗi, tối đa n)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi chẩn đoán sơ bộ của cơ sở KBCB ở thời điểm tiếp nhận người bệnh
*Nguồn: 3556*

### CHAN_DOAN_RV (Chuỗi, tối đa n)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi đầy đủ các chẩn đoán xác định bệnh chính, bệnh kèm theo trong quá trình điều trị, không bao gồm các chẩn đoán nghi ngờ, theo dõi, chẩn đoán phân biệt nhưng đã loại trừ trong quá trình điều trị.
Lưu ý: 
Đối với việc ghi chẩn đoán ra viện để phục vụ việc tạo lập giấy chứng nhận nghỉ việc hưởng bảo hiểm xã hội thì thực hiện theo hướng dẫn tại Thông tư số 18/2022/TT-BYT của Bộ Y tế, trong đó:
- Nội dung chẩn đoán phải mô tả cụ thể về tình trạng sức khỏe hoặc ghi tên bệnh hoặc mã bệnh.
- Trường hợp mắc bệnh cần chữa trị dài ngày thì ghi mã bệnh; trường hợp chưa có mã bệnh thì ghi đầy đủ tên bệnh. Việc ghi mã bệnh và tên bệnh thực hiện theo quy định tại Thông tư số 46/2016/TT-BYT ngày 30 tháng 12 năm 2016 của Bộ trưởng Bộ Y tế ban hành danh mục bệnh dài ngày;
- Trường hợp điều trị dưỡng thai: Ghi rõ cụm từ “dưỡng thai”.
*Nguồn: 3556/3176*

### MA_BENH_CHINH (Chuỗi, tối đa 7)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi mã bệnh chính theo mã ICD-10 tại Phụ lục ban hành kèm theo Thông tư số 06/2026/TT-BYT.
Lưu ý: Cơ sở KBCB xác định và chỉ ghi 01 mã bệnh chính theo quy định của Bộ Y tế.
*Nguồn: 3556*

### MA_BENH_KT (Chuỗi, tối đa 100)
Sửa đổi toàn bộ nội dung diễn giải:
- Ghi mã các bệnh kèm theo hoặc mã của triệu chứng, hội chứng đã được xác định, phân cách bằng dấu chấm phẩy “;”. Không ghi mã các chẩn đoán nghi ngờ, theo dõi, chẩn đoán phân biệt trong quá trình điều trị nhưng đã loại trừ khi ra viện. 
- Mã bệnh ghi theo mã ICD-10 tại Phụ lục ban hành kèm theo Thông tư số 06/2026/TT-BYT.
- Cơ sở KBCB ghi tối đa 12 mã bệnh kèm theo.
*Nguồn: 3556*

### MA_BENH_KHAC (Chuỗi, tối đa n)
Bổ sung mới nội dung diễn giải:
Ghi mã ICD-10 của các chẩn đoán nghi ngờ, theo dõi, chẩn đoán phân biệt trong quá trình điều trị nhưng đã loại trừ khi ra viện, được ghi nhận trong hồ sơ bệnh án. Trường hợp có nhiều mã, các mã được phân cách bằng dấu chấm phẩy “;”. Mã bệnh ghi theo mã ICD-10 tại Phụ lục ban hành kèm theo Thông tư số 06/2026/TT-BYT ngày 02/04/2026 của Bộ trưởng Bộ Y tế. Trường hợp không phát sinh thì để trống.
*Nguồn: 3556*

### MA_BENH_YHCT (Chuỗi, tối đa 150)
Sửa đổi toàn bộ nội dung diễn giải:
- Ghi lần lượt mã của bệnh chính và mã của các bệnh kèm theo trong trường hợp sử dụng mã bệnh YHCT, phân cách bằng dấu chấm phẩy “;”.
- Mã bệnh YHCT ghi theo quy định của Bộ Y tế tại Quyết định số 7603/QĐ-BYT ngày 25 tháng 12 năm 2018 và các văn bản cập nhật, bổ sung. 
- Cơ sở KBCB chỉ ghi tối đa 13 mã bệnh.
- Điều chỉnh kích thước tối đa 150 ký tự.
*Nguồn: 3556/3176*

### MA_PTTT_QT (Chuỗi, tối đa 125)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi mã phẫu thuật, thủ thuật quốc tế ICD-9 CM (theo mã phẫu thuật, thủ thuật ICD-9 CM do Bộ trưởng Bộ Y tế ban hành kèm theo Quyết định số 387/QĐ-BYT ngày 05/02/2026 và các văn bản sửa đổi, bổ sung);
- Lưu ý:
+ Trường hợp có nhiều phẫu thuật, thủ thuật thì mỗi mã phẫu thuật, thủ thuật được phân cách bằng dấu chấm phẩy “;”;
+ Chỉ ghi trong trường hợp người bệnh có thực hiện phẫu thuật, thủ thuật.
*Nguồn: 3556*

### MA_DOITUONG_KCB (Chuỗi, tối đa 50)
Sửa đổi toàn bộ nội dung diễn giải:
- Ghi mã đối tượng đến KBCB theo Bộ mã DMDC do Bộ trưởng Bộ Y tế ban hành;
- Tăng kích thước tối đa lên 50 ký tự, trường hợp có nhiều mã đối tượng đến KBCB thì ghi đầy đủ các mã đối tượng đến KBCB, phân cách bằng dấu chấm phẩy “;”.
*Nguồn: 3556*

### MA_NOI_DI (Chuỗi, tối đa 5)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi mã cơ sở KBCB nơi chuyển người bệnh do cơ quan có thẩm quyền cấp. Ghi thông tin trường này trong trường hợp chuyển tuyến khám chữa bệnh/chuyển cơ cở KBCB hoặc người bệnh đến khám lại theo giấy hẹn tại khoản 6 Điều 6 Thông tư 30/2020/TT-BYT hoặc lĩnh thuốc tại TYT xã theo quy định tại điểm h khoản 1 Điều 14 Nghị định số 146/2018/NĐ-CP.
- Ví dụ 1: Người bệnh chuyển tuyến từ BV A đến BV B, tại BV A ghi:
+ MA_CSKCB: 05 ký tự mã CSKCB của BV A
+ MA_NOI_DI: để trống
+ MA_NOI_DEN: 05 ký tự mã CSKCB BV B
- Ví dụ 2: BN chuyển tuyến từ BV A đến BV B, tại BV B ghi:
+ MA_NOI_DI: 05 ký tự mã CSKCB BV A
+ MA_CSKCB: 05 ký tự mã CSKCB của BV B
+ MA_NOI_DEN: để trống
- Lưu ý:
+ Trường hợp người bệnh không chuyển tuyến/chuyển cơ sở KBCB thì để trống trường thông tin này
+ Trường hợp đặc biệt do thiên tai, dịch bệnh cơ sở KBCB phải chuyển thuốc, VTYT đến cơ sở KBCB khác thì cơ sở KBCB nơi nhận thuốc, VTYT để điều trị cho người bệnh thực hiện chuyển dữ liệu chi phí thuốc, VTYT này lên Cổng tiếp nhận dữ liệu Hệ thống thông tin giám định BHYT và tại trường MA_NOI_DI ghi mã cơ sở KBCB nơi chuyển thuốc, VTYT.
*Nguồn: 3556/3176*

### MA_NOI_DEN (Chuỗi, tối đa 5)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi mã cơ sở KBCB nơi chuyển người bệnh đến do cơ quan có thẩm quyền cấp.
Lưu ý: 
- Người bệnh chuyển tuyến/chuyển cơ sở KCB từ BV A đến BV B và tiếp tục chuyển đến BV C, tại BV B ghi:
+ MA_CSKCB: 05 ký tự mã CSKCB của BV B
+ MA_NOI_DI: 05 ký tự mã CSKCB của BV A
+ MA_NOI_DEN: 05 ký tự mã CSKCB BV C
- Trường hợp người bệnh không chuyển tuyến/chuyển cơ sở KCB thì để trống trường thông tin này.
*Nguồn: 3556/3176*

### MA_TAI_NAN (Số, tối đa 1)
Ghi mã tai nạn thương tích.
Cơ sở KBCB tham chiếu danh mục mã tai nạn thương tích tại Phụ lục số 4 ban hành kèm theo Quyết định số 5937/QĐ-BYT ngày 30 tháng 12 năm 2021 của Bộ trưởng Bộ Y tế.
*Nguồn: 130*

### NGAY_VAO (Chuỗi, tối đa 12)
Ghi thời điểm người bệnh đến KBCB, gồm 12 ký tự, theo định dạng yyyymmddHHMM.
Ví dụ: người bệnh đến KBCB lúc 15 giờ 20 phút ngày 31/03/2017 được hiển thị là: 201703311520.
*Nguồn: 130*

### NGAY_VAO_NOI_TRU (Chuỗi, tối đa 12)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi thời điểm người bệnh vào điều trị nội trú hoặc điều trị ban ngày, gồm 12 ký tự, theo định dạng yyyymmddHHMM.
*Nguồn: 3556/3176*

### NGAY_RA (Chuỗi, tối đa 12)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi thời điểm người bệnh kết thúc lần khám bệnh hoặc đợt điều trị tại cơ sở KBCB, gồm 12 ký tự theo định dạng yyyymmddHHMM.
Lưu ý: 
- Trường hợp điều trị ngoại trú thì ghi thời điểm kết thúc việc khám, chỉ định điều trị.
Bãi bỏ phần lưu ý tại Quyết định số 130/QĐ-BYT.
*Nguồn: 3556/3176*

### GIAY_CHUYEN_TUYEN (Chuỗi, tối đa 50)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi số Phiếu chuyển cơ sở KBCB nơi chuyển người bệnh đi (trong trường hợp người bệnh có Phiếu chuyển cơ sở KBCB) hoặc số Phiếu hẹn khám lại (nếu có).
Ví dụ: Bệnh viện A chuyển người bệnh sang Bệnh viện B thì dữ liệu XML của Bệnh viện B ghi số Phiếu chuyển cơ sở KBCB của Bệnh viện A.
*Nguồn: 3556*

### SO_NGAY_DTRI (Số, tối đa 3)
Sửa đổi toàn bộ nội dung diễn giải:
Số ngày điều trị = NGAY_RA - NGAY_VAO + 1
Trường hợp người bệnh đến khám bệnh được hẹn vào điều trị nội trú thì số ngày điều trị không bao gồm thời gian hẹn người bệnh.
Lưu ý:
- MA_LOAI_KCB = 02 hoặc 08: Ghi số ngày có thực hiện dịch vụ kỹ thuật trong đợt điều trị ngoại trú;
- MA_LOAI_KCB = 05 hoặc 07: Ghi số ngày sử dụng thuốc dài nhất trong đợt điều trị ngoại trú bệnh mạn tính hoặc trong lần lĩnh thuốc theo hẹn;
- MA_LOAI_KCB = 09: Ghi số 0
*Nguồn: 3556/3176*

### PP_DIEU_TRI (Chuỗi, tối đa n)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi phương pháp điều trị cho người bệnh như nội khoa, ngoại khoa, xạ trị, hoá trị hoặc xạ trị + nội khoa.
*Nguồn: 3556/3176*

### KET_QUA_DTRI (Số, tối đa 1)
Sửa đổi, bổ sung một số nội dung:
- Mã "5": Tử vong tại cơ sở KBCB
*Nguồn: 3556/3176*

### MA_LOAI_RV (Số, tối đa 1)
Sửa đổi, bổ sung một số nội dung:
- Mã "2": Chuyển tuyến/Chuyển cơ sở KBCB theo yêu cầu chuyên môn;
- Mã "5": Chuyển tuyến/Chuyển cơ sở KBCB theo yêu cầu người bệnh.
*Nguồn: 3556/3176*

### GHI_CHU (Chuỗi, tối đa n)
Ghi lời dặn của bác sĩ hoặc nhân viên y tế đối với người bệnh sau khi kết thúc lần KBCB.
*Nguồn: 130*

### NGAY_TTOAN (Chuỗi, tối đa 12)
Ghi thời điểm người bệnh thanh toán chi phí KBCB, gồm 12 ký tự theo định dạng yyyymmddHHMM.
Ví dụ: thời điểm người bệnh thanh toán chi phí KBCB lúc 09 giờ 20 phút, ngày 05/04/2017, khi đó thông tin được hiển thị là: 201704050920;
Lưu ý: Trường hợp người bệnh ra viện nhưng chưa thực hiện thanh toán thì để trống trường thông tin này khi chuyển dữ liệu lên Cổng tiếp nhận dữ liệu Hệ thống thông tin giám định BHYT của BHXH Việt Nam (Cổng tiếp nhận). Khi người bệnh hoàn tất thủ tục thanh toán hoặc cơ sở KBCB hoàn tất thủ tục thanh toán (do người bệnh không thực hiện hoặc không thể thực hiện nghĩa vụ thanh toán) thì cơ sở KBCB có trách nhiệm bổ sung thông tin ngày thanh toán và gửi lại dữ liệu lên Cổng tiếp nhận hoặc bổ sung thông tin ngày thanh toán trực tiếp trên Cổng tiếp nhận.
*Nguồn: 130*

### T_THUOC (Số, tối đa 15)
Bổ sung nội dung diễn giải:
Để giá trị null
*Nguồn: 3556*

### T_VTYT (Số, tối đa 15)
Bổ sung nội dung diễn giải:
Để giá trị null
*Nguồn: 3556*

### T_TONGCHI_BV (Số, tối đa 15)
Ghi tổng chi phí trong lần khám bệnh hoặc trong đợt điều trị, là tổng số tiền THANH_TIEN_BV tại bảng XML2 và XML3 ban hành kèm theo Quyết định này.
*Nguồn: 130*

### T_TONGCHI_BH (Số, tối đa 15)
Ghi tổng chi phí trong phạm vi quỹ BHYT thanh toán của lần khám bệnh hoặc đợt điều trị, là tổng số tiền THANH_TIEN_BH tại bảng XML2 và XML3 ban hành kèm theo Quyết định này.
*Nguồn: 130*

### T_BNTT (Số, tối đa 15)
Ghi tổng số tiền người bệnh tự trả ngoài phạm vi chi trả của Quỹ BHYT, là tổng số tiền T_BNTT tại bảng XML2 và XML3 ban hành kèm theo Quyết định này.
*Nguồn: 130*

### T_BNCCT_LK (Số, tối đa 15)
Bổ sung mới nội dung diễn giải:
Ghi tổng số tiền người bệnh cùng chi trả luỹ kế trong năm tài chính được BHXH Việt Nam cung cấp trên Cổng tiếp nhận dữ liệu thuộc Hệ thống thông tin giám định BHYT hoặc qua hàm API mà cơ sở KBCB tra cứu được trước khi kết thúc lần KBCB hoặc kết thúc đợt điều trị đối với người bệnh.
*Nguồn: 3556*

### T_BNCCT (Số, tối đa 15)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi tổng số tiền người bệnh cùng chi trả trong phạm vi quyền lợi được hưởng BHYT, là tổng số tiền T_BNCCT tại Bảng XML2 và XML3 ban hành kèm theo Quyết định này. Cơ sở KBCB tính tổng số tiền người bệnh cùng chi trả luỹ kế (T_BNCCT + T_BNCCT_LK). Trường hợp tổng số tiền người bệnh cùng chi trả luỹ kế nhỏ hơn hoặc bằng 6 tháng lương cơ sở (TLCS) thì T_BNCCT = T_BNCCT tại XML2 + T_BNCCT tại XML3. Trường hợp tổng số tiền người bệnh cùng chi trả luỹ kế lớn hơn 6 TLCS và người bệnh đã tham gia BHYT liên tục từ đủ 5 năm trở lên thì T_BNCCT = 6 TLCS - T_BNCCT_LK, phần tiền T_BNCCT còn lại = (T_BNCCT tại XML2 + T_BNCCT tại XML3) - (6 TLCS - T_BNCCT_LK) được tính thêm vào T_BHTT tại trường số 53 của Bảng này.
*Nguồn: 3556*

### T_BHTT (Số, tối đa 15)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi tổng số tiền đề nghị cơ quan bảo hiểm xã hội thanh toán, là tổng số tiền T_BHTT tại Bảng XML2 và XML3 ban hành kèm theo Quyết định này. Trường hợp số tiền người bệnh cùng chi trả lớn hơn 6 TLCS và người bệnh đã tham gia BHYT liên tục từ đủ 5 năm trở lên thì phần tiền T_BNCCT còn lại tại trường số 52 của Bảng này được tính thêm vào T_BHTT của trường này.
*Nguồn: 3556*

### T_NGUONKHAC (Số, tối đa 15)
Ghi tổng số tiền các nguồn khác chi trả ngoài phạm vi chi trả của quỹ BHYT, là tổng số tiền T_NGUONKHAC tại bảng XML2 và XML3 ban hành kèm theo Quyết định này.
*Nguồn: 130*

### T_BHTT_GDV (Số, tối đa 15)
Ghi số tiền quỹ BHYT thanh toán đối với các khoản chi ngoài định suất hoặc ngoài DRG theo quy định của Bộ Y tế (Là số tiền T_BHTT tại bảng XML2 và XML3 đối với các chi phí có MA_PTTT là "1" (Phí dịch vụ)).
*Nguồn: 130*

### NAM_QT (Số, tối đa 4)
Ghi năm mà cơ sở KBCB đề nghị cơ quan BHXH thanh toán.
*Nguồn: 130*

### THANG_QT (Số, tối đa 2)
Ghi tháng mà cơ sở KBCB đề nghị cơ quan BHXH thanh toán
*Nguồn: 130*

### MA_LOAI_KCB (Chuỗi, tối đa 10)
Sửa đổi toàn bộ nội dung diễn giải:
- Ghi mã loại hình KBCB theo Phụ lục 01 ban hành kèm theo Quyết định số 1804/QĐ-BYT ngày 19/6/2026 của Bộ trưởng Bộ Y tế và các văn bản sửa đổi, bổ sung;
- Tăng kích thước tối đa lên 10 ký tự;
- Trường hợp người bệnh trong một lần KBCB có nhiều loại hình KBCB (Ví dụ: Khám bệnh ngoại trú sau đó được chỉ định nhập viện điều trị nội trú theo yêu cầu chuyên môn...) thì cơ sở KBCB ghi đầy đủ các mã loại hình KBCB, phân cách bằng dấu chấm phẩy (;).
*Nguồn: 3556*

### MA_KHOA (Chuỗi, tối đa 50)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi mã khoa nơi người bệnh điều trị theo danh mục khoa phòng tại cơ sở KBCB được thống nhất với cơ quan BHXH.
Lưu ý:
+ Mã khoa ghi theo Phụ lục 02 ban hành kèm theo Quyết định số 1804/QĐ-BYT ngày 19/6/2026 của Bộ trưởng Bộ Y tế và các văn bản sửa đổi, bổ sung. 
+ Trường hợp người bệnh điều trị ở nhiều khoa thì ghi lần lượt mã khoa nơi người bệnh đã điều trị, các mã khoa được phân cách bằng dấu chấm phẩy “;”.
*Nguồn: 3556*

### MA_CSKCB (Chuỗi, tối đa 5)
Ghi mã cơ sở KBCB nơi người bệnh đến khám bệnh, điều trị do cơ quan có thẩm quyền cấp.
*Nguồn: 130*

### MA_KHUVUC (Chuỗi, tối đa 2)
Ghi mã nơi sinh sống của người bệnh ghi trên thẻ BHYT (K1 hoặc K2 hoặc K3)
*Nguồn: 130*

### CAN_NANG (Chuỗi, tối đa 6)
Ghi số kilogram (kg) cân nặng của người bệnh, biểu thị đầy đủ cả số thập phân, dấu thập phân là dấu chấm “.”, ghi đến 2 chữ số sau dấu thập phân.
*Nguồn: 130*

### CAN_NANG_CON (Chuỗi, tối đa 100)
Ghi số gram (ký hiệu là: g) cân nặng của con mới sinh. Chỉ ghi trong trường hợp sinh con.
Trường hợp sinh từ 02 con trở lên thì ghi lần lượt cân nặng của từng con, cách nhau bởi dấu chấm phẩy “;”.
*Nguồn: 130*

### NAM_NAM_LIEN_TUC (Chuỗi, tối đa 8)
Ghi thời điểm người bệnh tham gia BHYT đủ 05 năm liên tục, gồm 08 ký tự theo định dạng yyyymmdd.
*Nguồn: 130*

### NGAY_TAI_KHAM (Chuỗi, tối đa 50)
Ghi ngày cơ sở KBCB hẹn người bệnh tái khám tiếp theo (nếu có), gồm 08 ký tự theo định dạng yyyymmdd. 
Trường hợp người bệnh được cơ sở KBCB hẹn nhiều ngày tái khám khác nhau (người bệnh được chỉ định khám nhiều hơn 01 chuyên khoa trong một đợt KBCB) thì giữa các ngày tái khám cách nhau bằng dấu chấm phẩy “;”.
*Nguồn: 130*

### MA_HSBA (Chuỗi, tối đa 100)
Ghi mã số hồ sơ bệnh án hoặc số phiếu khám ngoại trú của người bệnh do cơ sở KBCB quy định.
*Nguồn: 130*

### MA_TTDV (Chuỗi, tối đa 255)
Bổ sung nội dung diễn giải:
Trường hợp Thủ trưởng đơn vị hoặc người được ủy quyền không có GPHN thì ghi số căn cước công dân hoặc số định danh cá nhân.
*Nguồn: 3556*

### DU_PHONG (Chuỗi, tối đa n)
Sửa đổi, bổ sung một số nội dung:
Ghi thông tin chiều cao của người bệnh (đơn vị cm), bắt buộc trong trường hợp sử dụng chỉ số này để chẩn đoán, điều trị.
*Nguồn: 3556/3176*


## XML2 — Bảng 2. Chỉ tiêu chi tiết thuốc (Ban hành kèm theo Quyết định số /QĐ-BYT ngày / /2026 của Bộ trưởng Bộ Y tế)

### MA_LK (Chuỗi, tối đa 100)
Là mã đợt điều trị duy nhất (dùng để liên kết giữa Bảng chỉ tiêu tổng hợp khám bệnh, chữa bệnh (bảng XML 1) và các bảng còn lại ban hành kèm theo Quyết định này trong một lần khám bệnh, chữa bệnh (PRIMARY KEY)).
*Nguồn: 130*

### STT (Số, tối đa 10)
Số thứ tự tăng từ 1 đến hết trong một lần gửi dữ liệu.
*Nguồn: 130*

### MA_THUOC (Chuỗi, tối đa 255)
Sửa đổi, bổ sung hướng dẫn:
- Bãi bỏ nội dung hướng dẫn bổ sung tại Quyết định 4750/QĐ-BYT;
- Đối với thuốc do cơ sở KBCB tự bào chế, pha chế: ghi mã thuốc gồm mã các hoạt chất/thành phần, cách nhau bằng dấu cộng "+". Các hoạt chất/thành phần của thuốc nằm ngoài danh mục thuốc thuộc phạm vi thanh toán của quỹ BHYT thì ghi mã hoạt chất/thành phần theo cấu trúc YYYY.SĐK, trong đó YYYY là năm cấp số đăng ký lưu hành nguyên liệu làm thuốc và SĐK là số đăng ký lưu hành nguyên liệu làm thuốc.
- Trường hợp chế phẩm máu có sử dụng bộ dụng cụ gạn tách (kít tách tiểu cầu, bạch cầu...) thì ghi mã bộ dụng cụ gạn tách theo quy định tại Bộ mã danh mục dùng chung do Bộ Y tế ban hành vào trường MA_VAT_TU tại Bảng 3. Trường hợp mua máu từ đơn vị khác, sau mã vật tư (MA_VAT_TU) tại Bảng 3 ghi bổ sung chữ K và 5 ký tự mã cơ sở KBCB của đơn vị cung cấp máu, giữa mà tương đương và mã bổ sung cách nhau bằng dấu chấm. Ví dụ Bệnh viện A đề nghị thanh toán bộ kít tách tiểu cầu khi sử dụng khối tiểu cầu gạn tách do viện X cung cấp (mã 01920), ghi mã của bộ kít tách tiều cầu là N07.07.010.2.K01920"
- Trường hợp máu, chế phẩm máu phải thực hiện các xét nghiệm bắt buộc có điều kiện quy định tại tiết d khoản 10 Điều 3 Thông tư số 17/2020/TT-BYT ngày 12/11/2020 của Bộ Y tế thì ghi thêm mã dịch vụ kỹ thuật của xét nghiệm đó theo quy định tại Bộ mã DMDC do Bộ trưởng Bộ Y tế ban hành tại trường MA_DICH_VU của Bảng này, đồng thời thống kê dịch vụ xét nghiệm này trong Bảng 3;
- Thuốc thành phẩm không thuộc phạm vi chi trả của quỹ BHYT thì để trống trường này.
*Nguồn: 3556/3176*

### MA_PP_CHEBIEN (Chuỗi, tối đa 255)
Ghi mã phương pháp chế biến vị thuốc cổ truyền theo Bộ mã DMDC do Bộ trưởng Bộ Y tế ban hành (Phương pháp chế biến vị thuốc cổ truyền theo quy định tại Thông tư số 30/2017/TT-BYT của Bộ trưởng Bộ Y tế).
Ghi chú: Trường hợp vị thuốc cổ truyền có nhiều phương pháp chế biến thì ghi đầy đủ các mã phương pháp chế biến, giữa các mã cách nhau bằng dấu chấm phẩy ";".
*Nguồn: 130*

### MA_CSKCB_THUOC (Chuỗi, tối đa 10)
Bổ sung hướng dẫn:
- Trường hợp nhận thuốc chuyển đến từ cơ sở KBCB khác để điều trị cho người bệnh theo quy định thì ghi C.XXXXX (trong đó XXXXX là mã cơ sở KBCB nơi chuyển thuốc đi);
- Trường hợp cơ sở KBCB sử dụng thuốc được chỉ định bằng hình thức KBCB từ xa, hỗ trợ KBCB từ xa thì ghi H.XXXXX (trong đó XXXXX là mã cơ sở KCB nơi hỗ trợ chuyên môn).
- Bãi bỏ hướng dẫn bổ sung tại Quyết định số 4750/QĐ-BYT
*Nguồn: 3556/3176*

### MA_NHOM (Số, tối đa 2)
Là mã nhóm theo chi phí, dùng để phân loại, sắp xếp các chi phí vào các nhóm. Ghi theo Phụ lục số 3 ban hành kèm theo Quyết định số 5937/QĐ-BYT ngày 30 tháng 12 năm 2021 của Bộ trưởng Bộ Y tế.
*Nguồn: 130*

### TEN_THUOC (Chuỗi, tối đa 1024)
Ghi tên thuốc theo đúng tên thuốc được Cục Quản lý Dược hoặc Cục Quản lý Y, dược cổ truyền cấp số đăng ký. Trường hợp thuốc do cơ sở KBCB tự bào chế, chế biến thì ghi tên thuốc theo đúng hồ sơ được người đứng đầu cơ sở KBCB phê duyệt.
*Nguồn: 130*

### DON_VI_TINH (Chuỗi, tối đa 50)
Ghi đơn vị tính nhỏ nhất, đơn vị tính của thuốc thực tế sử dụng cho người bệnh.
Lưu ý: Trường hợp đơn vị tính là chai, lọ, túi, ống nhưng chia nhỏ theo đơn vị quốc tế (viết tắt là UI) hoặc mililít (viết tắt là ml) thì khai báo đơn vị tính theo UI hoặc ml.
*Nguồn: 130*

### HAM_LUONG (Chuỗi, tối đa 1024)
Bổ sung lưu ý: 
- Đối với các loại khí y tế, máu và chế phẩm của máu, vị thuốc cổ truyền thì để trống.
*Nguồn: 3556/3176*

### DUONG_DUNG (Chuỗi, tối đa 4)
Ghi mã đường dùng tương ứng với đường dùng của thuốc theo thông tin được Cục Quản lý Dược hoặc Cục Quản lý Y, dược cổ truyền cấp giấy đăng ký lưu hành. 
Trường hợp thuốc do cơ sở KBCB tự bào chế, chế biến thì ghi mã đường dùng tương ứng với đường dùng của thuốc theo đúng hồ sơ được người đứng đầu cơ sở KBCB phê duyệt.
*Nguồn: 130*

### DANG_BAO_CHE (Chuỗi, tối đa 1024)
Ghi dạng bào chế của thuốc (đối với thuốc hoá dược) hoặc dạng bào chế, chế biến của thuốc (đối với thuốc cổ truyền, thuốc dược liệu) theo thông tin được Cục Quản lý Dược hoặc Cục Quản lý Y, dược cổ truyền cấp giấy đăng ký lưu hành. Trường hợp thuốc do cơ sở KBCB tự bào chế, chế biến thì ghi dạng bào chế, chế biến của thuốc theo đúng hồ sơ được người đứng đầu cơ sở KBCB phê duyệt.
*Nguồn: 130*

### LIEU_DUNG (Chuỗi, tối đa 1024)
Bổ sung lưu ý: 
- Đối với các loại thuốc dùng ngoài như nhỏ giọt, bôi,…không xác định được chính xác liều lượng thì chỉ ghi số lần sử dụng trong ngày và số ngày sử dụng: Số lần dùng trong ngày * số ngày sử dụng
- Trường hợp liều thuốc thay đổi theo từng ngày sử dụng thì ghi chi tiết theo từng ngày.
*Nguồn: 3556/3176*

### CACH_DUNG (Chuỗi, tối đa 1024)
Ghi lời dặn của thầy thuốc trên đơn thuốc hoặc y lệnh.
*Nguồn: 130*

### SO_DANG_KY (Chuỗi, tối đa 255)
Bổ sung hướng dẫn theo Quyết định số 1931/QĐ-BYT ngày 29/6/2026 của Bộ trưởng Bộ Y tế:
- Trường hợp thuốc được UBND tỉnh cấp phép đơn hàng nhập khẩu đối với thuốc hiếm (đã có NQ của QH giao cho UBND TP HCM triển khai thí điểm), trường SO_DANG_KY được mã hoá như sau: UBND.YYYY.X.S (trong đó UBND là uỷ ban nhân dân, YYYY là năm cấp giấy phép, X là số giấy phép nhập khẩu, S là số thứ tự của thuốc trong giấy phép nhập khẩu).
*Nguồn: 3556*

### TT_THAU (Chuỗi, tối đa 50)
Bổ sung lưu ý:
- Trường hợp thuốc tự bào chế, pha chế, chế biến thì ghi thông tin thầu như sau: Số quyết định; yyyyMMdd, trong đó số quyết định là số văn bản gửi cơ quan BHXH, yyyyMMdd là 04 ký tự năm + 02 ký tự tháng + 02 ký tự ngày của ngày ban hành văn bản.
- Trường hợp cơ sở KBCB mua sắm thuốc theo khoản 4 Điều 80 Nghị định số 214/2025/NĐ-CP mà không có quyết định trúng thầu thì TT_THAU ghi Số quyết định;yyyyMMdd, trong đó số quyết định là số văn bản gửi cơ quan BHXH, yyyyMMdd là 04 ký tự năm + 02 ký tự tháng + 02 ký tự ngày của ngày ban hành văn bản.
- Trường hợp mua sắm thuốc để cấp cứu người bệnh trong tình trạng cấp cứu theo quy định tại điểm đ khoản 1 Điều 78 và khoản 4 Điều 80 Nghị định số 214/2025/NĐCP thì ghi thông tin thầu như sau: Số quyết định; yyyyMMdd, trong đó số quyết định là số hóa đơn mua sắm, yyyyMMdd là 04 ký tự năm + 02 ký tự tháng + 02 ký tự ngày của ngày trên hóa đơn.
- Trường hợp do thiên tai, dịch bệnh phải chuyển thuốc đến cơ sở KBCB khác hoặc điều chuyển thuốc giữa các cơ sở KBCB trong trường hợp tại thời điểm người bệnh được kê đơn, chỉ định sử dụng thuốc không có sẵn hoặc không thể thay thế bằng thuốc khác để điều trị cho người bệnh hoặc thuốc thanh toán ngoài giá dịch vụ cận lâm sàng chuyển thực hiện tại cơ sở KBCB khác thì ghi thông tin thầu của thuốc theo thông tin tại cơ sở KBCB chuyển thuốc hoặc nơi thực hiện dịch vụ cận lâm sàng. Cơ sở KBCB thống nhất với cơ quan BHXH nơi ký hợp đồng KBCB BHYT đối với danh mục thuốc này trước khi thực hiện trích chuyển dữ liệu điện tử.
*Nguồn: 3556*

### PHAM_VI (Số, tối đa 1)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi mã để xác định phạm vi của thuốc, trong đó:
- Mã "1": Thuốc được quỹ BHYT thanh toán;
- Mã "2": Thuốc do người bệnh tự trả;
- Mã "3": Thuốc được sử dụng cho các đối tượng thuộc quân đội, công an, cơ yếu theo quy định tại khoản 2 Điều 10 Nghị định 70/2015/NĐ-CP của Chính phủ.
Bãi bỏ diễn giải và đính chính tại Quyết định số 130/QĐ-BYT, Quyết định số 4750/QĐ-BYT
*Nguồn: 3556/3176*

### TYLE_TT_BH (Số, tối đa 3)
Ghi tỷ lệ thanh toán BHYT đối với thuốc có quy định tỷ lệ phần trăm (ký hiệu: %); Biểu thị bằng số nguyên dương.
Ví dụ: Tỷ lệ thanh toán của thuốc là 50% thì ghi là 50.
- Trường hợp thuốc không quy định tỷ lệ thanh toán thì ghi "100", trường hợp thuốc không thuộc phạm vi thanh toán của quỹ BHYT thì ghi là "0".
*Nguồn: 130*

### SO_LUONG (Số, tối đa 10)
Ghi số lượng thuốc thực tế sử dụng cho người bệnh, làm tròn số đến 3 chữ số thập phân. Sử dụng dấu chấm “.” để phân cách giữa số Nguyên (hàng đơn vị) với số thập phân đầu tiên.
*Nguồn: 130*

### DON_GIA (Số, tối đa 15)
Sửa đổi, bổ sung hướng dẫn: 
Đối với cơ sở KBCB tư nhân, cơ sở KBCB là đơn vị sự nghiệp công lập tự đảm bảo chi thường xuyên và chi đầu tư, đơn vị sự nghiệp công lập tự đảm bảo chi thường xuyên không áp dụng quy định của Luật Đấu thầu thì DON_GIA ghi theo quy định tại khoản Điều 49 Nghị định 188/2025/NĐ-CP của Chính phủ.
*Nguồn: 3556*

### THANH_TIEN_BV (Số, tối đa 15)
Được tính theo công thức: THANH_TIEN_BV = SO_LUONG * DON_GIA, làm tròn số đến 2 chữ số thập phân. Sử dụng dấu chấm “.” để phân cách giữa số Nguyên (hàng đơn vị) với số thập phân đầu tiên.
*Nguồn: 130*

### THANH_TIEN_BH (Số, tối đa 15)
Được tính theo công thức: THANH_TIEN_BH = SO_LUONG * DON_GIA * TYLE_TT_BH/100, làm tròn số đến 2 chữ số thập phân. Sử dụng dấu chấm “.” để phân cách giữa số Nguyên (hàng đơn vị) với số thập phân đầu tiên.
*Nguồn: 130*

### T_NGUONKHAC_NSNN (Số, tối đa 15)
Ghi số tiền thuốc được ngân sách nhà nước (Trung ương và/hoặc địa phương) hỗ trợ, làm tròn số đến 2 chữ số thập phân. Sử dụng dấu chấm “.” để phân cách giữa số Nguyên (hàng đơn vị) với số thập phân đầu tiên.
*Nguồn: 130*

### T_NGUONKHAC_VTNN (Số, tối đa 15)
Ghi số tiền thuốc được các tổ chức, đơn vị có trụ sở ngoài lãnh thổ Việt Nam hoặc các cá nhân đang sinh sống, học tập, lao động ngoài lãnh thổ Việt Nam hỗ trợ; làm tròn số đến 2 chữ số thập phân. Sử dụng dấu chấm “.” để phân cách giữa số Nguyên (hàng đơn vị) với số thập phân đầu tiên.
*Nguồn: 130*

### T_NGUONKHAC_VTTN (Số, tối đa 15)
Ghi số tiền thuốc được các tổ chức, cơ quan, đơn vị có trụ sở trong lãnh thổ Việt Nam hoặc các cá nhân đang sinh sống, học tập, lao động trong lãnh thổ Việt Nam hỗ trợ; làm tròn số đến 2 chữ số thập phân. Sử dụng dấu chấm “.” để phân cách giữa số Nguyên (hàng đơn vị) với số thập phân đầu tiên.
*Nguồn: 130*

### T_NGUONKHAC_CL (Số, tối đa 15)
Ghi số tiền thuốc được các nguồn khác còn lại (Không thuộc một trong ba nguồn quy định tại các trường thông tin: T_NGUONKHAC_NSNN, T_NGUONKHAC_VTNN, T_NGUONKHAC_VTTN) hỗ trợ; làm tròn số đến 2 chữ số thập phân. Sử dụng dấu chấm “.” để phân cách giữa số Nguyên (hàng đơn vị) với số thập phân đầu tiên.
*Nguồn: 130*

### T_NGUONKHAC (Số, tối đa 15)
Sửa đổi toàn bộ nội dung diễn giải:
Là số tiền do nguồn khác chi trả.
- Khi T_NGUONKHAC > 0 thì giảm trừ lần lượt vào các khoản T_BNTT, T_BNCCT, T_BHTT cho đến khi hết số tiền T_NGUONKHAC
Bãi bỏ diễn giải tại Quyết định số 130/QĐ-BYT.
*Nguồn: 3556/3176*

### MUC_HUONG (Số, tối đa 4)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi mức hưởng tương ứng với từng loại chi phí, được tính theo công thức:
MUC_HUONG = MUC_HUONG_BH/100 * MUC_HUONG_THE/100, trong đó:
- MUC_HUONG_THE là mức hưởng BHYT quy định trên thẻ BHYT tuỳ theo nhóm đối tượng tham gia BHYT, ghi giá trị theo số nguyên: 80; 95; 100.
- MUC_HUONG_BH là mức hưởng khi đi KCB đúng quy định hoặc đi KBCB không đúng quy định theo quy định của pháp luật về BHYT, được tham chiếu giá trị tại cột “MUC_HUONG” của Phụ lục 1 danh mục mã đối tượng đến KBCB ban hành kèm theo Quyết định số 3276/QĐ-BYT ngày 17/10/2025 của Bộ trưởng Bộ Y tế. Ví dụ: 
+ Trường hợp người bệnh đi KBCB đúng quy định thì MUC_HUONG_BH = 100;
+ Trường hợp người bệnh tự đi KBCB nội trú tại cơ sở KBCB cấp chuyên sâu mà trước ngày 01/01/2025 đã được cơ quan có thẩm quyền xác định là tuyến trung ương thì MUC_HUONG_BH = 40;
+ Trường hợp người bệnh tự đi KBCB ngoại trú tại cơ sở KBCB cấp chuyên sâu mà trước ngày 01/01/2025 đã được cơ quan có thẩm quyền xác định là tuyến tỉnh (trừ trường hợp các bệnh thuộc Phụ lục I ban hành kèm theo Thông tư số 01/2025/TT-BYT) thì MUC_HUONG_BH = 50;
- Trường hợp người bệnh đi KBCB BHYT đúng quy định (theo quy định tại Điều 26 và Điều 27 của Luật BHYT), có tổng chi phí KBCB trong lần KBCB dưới 15% mức lương cơ sở hoặc KBCB tại cơ sở KBCB cấp ban đầu bao gồm trạm y tế, cơ sở KBCB y học gia đình, trạm y tế quân - dân y, trung tâm y tế huyện (trung tâm y tế khu vực từ 01/7/2025) được cấp giấy phép hoạt động theo hình thức tổ chức là phòng khám, y tế cơ quan, đơn vị, tổ chức được tổ chức dưới hình thức trạm y tế hoặc phòng khám, cơ sở KBCB cấp ban đầu trong quân đội, công an (Bao gồm cả trường hợp đến đúng cơ sở KBCB nơi đăng ký KBCB BHYT ban đầu và đi KBCB không đúng nơi đăng ký KBCB BHYT ban đầu) hoặc người bệnh đi KBCB BHYT đúng quy định, đủ điều kiện được hưởng miễn cùng chi trả trong năm tài chính (tham gia BHYT 05 năm liên tục trở lên và có số tiền cùng chi trả chi phí KBCB trong năm lớn hơn 06 tháng lương cơ sở): MUC_HUONG = 100;
- Trường hợp người bệnh đi KCB BHYT không đúng quy định (theo quy định tại khoản 4 Điều 22 Luật BHYT), có tổng chi phí KCB trong lần KCB dưới 15% mức lương cơ sở thì MUC_HUONG = MUC_HUONG_BH/100 * MUC_HUONG_THE/100 (trong đó MUC_HUONG_THE mặc định = 100).
Bãi bỏ nội dung diễn giải tại Quyết định số 130/QĐ-BYT.
*Nguồn: 3556*

### T_BNTT (Số, tối đa 15)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi số tiền người bệnh tự trả ngoài phạm vi chi trả của quỹ BHYT, làm tròn số đến 2 chữ số thập phân. Sử dụng dấu chấm “.” để phân cách giữa số Nguyên (hàng đơn vị) với số thập phân đầu tiên.
- Công thức tính: T_BNTT = THANH_TIEN_BV - T_BHTT - T_BNCCT
- Trường hợp có T_NGUONKHAC thì xác định T_BNTT theo hướng dẫn tại trường T_NGUONKHAC
Bãi bỏ diễn giải tại Quyết định số 3176/QĐ-BYT
*Nguồn: 3556*

### T_BNCCT (Số, tối đa 15)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi số tiền người bệnh cùng chi trả trong phạm vi quyền lợi mức hưởng BHYT, làm tròn số đến 2 chữ số thập phân. Sử dụng dấu chấm “.” để phân cách giữa số Nguyên (hàng đơn vị) với số thập phân đầu tiên.
- Công thức tính: T_BNCCT = THANH_TIEN_BH * MUC_HUONG_BH/100 - T_BHTT
- Trường hợp có T_NGUONKHAC thì xác định T_BNCCT theo hướng dẫn tại trường T_NGUONKHAC
Bãi bỏ diễn giải tại Quyết định số 3176/QĐ-BYT.
*Nguồn: 3556*

### T_BHTT (Số, tối đa 15)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi số tiền cơ sở KBCB đề nghị cơ quan BHXH thanh toán theo phạm vi quyền lợi mức hưởng BHYT của người bệnh, làm tròn số đến 2 chữ số thập phân. Sử dụng dấu chấm “.” để phân cách giữa số Nguyên (hàng đơn vị) với số thập phân đầu tiên.
- Công thức tính: T_BHTT = THANH_TIEN_BV*TYLE_TT_BH/100*MUC_HUONG/100
- Trường hợp có T_NGUONKHAC thì xác định T_BHTT theo hướng dẫn tại trường T_NGUONKHAC
Bãi bỏ diễn giải tại Quyết định số 130/QĐ-BYT.
*Nguồn: 3556/3176*

### MA_KHOA (Chuỗi, tối đa 50)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi mã khoa nơi người bệnh điều trị theo danh mục khoa phòng tại cơ sở KBCB được thống nhất với cơ quan BHXH.
Lưu ý:
+ Mã khoa ghi theo Phụ lục 02 ban hành kèm theo Quyết định số 1804/QĐ-BYT ngày 19/6/2026 của Bộ trưởng Bộ Y tế và các văn bản sửa đổi, bổ sung. 
+ Trường hợp người bệnh điều trị ở nhiều khoa thì ghi lần lượt mã khoa nơi người bệnh đã điều trị, các mã khoa được phân cách bằng dấu chấm phẩy “;”.
*Nguồn: 3556*

### MA_BAC_SI (Chuỗi, tối đa 255)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi mã bác sỹ khám, chỉ định thuốc (mã hóa theo số Giấy phép hành nghề theo quy định tại Nghị định số 96/2023/NĐ-CP hoặc Chứng chỉ hành nghề còn hiệu lực, sau đây viết tắt là GPHN).
Lưu ý:
- Trường hợp thuốc được chỉ định bởi bác sỹ tuyến/cấp chuyên môn kỹ thuật cao hơn theo hình thức KBCB từ xa, hỗ trợ KBCB từ xa thì ghi theo nguyên tắc: MA_BAC_SI.TX.XXXXX, trong đó MA_BAC_SI ghi theo số GPHN của bác sỹ tuyến/cấp chuyên môn kỹ thuật cao hơn, XXXXX là mã cơ sở KCB nơi hỗ trợ chuyên môn; đồng thời ghi thêm mã bác sỹ tuyến/cấp chuyên môn kỹ thuật đang điều trị cho người bệnh.
- Trường hợp bác sỹ đang trong thời gian thực hành theo quy định tại Điều 3 Nghị định số 96/2023/NĐ-CP thì ghi mã GPHN của bác sỹ được phân công hướng dẫn thực hành, sau đó ghi số CCCD của bác sỹ thực hành, cách nhau bằng dấu chấm (.);
- Trường hợp người hành nghề được huy động, điều động tham gia phòng, chống dịch hoặc thiên tai, thảm họa tại cơ sở KBCB khác, mã hoá theo nguyên tắc: MA_BAC_SI.HD.XXXXX, trong đó MA_BAC_SI ghi theo số GPHN của người hành nghề được điều động, XXXXX là mã cơ sở KCB nơi cử người hành nghề đi; trường hợp người hành nghề không đăng ký hành nghề nhưng được huy động thì XXXXX ghi 2 ký tự đầu là mã tỉnh nơi ra quyết định huy động, 3 ký tự sau ghi XXX.
Bãi bỏ nội dung đính chính, sửa đổi bổ sung tại Quyết định số 4750/QĐ-BYT.
*Nguồn: 3556/3176*

### MA_DICH_VU (Chuỗi, tối đa 255)
Sửa đổi, bổ sung lưu ý:
- Thuốc sử dụng trong DVKT đã chỉ định thực hiện nhưng vì nguyên nhân diễn biến bệnh hoặc thể trạng người bệnh nên không thể tiếp tục thực hiện được kỹ thuật đã chỉ định theo quy định tại khoản 2 Điều 7 Thông tư số 22/2023/TT-BYT thì bổ sung các ký tự "_TB" sau mã DVKT tương đương (mã có cấu trúc: XX.YYYY.ZZZZ_TB)
*Nguồn: 3556*

### NGAY_YL (Chuỗi, tối đa 12)
Bãi bỏ nội dung hướng dẫn bổ sung tại Quyết định số 4750/QĐ-BYT.
*Nguồn: 3556/3176*

### NGAY_TH_YL (Chuỗi, tối đa 12)
Sửa đổi, bổ sung một số nội dung:
Trường này chỉ bắt buộc trong trường hợp thuốc được sử dụng tại cơ sở KBCB.
*Nguồn: 3556/3176*

### MA_PTTT (Số, tối đa 1)
Ghi mã phương thức thanh toán đối với thuốc, trong đó:
- Mã "1": thanh toán theo Phí dịch vụ;
- Mã "2": thanh toán theo Định suất;
- Mã "3": thanh toán theo Trường hợp bệnh (DRG).
*Nguồn: 130*

### NGUON_CTRA (Số, tối đa 1)
Ghi mã để xác định nguồn thuốc chi trả cho người bệnh, như thuốc ARV, thuốc điều trị viêm gan C…, trong đó: 
- Mã "1": do quỹ BHYT chi trả; 
- Mã "2": thuốc của dự án hoặc viện trợ;
- Mã "3": thuốc thuộc chương trình mục tiêu Quốc gia;
- Mã "4": các nguồn khác chi trả.
*Nguồn: 130*

### VET_THUONG_TP (Số, tối đa 1)
Ghi mã của vết thương tái phát. Chỉ ghi số "1" nếu sử dụng thuốc có quy định tỷ lệ thanh toán BHYT để điều trị vết thương tái phát, bệnh tật tái phát cho đối tượng thương binh, người hưởng chính sách như thương binh, thương binh loại B, bệnh binh.
*Nguồn: 130*

### DU_PHONG (Chuỗi, tối đa n)
Trường dữ liệu dự phòng sử dụng khi cần thiết.
*Nguồn: 130*


## XML3 — Bảng 3. Chỉ tiêu chi tiết dịch vụ kỹ thuật và vật tư y tế (Ban hành kèm theo Quyết định số /QĐ-BYT ngày / /2026 của Bộ trưởng Bộ Y tế)

### MA_LK (Chuỗi, tối đa 100)
Là mã đợt điều trị duy nhất (dùng để liên kết giữa Bảng chỉ tiêu tổng hợp khám bệnh, chữa bệnh (bảng XML 1) và các bảng còn lại ban hành kèm theo Quyết định này trong một lần khám bệnh, chữa bệnh (PRIMARY KEY)).
*Nguồn: 130*

### STT (Số, tối đa 10)
Số thứ tự tăng từ 1 đến hết trong một lần gửi dữ liệu.
*Nguồn: 130*

### MA_DICH_VU (Chuỗi, tối đa 50)
Sửa đổi, bổ sung nội dung diễn giải:
Ghi mã dịch vụ kỹ thuật hoặc mã tiền khám hoặc mã tiền giường bệnh theo quy định tại các Phụ lục ban hành kèm theo Quyết định số 2010/QĐ-BYT ngày 19/6/2025 của Bộ trưởng Bộ Y tế và các quyết định sửa đổi, bổ sung.
Sửa đổi, bổ sung phần Lưu ý:
- Trường hợp dịch vụ kỹ thuật có sử dụng vật tư y tế kèm theo: Ghi mã dịch vụ kỹ thuật vào trường MA_DICH_VU, ghi mã vật tư y tế vào trường MA_VAT_TU của Bảng này;
- Đối với DVKT đã chỉ định thực hiện nhưng do diễn biến bệnh hoặc thể trạng người bệnh nên không thể tiếp tục thực hiện được kỹ thuật đã chỉ định theo quy định tại khoản 2 Điều 7 Thông tư số 22/2023/TT-BYT thì bổ sung các ký tự "_TB"; 
- Trường hợp cơ sở KBCB nhận chuyển giao kỹ thuật từ cơ sở KBCB khác theo quy dịnh tại Điều 45 Nghị định số 188/2025/NĐ-CP thì mã hoá theo nguyên tắc: XX.YYYY.ZZZZ.C.WWWWW, trong đó XX.YYYY.ZZZZ là mã DVKT chuyển giao kỹ thuật theo Bộ mã danh mục dùng chung do Bộ trưởng Bộ Y tế ban hành, WWWWW là mã cơ sở KBCB nơi thực hiện chuyển giao kỹ thuật.
*Nguồn: 3556*

### MA_PTTT_QT (Chuỗi, tối đa 255)
Đính chính: 
Ghi mã phẫu thuật, thủ thuật quốc tế ICD-9 CM (theo mã phẫu thuật, thủ thuật ICD-9 CM do Bộ trưởng Bộ Y tế ban hành kèm theo Quyết định số 4440/QĐ-BYT ngày 27 tháng 10 năm 2020).
Lưu ý:
- Trường hợp có nhiều phẫu thuật, thủ thuật thì mỗi mã được phân cách bằng dấu chấm phẩy (;);
- Chỉ ghi trong trường hợp người bệnh có thực hiện phẫu thuật, thủ thuật
*Nguồn: 3176*

### MA_VAT_TU (Chuỗi, tối đa 255)
Sửa đổi gạch đầu dòng thứ nhất của Lưu ý:
- Chỉ ghi các VTYT chưa có trong cơ cấu giá dịch vụ kỹ thuật, khám bệnh, ngày giường điều trị hoặc thu trọn gói theo trường hợp bệnh, VTYT sử dụng trong DVKT đã chỉ định thực hiện nhưng vì nguyên nhân diễn biến bệnh hoặc thể trạng người bệnh nên không thể tiếp tục thực hiện được kỹ thuật đã chỉ định theo quy định tại Điều 48 Nghị định số 188/2025/NĐ-CP.
*Nguồn: 3556*

### MA_NHOM (Số, tối đa 2)
Bổ sung mã nhóm theo chi phí đối với các dịch vụ khác còn lại (VD: tiền ăn, tiền đi lại, tiền lưu trú,…): Ghi mã 19
*Nguồn: 3176*

### GOI_VTYT (Chuỗi, tối đa 3)
Bổ sung diễn giải: Trường hợp DVKT thực hiện có phát sinh gói VTYT đi kèm thì ghi thông tin gói tương ứng tại dòng DVKT phát sinh.
*Nguồn: 3176*

### TEN_VAT_TU (Chuỗi, tối đa 1024)
Bổ sung nội dung diễn giải:
Ghi tên thương mại của VTYT theo quyết định trúng thầu.
*Nguồn: 3556*

### TEN_DICH_VU (Chuỗi, tối đa 1024)
Ghi tên dịch vụ kỹ thuật hoặc tên dịch vụ khám bệnh hoặc tên giường bệnh đề nghị quỹ BHYT thanh toán.
Lưu ý:
- Đối với dịch vụ kỹ thuật, trường hợp cần ghi rõ vị trí, phương pháp thực hiện hoặc phân biệt các mức giá khác nhau thì sau tên dịch vụ kỹ thuật ghi phần mô tả chi tiết trong ngoặc vuông [ ];
- Đối với DVKT sử dụng phương pháp vô cảm gây tê, bổ sung cụm từ "[gây tê]" sau tên dịch vụ;
- Đối với trường hợp xét nghiệm COVID-19 thì ghi tên dịch vụ theo quy định tại Phụ lục 9 ban hành kèm theo Quyết định số 5937/QĐ-BYT ngày 30/12/2021 của Bộ trưởng Bộ Y tế.
*Nguồn: 130*

### MA_XANG_DAU (Chuỗi, tối đa 20)
Ghi mã loại xăng, dầu để tính chi phí vận chuyển người bệnh, ghi theo Bộ mã DMDC do Bộ trưởng Bộ Y tế ban hành.
*Nguồn: 130*

### DON_VI_TINH (Chuỗi, tối đa 50)
Ghi đơn vị tính của VTYT hoặc DVKT đề nghị thanh toán.
*Nguồn: 130*

### PHAM_VI (Số, tối đa 1)
'Sửa đổi toàn bộ nội dung diễn giải:
Ghi mã để xác định phạm vi của VTYT, dịch vụ kỹ thuật, trong đó:
- Mã "1": VTYT, dịch vụ kỹ thuật được quỹ BHYT thanh toán;
- Mã "2": VTYT, dịch vụ kỹ thuật do người bệnh tự trả;
- Mã "3": VTYT, dịch vụ kỹ thuật được sử dụng cho các đối tượng thuộc quân đội, công an, cơ yếu theo quy định tại khoản 2 Điều 10 Nghị định 70/2015/NĐ-CP của Chính phủ.
*Nguồn: 3556/3176*

### SO_LUONG (Số, tối đa 10)
Sửa đổi, bổ sung đối với số lượng ngày giường bệnh: 
Ghi số lượng ngày giường bệnh được sử dụng thực tế theo từng ngày phát sinh
*Nguồn: 3556*

### DON_GIA_BV (Số, tối đa 15)
'Sửa đổi toàn bộ nội dung diễn giải:
- Đối với cơ sở KBCB nhà nước: Ghi đơn giá dịch vụ kỹ thuật, tiền giường bệnh, tiền công khám bệnh theo yêu cầu (nếu có) hoặc giá dịch vụ KBCB không thuộc danh mục do BHYT thanh toán mà không phải là dịch vụ KBCB theo yêu cầu;
- Đối với cơ sở KBCB tư nhân: Giá do cơ sở KBCB tư nhân ban hành theo quy định của pháp luật;
- Đối với VTYT: Ghi giá theo hóa đơn mua vào của cơ sở KBCB. Trường hợp VTYT do cơ sở KBCB tự sản xuất: là giá do cơ sở KBCB xây dựng phê duyệt theo quy định làm căn cứ thanh toán BHYT;
- Đơn giá làm tròn đến 3 chữ số thập phân. Sử dụng dấu chấm “.” để phân cách giữa số Nguyên (hàng đơn vị) với số thập phân đầu tiên.
Lưu ý: Trường hợp VTYT tái sử dụng được tính theo công thức: DON_GIA_BV = DON_GIA_BH (là giá thanh toán của 1 lần tái sử dụng VTYT).
*Nguồn: 3556/3176*

### DON_GIA_BH (Số, tối đa 15)
Sửa đổi, bổ sung nội dung lưu ý:
- Đối với dịch vụ kỹ thuật, tiền giường bệnh, tiền công khám bệnh: Ghi đơn giá do cơ quan có thẩm quyền ban hành/phê duyệt áp dụng trong thanh toán BHYT;
- Đối với VTYT: Ghi đơn giá đấu thầu, mua sắm VTYT hoặc giá thanh toán VTYT tại cơ sở KBCB tư nhân theo quy định;
- Trường hợp VTYT có quy định mức thanh toán BHYT và đơn giá mua vào (DON_GIA_BV) cao hơn mức thanh toán BHYT thì DON_GIA_BH = T_TRANTT, trường hợp VTYT có quy định mức thanh toán BHYT và đơn giá mua vào (DON_GIA_BV) không cao hơn mức thanh toán BHYT thì DON_GIA_BH = DON_GIA_BV;
- Trường hợp VTYT tái sử dụng: DON_GIA_BH là giá thanh toán của 1 lần tái sử dụng VTYT.
*Nguồn: 3556/3176*

### TT_THAU (Chuỗi, tối đa 50)
Ghi thông tin thầu của VTYT theo thứ tự, gồm: Số quyết định phê duyệt kết quả lựa chọn nhà thầu; số gói thầu; mã nhóm thầu; năm ban hành quyết định phê duyệt kết quả lựa chọn nhà thầu. Các thông tin này cách nhau bằng dấu chấm phẩy “;”.
Lưu ý:
- Những VTYT đã được đấu thầu mua sắm hoặc đã được phê duyệt kế hoạch lựa chọn nhà thầu trước ngày 14/4/2023: Sử dụng mã nhóm thầu VTYT theo Phụ lục 7 ban hành kèm theo Quyết định số 5937/QĐ-BYT ngày 30/12/2021 của Bộ trưởng Bộ Y tế;
- Những VTYT được đấu thầu mua sắm hoặc được phê duyệt kế hoạch lựa chọn nhà thầu kể từ ngày 14/4/2023: Tạm thời sử dụng mã nhóm thầu là "N0";
- Trường hợp VTYT áp thầu thì Trường thông tin TT_THAU của VTYT ghi như sau: Số quyết định.Mã đơn vị ban hành quyết định;Gi;Ni;XXXX. Mã đơn vị ban hành quyết định trúng thầu của VTYT thực hiện như sau: TTMSTT quốc gia là mã "00"; trường hợp các tỉnh, thành phố đấu thầu tập trung thì sử dụng mã tỉnh, thành phố; trường hợp cơ sở KBCB đấu thầu thì sử dụng mã cơ sở KBCB; Gi là số gói thầu; Ni là số nhóm thầu; XXXX là năm ban hành quyết định).
Ví dụ 1: VTYT áp thầu theo Quyết định trúng thầu của TTMSTT quốc gia có thông tin thầu là 20/QĐ-TTMS; số gói thầu "1"; mã nhóm thầu "1"; năm ban hành quyết định là năm 2021 thì ghi thông tin thầu của VTYT là: 20.00;G1;N1;2021
Ví dụ 2: VTYT áp thầu theo Quyết định trúng thầu của Sở Y tế thành phố Hà Nội có thông tin thầu 1516/QĐ-SYT; số gói thầu "1"; mã nhóm thầu "1"; năm ban hành quyết định là năm 2021 thì ghi thông tin thầu của VTYT là: 1516.01;G1;N1;2021
Ví dụ 3: VTYT áp thầu theo Quyết định trúng thầu của Bệnh viện Hữu nghị Việt Đức có thông tin thầu là Quyết định số 132/QĐ-VĐ; số gói thầu "1"; mã nhóm thầu "2"; năm ban hành quyết định là năm 2021, thì ghi thông tin thầu của VTYT là: 132.01901;G1;N2;2021
- Trường hợp VTYT tự sản xuất: Số quyết định trúng thầu thì ghi theo số văn bản gửi cơ quan BHXH, năm ban hành quyết định thì ghi năm ban hành văn bản;
Ví dụ (4): VTYT do BV YHCT Trung ương tự sản xuất năm 2023, BV YHCT TW có văn bản số 456/BVYHCTTW-BH gửi BHXH TP Hà Nội thì mã hoá thông tin thầu của VTYT đó như sau: 456/BVYHCTTW-BH;2023
- Trường hợp VTYT được phê duyệt kế hoạch lựa chọn nhà thầu trước ngày Thông tư số 14/2020/TT-BYT có hiệu lực thì trường TT_THAU ghi như sau: Số quyết định.Mã đơn vị ban hành quyết định;Gi;XXXX
Đính chính:
- Tăng kích thước tối đa lên 50 ký tự
*Nguồn: 3176*

### TYLE_TT_DV (Số, tối đa 3)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi tỷ lệ thanh toán đối với một số dịch vụ kỹ thuật đặc biệt. Tỷ lệ này là số nguyên dương. Cụ thể:
- Đối với ngày giường bệnh điều trị nội trú, trường hợp người bệnh chuyển từ 02 khoa trở lên trong cùng một ngày:
+ Khoa có giá tiền giường cao nhất và thấp nhất: mã tiền giường và đơn giá không thay đổi; số lượng ghi 0,5; trường thông tin "TYLE_TT_DV" ghi 100;
+ Các khoa khác (nếu có), mã tiền giường và đơn giá không thay đổi: số lượng ghi "0";
- Trường hợp người bệnh chuyển từ 02 khoa trở lên trong cùng một ngày đồng thời có nằm ghép:
+ Nếu nằm ghép 02 người, mã tiền giường và đơn giá không thay đổi: số lượng ghi 0,5; trường thông tin TYLE_TT_DV ghi 50;
+ Nếu nằm ghép từ 03 người trở lên: mã tiền giường và đơn giá không thay đổi; số lượng ghi 0,5; trường thông tin "TYLE_TT_DV" ghi 33;
+ Nếu nằm 01 người/giường bệnh thì trường thông tin "TYLE_TT_DV" ghi 100;
+ Trường hợp 01 người bệnh nằm trên 01 băng ca/ giường gấp: mã tiền giường và đơn giá không thay đổi, trường thông tin "TYLE_TT_DV" ghi 50
- Đối với tiền khám bệnh, trường thông tin "TYLE_TT_DV" ghi 100 tương ứng với lần khám bệnh thứ nhất, ghi 30 tương ứng với lần khám thứ hai đến lần khám thứ tư, ghi 10 tương ứng với lần khám thứ năm, ghi 0 từ lần khám thứ sáu trở đi.
- Đối với trường hợp thực hiện nhiều can thiệp trong cùng một lần phẫu thuật, từ dịch vụ kỹ thuật thứ 2 trở đi, trường thông tin "TYLE_TT_DV" ghi 50 đối với trường hợp phẫu thuật do một kíp phẫu thuật thực hiện; ghi 80 đối với trường hợp phẫu thuật do kíp phẫu thuật khác thực hiện; ghi 80 nếu dịch vụ phát sinh là thủ thuật.
Các trường hợp còn lại TYLE_TT_DV ghi 100
*Nguồn: 3556/3176*

### TYLE_TT_BH (Số, tối đa 3)
Ghi tỷ lệ thanh toán BHYT đối với dịch vụ kỹ thuật hoặc VTYT có quy định tỷ lệ (%). Tỷ lệ này là số nguyên dương.
Ví dụ: Tỷ lệ thanh toán của dịch vụ kỹ thuật hoặc VTYT là 50% thì trường thông tin này ghi là 50.
- Trường hợp dịch vụ kỹ thuật hoặc VTYT không quy định tỷ lệ thanh toán thì ghi 100;
- Trường hợp dịch vụ kỹ thuật hoặc VTYT không thuộc phạm vi thanh toán của quỹ BHYT thì ghi là 0.
*Nguồn: 130*

### THANH_TIEN_BV (Số, tối đa 15)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi số tiền thanh toán theo giá của bệnh viện. Trường thông tin này được xác định như sau: THANH_TIEN_BV = SO_LUONG * DON_GIA_BV * TYLE_TT_DV/100, làm tròn số đến 2 chữ số thập phân.
- Trường hợp cơ sở y tế thu đủ theo đơn giá bệnh viện: TYLE_TT_DV = 100
- Trường hợp cơ sở y tế giảm đơn giá bệnh viện: điều chỉnh tỷ lệ TYLE_TT_DV = 100 - TỶ LỆ GIẢM ĐƠN GIÁ. Ví dụ giảm 10% đơn giá bệnh viện thì ghi TYLE_TT_DV = 100 - 10 = 90
- Khi cơ sở y tế không thu thêm của người bệnh phần chênh của DON_GIA_BH trong các trường hợp đặc biệt nêu tại phần hướng dẫn của TYLE_TT_DV: THANH_TIEN_BV = SO_LUONG * DON_GIA_BV - SO_LUONG * DON_GIA_BH * (100 - TYLE_TT_DV)/100
Ví dụ khám bệnh lần 2: DON_GIA_BV = 100.000; DON_GIA_BH = 40.000; TYLE_TT_DV = 30; TYLE_TT_BH = 100 thì THANH_TIEN_BV = 1*100.000 - 1*40.000*(100-30)/100 = 72.000
Bãi bỏ nội dung diễn giải và đính chính tại Quyết định số 130/QĐ-BYT và Quyết định số 4750/QĐ-BYT.
*Nguồn: 3556/3176*

### THANH_TIEN_BH (Số, tối đa 15)
'Sửa đổi toàn bộ nội dung diễn giải:
Ghi mức giá do quỹ BHYT thanh toán theo quy định của cơ quan có thẩm quyền. Trường thông tin này được xác định như sau: 
THANH_TIEN_BH = SO_LUONG * DON_GlA_BH * TYLE_TT_DV/100 * TYLE_TT_BH/100, làm tròn số đến 2 chữ số thập phân. Sử dụng dấu chấm “.” để phân cách giữa số nguyên (hàng đơn vị) với số thập phân đầu tiên.
Bãi bỏ nội dung diễn giải tại Quyết định số 130/QĐ-BYT.
*Nguồn: 3556/3176*

### T_TRANTT (Số, tối đa 15)
'Sửa đổi toàn bộ nội dung diễn giải:
Đối với các VTYT có mức thanh toán BHYT theo quy định tại Thông tư của Bộ Y tế ban hành danh mục và tỷ lệ, điều kiện thanh toán đối với VTYT thuộc phạm vi được hưởng của người tham gia BHYT: Ghi mức thanh toán BHYT của VTYT.
*Nguồn: 3556/3176*

### MUC_HUONG (Số, tối đa 4)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi mức hưởng tương ứng với từng loại chi phí, được tính theo công thức:
MUC_HUONG = MUC_HUONG_BH/100 * MUC_HUONG_THE/100, trong đó:
- MUC_HUONG_THE là mức hưởng BHYT quy định trên thẻ BHYT tuỳ theo nhóm đối tượng tham gia BHYT, ghi giá trị theo số nguyên: 80; 95; 100.
- MUC_HUONG_BH là mức hưởng khi đi KBCB đúng quy định hoặc đi KBCB không đúng quy định theo quy định của pháp luật về BHYT, được tham chiếu giá trị tại cột “MUC_HUONG” của Phụ lục 1 danh mục mã đối tượng đến KBCB ban hành kèm theo Quyết định số 3276/QĐ-BYT ngày 17/10/2025 của Bộ trưởng Bộ Y tế. Ví dụ: 
+ Trường hợp người bệnh đi KBCB đúng quy định thì MUC_HUONG_BH = 100;
+ Trường hợp người bệnh tự đi KBCB nội trú tại cơ sở KBCB cấp chuyên sâu mà trước ngày 01/01/2025 đã được cơ quan có thẩm quyền xác định là tuyến trung ương thì MUC_HUONG_BH = 40;
+ Trường hợp người bệnh tự đi KBCB ngoại trú tại cơ sở KBCB cấp chuyên sâu mà trước ngày 01/01/2025 đã được cơ quan có thẩm quyền xác định là tuyến tỉnh (trừ trường hợp các bệnh thuộc Phụ lục I ban hành kèm theo Thông tư số 01/2025/TT-BYT) thì MUC_HUONG_BH = 50;
- Trường hợp người bệnh đi KBCB BHYT đúng quy định (theo quy định tại Điều 26 và Điều 27 của Luật BHYT), có tổng chi phí KBCB trong lần KBCB dưới 15% mức lương cơ sở hoặc KBCB tại cơ sở KBCB cấp ban đầu bao gồm trạm y tế, cơ sở KBCB y học gia đình, trạm y tế quân - dân y, trung tâm y tế huyện được cấp giấy phép hoạt động theo hình thức tổ chức là phòng khám, y tế cơ quan, đơn vị, tổ chức được tổ chức dưới hình thức trạm y tế hoặc phòng khám, cơ sở KBCB cấp ban đầu trong quân đội, công an (Bao gồm cả trường hợp đến đúng cơ sở KBCB nơi đăng ký KBCB BHYT ban đầu và đi KBCB không đúng nơi đăng ký KBCB BHYT ban đầu) hoặc người bệnh đi KBCB BHYT đúng quy định, đủ điều kiện được hưởng miễn cùng chi trả trong năm tài chính (tham gia BHYT 05 năm liên tục trở lên và có số tiền cùng chi trả chi phí KBCB trong năm lớn hơn 06 tháng lương cơ sở): MUC_HUONG = 100;
- Trường hợp người bệnh đi KCB BHYT không đúng quy định (theo quy định tại khoản 4 Điều 22 Luật BHYT), có tổng chi phí KCB trong lần KCB dưới 15% mức lương cơ sở thì MUC_HUONG = MUC_HUONG_BH/100 * MUC_HUONG_THE/100 (trong đó MUC_HUONG_THE mặc định = 100).
Bãi bỏ nội dung diễn giải tại Quyết định số 130/QĐ-BYT.
*Nguồn: 3556*

### T_NGUONKHAC_NSNN (Số, tối đa 15)
Ghi số tiền dịch vụ kỹ thuật hoặc VTYT được ngân sách nhà nước (Trung ương và/hoặc địa phương) hỗ trợ, làm tròn số đến 2 chữ số thập phân. Sử dụng dấu chấm “.” để phân cách giữa số Nguyên (hàng đơn vị) với số thập phân đầu tiên.
*Nguồn: 130*

### T_NGUONKHAC_VTNN (Số, tối đa 15)
Ghi số tiền dịch vụ kỹ thuật hoặc VTYT được các tổ chức, đơn vị có trụ sở ngoài lãnh thổ Việt Nam hoặc các cá nhân đang sinh sống, học tập, lao động ngoài lãnh thổ Việt Nam hỗ trợ, làm tròn số đến 2 chữ số thập phân. Sử dụng dấu chấm “.” để phân cách giữa số Nguyên (hàng đơn vị) với số thập phân đầu tiên.
*Nguồn: 130*

### T_NGUONKHAC_VTTN (Số, tối đa 15)
Ghi số tiền dịch vụ kỹ thuật hoặc VTYT được các tổ chức, cơ quan, đơn vị có trụ sở trong lãnh thổ Việt Nam hoặc các cá nhân đang sinh sống, học tập, lao động trong lãnh thổ Việt Nam hỗ trợ, làm tròn số đến 2 chữ số thập phân. Sử dụng dấu chấm “.” để phân cách giữa số Nguyên (hàng đơn vị) với số thập phân đầu tiên.
*Nguồn: 130*

### T_NGUONKHAC_CL (Số, tối đa 15)
Ghi số tiền dịch vụ kỹ thuật hoặc VTYT được các nguồn khác còn lại (Không thuộc một trong ba nguồn của các trường thông tin trong bảng này: "T_NGUONKHAC_NSNN", "T_NGUONKHAC_VTNN", "T_NGUONKHAC_VTTN") hỗ trợ, làm tròn số đến 2 chữ số thập phân. Sử dụng dấu chấm “.” để phân cách giữa số Nguyên (hàng đơn vị) với số thập phân đầu tiên.
*Nguồn: 130*

### T_NGUONKHAC (Số, tối đa 15)
Sửa đổi toàn bộ nội dung diễn giải:
Là số tiền do nguồn khác chi trả.
- Khi T_NGUONKHAC > 0 thì giảm trừ lần lượt vào các khoản T_BNTT, T_BNCCT, T_BHTT cho đến khi hết số tiền T_NGUONKHAC
Bãi bỏ diễn giải tại Quyết định số 130/QĐ-BYT.
*Nguồn: 3556/3176*

### T_BNTT (Số, tối đa 15)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi số tiền người bệnh tự trả ngoài phạm vi chi trả của Quỹ BHYT, làm tròn số đến 2 chữ số thập phân. Sử dụng dấu chấm “.” để phân cách giữa số Nguyên (hàng đơn vị) với số thập phân đầu tiên.
- Công thức tính: T_BNTT = THANH_TIEN_BV - T_BHTT - T_BNCCT
- Trường hợp có T_NGUONKHAC thì xác định T_BNTT theo hướng dẫn tại trường T_NGUONKHAC
Bãi bỏ diễn giải tại Quyết định số 3176/QĐ-BYT.
*Nguồn: 3556*

### T_BNCCT (Số, tối đa 15)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi số tiền người bệnh cùng chi trả trong phạm vi quyền lợi mức hưởng BHYT, làm tròn số đến 2 chữ số thập phân. Sử dụng dấu chấm “.” để phân cách giữa số Nguyên (hàng đơn vị) với số thập phân đầu tiên.
- Công thức tính: T_BNCCT = THANH_TIEN_BH * MUC_HUONG_BH/100 - T_BHTT
- Trường hợp có T_NGUONKHAC thì xác định T_BNCCT theo hướng dẫn tại trường T_NGUONKHAC
Bãi bỏ diễn giải tại Quyết định số 3176/QĐ-BYT.
*Nguồn: 3556*

### T_BHTT (Số, tối đa 15)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi số tiền cơ sở KBCB đề nghị cơ quan BHXH thanh toán theo phạm vi quyền lợi, mức hưởng BHYT của người bệnh, làm tròn số đến 2 chữ số thập phân. Sử dụng dấu chấm “.” để phân cách giữa số Nguyên (hàng đơn vị) với số thập phân đầu tiên.
- Công thức tính: T_BHTT = THANH_TIEN_BH*MUC_HUONG/100
- Trường hợp có T_NGUONKHAC thì xác định T_BHTT theo hướng dẫn tại trường T_NGUONKHAC
Bãi bỏ diễn giải tại Quyết định số 130/QĐ-BYT.
*Nguồn: 3556/3176*

### MA_KHOA (Chuỗi, tối đa 50)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi mã khoa nơi người bệnh điều trị theo danh mục khoa phòng tại cơ sở KBCB được thống nhất với cơ quan BHXH.
Lưu ý:
+ Mã khoa ghi theo Phụ lục 02 ban hành kèm theo Quyết định số 1804/QĐ-BYT ngày 19/6/2026 của Bộ trưởng Bộ Y tế và các văn bản sửa đổi, bổ sung. 
+ Trường hợp người bệnh điều trị ở nhiều khoa thì ghi lần lượt mã khoa nơi người bệnh đã điều trị, các mã khoa được phân cách bằng dấu chấm phẩy “;”.
*Nguồn: 3556*

### MA_GIUONG (Chuỗi, tối đa 50)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi mã giường tại khoa điều trị theo định dạng: X.Y.ZZZ, trong đó:
- X: ghi “H” đối với giường theo giấy phép hoạt động, “T” đối với giường kê thêm;
- Y: ghi loại giường, “1” đối với giường hồi sức tích cực, “2” đối với giường hồi sức cấp cứu, “3” đối với giường dịch vụ theo yêu cầu, “4” đối với giường còn lại;
- ZZZ: Số thứ tự của giường bệnh tại từng khoa điều trị, từ 001 cho đến hết số giường bệnh của khoa.
Lưu ý: Đối với trường hợp khoa quá tải phải chuyển người bệnh sang khoa khác/sử dụng giường bệnh của khoa khác để không phải nằm ghép nhưng giường bệnh đó bản chất vẫn tính cho khoa đang điều trị cho người bệnh: Ghi mã giường và mã khoa mà người bệnh được chuyển sang do khoa đang điều trị quá tải, cách nhau bằng dấu ".".
Ví dụ: Người bệnh đang điều trị nội trú tại Khoa Nội tiêu hoá (trường MA_KHOA = K05). Do Khoa Nội tiêu hoá quá tải giường bệnh, phải chuyển người bệnh sang Khoa Nội tổng hợp (MA_KHOA = K03). Người bệnh nằm giường H.4.020 tại Khoa Nội tổng hợp, khi đó MA_GIUONG = H.4.020.K03, trường MA_KHOA tại XML3 vẫn ghi K05.
*Nguồn: 3556*

### MA_BAC_SI (Chuỗi, tối đa 255)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi mã người hành nghề thực hiện khám, chỉ định (mã hóa theo số GPHN).
Lưu ý:
 Trường hợp dịch vụ kỹ thuật được chỉ định bởi bác sỹ tuyến/cấp chuyên môn kỹ thuật cao hơn theo hình thức KBCB từ xa, hỗ trợ KBCB từ xa thì ghi theo nguyên tắc: MA_BAC_SI.TX.XXXXX, trong đó MA_BAC_SI ghi theo số GPHN của bác sỹ tuyến/cấp chuyên môn kỹ thuật cao hơn, XXXXX là mã cơ sở KCB nơi hỗ trợ chuyên môn; đồng thời ghi thêm mã bác sỹ tuyến/cấp chuyên môn kỹ thuật đang điều trị cho người bệnh.
- Trường hợp bác sỹ đang trong thời gian thực hành theo quy định tại Điều 3 Nghị định số 96/2023/NĐ-CP thì ghi mã GPHN của bác sỹ được phân công hướng dẫn thực hành, sau đó ghi số CCCD của bác sỹ thực hành, cách nhau bằng dấu chấm (.);
- Trường hợp người hành nghề được huy động, điều động tham gia phòng, chống dịch hoặc thiên tai, thảm họa tại cơ sở KBCB khác, mã hoá theo nguyên tắc: MA_BAC_SI.HD.XXXXX, trong đó MA_BAC_SI ghi theo số GPHN của người hành nghề được điều động, XXXXX là mã cơ sở KCB nơi cử người hành nghề đi; trường hợp người hành nghề không đăng ký hành nghề nhưng được huy động thì XXXXX ghi 2 ký tự đầu là mã tỉnh nơi ra quyết định huy động, 3 ký tự sau ghi XXX.
*Nguồn: 3556/3176*

### NGUOI_THUC_HIEN (Chuỗi, tối đa 255)
Bổ sung lưu ý:
- Trường hợp nhân viên y tế thực hiện dịch vụ kỹ thuật đang trong thời gian thực hành theo quy định tại Điều 3 Nghị định số 96/2023/NĐ-CP thì ghi mã GPHN của bác sỹ được phân công hướng dẫn thực hành, sau đó ghi số CCCD của nhân viên y tế thực hiện dịch vụ kỹ thuật đang trong thời gian thực hành, cách nhau bằng dấu chấm (.);
*Nguồn: 3556*

### MA_BENH (Chuỗi, tối đa 100)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi mã ICD10 của bệnh hoặc triệu chứng cần chỉ định DVKT, kể cả các trường hợp điều trị triệu chứng, bệnh nghi ngờ cần theo dõi hoặc các DVKT để chẩn đoán phân biệt. Trường hợp không có thông tin ở trường này thì được hiểu là DVKT được chỉ định để chẩn đoán, điều trị bệnh chính (MA_BENH_CHINH) ở Bảng 1.
*Nguồn: 3556/3176*

### MA_BENH_YHCT (Chuỗi, tối đa 150)
Sửa đổi toàn bộ nội dung diễn giải:
Trường hợp người bệnh được chỉ định DVKT YHCT, kể cả các trường hợp điều trị triệu chứng, bệnh nghi ngờ cần theo dõi hoặc các DVKT để chẩn đoán phân biệt. Trường hợp không có thông tin ở trường này thì được hiểu là DVKT YHCT được chỉ định để chẩn đoán, điều trị bệnh chính.
- Điều chỉnh kích thước tối đa 150 ký tự.
*Nguồn: 3556/3176*

### NGAY_YL (Chuỗi, tối đa 12)
Bổ sung lưu ý:
- Riêng ngày giường bệnh, cơ sở KBCB phải thực hiện việc ghi ngày y lệnh theo ngày bắt đầu sử dụng hoặc ngày thay đổi mã giường, loại giường, giá giường, nằm ghép, chuyển giữa các khoa.
- Đối với vật tư y tế: Ghi ngày thực hiện phẫu thuật, thủ thuật, can thiệp có sử dụng vật tư y tế để xác định mức trần thanh toán vật tư y tế cho một lần sử dụng dịch vụ kỹ thuật (vật tư y tế chưa có trong cơ cấu giá dịch vụ kỹ thuật).
Bãi bỏ nội dung lưu ý tại Quyết định số 4750/QĐ-BYT.
*Nguồn: 3556/3176*

### NGAY_TH_YL (Chuỗi, tối đa 12)
Bổ sung lưu ý: 
Đối với giường điều trị ban ngày thì ghi theo từng ngày điều trị trong đó NGAY_TH_YL là thời điểm bắt đầu sử dụng giường bệnh.
*Nguồn: 3556/3176*

### NGAY_KQ (Chuỗi, tối đa 12)
Bổ sung lưu ý: 
- Trường hợp kết quả xét nghiệm để đánh giá kết quả điều trị có sau ngày người bệnh kết thúc đợt KBCB, cơ sở KBCB bổ sung đầy đủ thông tin trường này và gửi hồ sơ thay thế lên Cổng tiếp nhận để đề nghị thanh toán;
- Đối với giường điều trị ban ngày thì ghi theo từng ngày điều trị trong đó NGAY_KQ là thời điểm kết thúc sử dụng giường bệnh.
*Nguồn: 3556/3176*

### MA_PTTT (Số, tối đa 1)
Ghi mã phương thức thanh toán, trong đó:
- Mã "1": thanh toán theo phí dịch vụ;
- Mã "2": thanh toán theo định suất;
- Mã "3": thanh toán theo trường hợp bệnh (DRG).
*Nguồn: 130*

### VET_THUONG_TP (Số, tối đa 1)
Ghi mã của vết thương tái phát. Chỉ ghi số "1" nếu sử dụng DVKT, VTYT có quy định tỷ lệ thanh toán BHYT để điều trị vết thương tái phát, bệnh tật tái phát cho các đối tượng là thương binh, bao gồm cả thương binh loại B được công nhận trước ngày 31 tháng 12 năm 1993, người hưởng chính sách như thương binh, bệnh binh khi điều trị vết thương, bệnh tật tái phát (Quy định tại gạch đầu dòng thứ 7, điểm d khoản 1 Điều 183 Nghị định số 131/2021/NĐ-CP ngày 30/12/2021 của Chính phủ quy định chi tiết và biện pháp thi hành Pháp lệnh Ưu đãi người có công với cách mạng).
*Nguồn: 130*

### PP_VO_CAM (Số, tối đa 1)
Ghi mã phương pháp vô cảm được sử dụng trong phẫu thuật, thủ thuật, trong đó:
- Mã "1": Gây mê; 
- Mã "2": Gây tê; 
- Mã "3": Châm tê;
- Mã "4": các phương pháp vô cảm khác. 
Trường thông tin này chỉ bắt buộc khi thực hiện phẫu thuật, thủ thuật có sử dụng phương pháp vô cảm.
*Nguồn: 130*

### VI_TRI_TH_DVKT (Số, tối đa 3)
Ghi mã vị trí thực hiện phẫu thuật hoặc thủ thuật theo danh mục mã vị trí cơ thể.
Cơ sở KBCB áp dụng thực hiện trường thông tin này khi Bộ trưởng Bộ Y tế ban hành danh mục mã vị trí cơ thể.
*Nguồn: 130*

### MA_MAY (Chuỗi, tối đa 1024)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi mã các máy thực hiện dịch vụ cận lâm sàng, phẫu thuật, thủ thuật (máy xét nghiệm, máy XQuang, máy siêu âm…), tạm thời được ghi theo nguyên tắc: XX.n.Z, trong đó:
- XX hoặc XXX: Mã nhóm máy thực hiện, trong đó: Huyết học ghi mã "HH"; vi sinh ghi mã "VS"; sinh hóa ghi mã "SH"; siêu âm ghi mã "SA"; Xquang ghi mã "XQ"; chụp cắt lớp vi tính ghi mã "CL"; chụp MRI ghi mã "MRI"; máy thực hiện phẫu thuật ghi mã "PT"; máy thực hiện thủ thuật ghi mã "TT"; máy xét nghiệm đa chức năng thì ghi mã "DN"; máy xạ trị ghi mã "XT"; máy chụp SPECT ghi mã "SP"; máy chụp PET/CT ghi mã "PET"; máy xạ hình xương ghi mã "XH"; máy nội soi ghi mã "NS"; máy chụp mạch xoá nền DSA ghi mã "DSA"; máy điện tim ghi mã "ĐT",....(Đối với các máy chưa quy định mã nhóm máy (XX hoặc XXX) thì ghi các chữ cái đầu tiên theo phiên âm tiếng Việt của máy, tối đa không quá 03 ký tự đầu tiên).
- n: Ký hiệu của nguồn kinh phí mua máy (1: ngân sách nhà nước; 2: tài trợ, viện trợ, hỗ trợ; 3: nguồn khác). Trường hợp n = 3 thì ghi cụ thể nguồn kinh phí trong dấu [...]). Ví dụ: Nguồn kinh phí mua máy từ nguồn vay ngân hàng thì ghi [vaynganhang]
- Z: Số serial của máy (Ghi cả phần chữ và phần số). Trường hợp không có số serial của máy thì sử dụng mã quản lý của máy do cơ sở KBCB lập. Đối với hệ thống máy gồm nhiều máy thì ghi tất cả các serial của các máy, cách nhau bằng dấu chấm phẩy ";"
- Trường thông tin này không bắt buộc trong trường hợp xét nghiệm cận lâm sàng được chuyển nơi khác thực hiện;
- Trường thông tin này không bắt buộc trong trường hợp DVKT không thực hiện trên máy.
*Nguồn: 3556/3176*

### MA_HIEU_SP (Chuỗi, tối đa 255)
Ghi mã hiệu sản phẩm của VTYT, là mã hiệu do Công ty sản xuất tự đặt cho sản phẩm của mình. Mã hiệu có thể là số Model sản phẩm hoặc số Serial hoặc số EMEI được in trên sản phẩm hoặc bao bì sản phẩm. 
Mã hiệu sản phẩm chỉ bắt buộc đối với VTYT có thông tin mã hiệu sản phẩm.
*Nguồn: 130*

### TAI_SU_DUNG (Số, tối đa 1)
Là mã đánh dấu đối với VTYT tái sử dụng, trong đó:
- Ghi mã “1” nếu là VTYT tái sử dụng;
- Nếu VTYT không tái sử dụng thì để trống trường thông tin này.
*Nguồn: 130*

### DU_PHONG (Chuỗi, tối đa n)
Trường dữ liệu dự phòng khi cần
*Nguồn: 130*


## XML4 — Bảng 4. Chỉ tiêu chi tiết dịch vụ cận lâm sàng (Ban hành kèm theo Quyết định số /QĐ-BYT ngày / /2026 của Bộ trưởng Bộ Y tế)

### MA_LK (Chuỗi, tối đa 100)
Là mã đợt điều trị duy nhất (dùng để liên kết giữa Bảng chỉ tiêu tổng hợp khám bệnh, chữa bệnh (bảng XML 1) và các bảng còn lại ban hành kèm theo Quyết định này trong một lần khám bệnh, chữa bệnh (PRIMARY KEY)).
*Nguồn: 130*

### STT (Số, tối đa 10)
Số thứ tự tăng từ 1 đến hết trong một lần gửi dữ liệu.
*Nguồn: 130*

### MA_DICH_VU (Chuỗi, tối đa 50)
Bổ sung nội dung:
Tăng kích thước tối đa lên 50 ký tự.
*Nguồn: 3556/3176*

### MA_CHI_SO (Chuỗi, tối đa 255)
Sửa đổi toàn bộ nội dung diễn giải:
- Ghi mã chỉ số xét nghiệm huyết học, hóa sinh, vi sinh, giải phẫu bệnh và điện quang (cột mã dùng chung) tại các phụ lục ban hành kèm theo Quyết định số 1227/QĐ-BYT ngày 11/4/2025 của Bộ trưởng Bộ Y tế (đợt 1) và các quyết định ban hành các đợt tiếp theo. Trường hợp chỉ số chưa có mã tại Quyết định số 1227/QĐ-BYT và chưa có mã tại các Quyết định ban hành các đợt tiếp theo thì ghi theo mã chỉ số quy định tại Phụ lục số 11 ban hành kèm theo Quyết định số 7603/QĐ-BYT ngày 25/12/2018 của Bộ trưởng Bộ Y tế. Trường hợp chưa có mã chỉ số thì mã hoá bằng tên chỉ số (viết liền không có dấu).
- Chỉ ghi các chỉ số có đơn vị đo lường.
*Nguồn: 3556*

### TEN_CHI_SO (Chuỗi, tối đa 255)
Sửa đổi toàn bộ nội dung diễn giải:
- Ghi tên chỉ số xét nghiệm huyết học, hóa sinh, vi sinh, giải phẫu bệnh và điện quang theo các phụ lục ban hành kèm theo Quyết định số 1227/QĐ-BYT ngày 11/4/2025 của Bộ trưởng Bộ Y tế (đợt 1) và các quyết định ban hành các đợt tiếp theo. Trường hợp chỉ số chưa được quy định tại Quyết định số 1227/QĐ-BYT và các Quyết định ban hành các đợt tiếp theo thì ghi tên chỉ số quy định tại Phụ lục số 11 ban hành kèm theo Quyết định số 7603/QĐ-BYT ngày 25/12/2018 của Bộ trưởng Bộ Y tế. Trường hợp chỉ số chưa được quy định tại Quyết định 7603/QĐ-BYT thì ghi tên chỉ số theo tên được quy định trong các phần mềm HIS/LIS/PACS của cơ sở KBCB. 
- Chỉ ghi các chỉ số có đơn vị đo lường.
*Nguồn: 3556*

### GIA_TRI (Chuỗi, tối đa 255)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi giá trị chỉ số (kết quả xét nghiệm, thăm dò chức năng).
Trường hợp giá trị xét nghiệm để đánh giá kết quả điều trị có sau ngày người bệnh kết thúc đợt KBCB, cơ sở KBCB bổ sung đầy đủ thông tin trường này và gửi hồ sơ thay thế lên Cổng tiếp nhận để đề nghị thanh toán.
- Chỉ ghi các chỉ số có đơn vị đo lường.
- Tăng kích thước tối đa 255 ký tự
*Nguồn: 3556/3176*

### DON_VI_DO (Chuỗi, tối đa 50)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi đơn vị đo của chỉ số xét nghiệm, thăm dò chức năng theo Phụ lục 11 ban hành kèm theo Quyết định số 7603/QĐ-BYT ngày 25 tháng 12 năm 2018 của Bộ trưởng Bộ Y tế.
*Nguồn: 3556/3176*

### MO_TA (Chuỗi, tối đa n)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi các mô tả kết quả cận lâm sàng (chẩn đoán hình ảnh, thăm dò chức năng, giải phẫu bệnh) của người đọc kết quả.
*Nguồn: 3556/3176*

### KET_LUAN (Chuỗi, tối đa n)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi các kết luận của người đọc kết quả.
Trường hợp xét nghiệm có kết quả xác định ở trường GIA_TRI thì để trống trường thông tin này.
*Nguồn: 3556/3176*

### NGAY_KQ (Chuỗi, tối đa 12)
Bổ sung hướng dẫn: 
Trường hợp kết quả xét nghiệm để đánh giá kết quả điều trị có sau ngày người bệnh kết thúc đợt KBCB, cơ sở KBCB bổ sung đầy đủ thông tin trường này và gửi hồ sơ thay thế lên Cổng tiếp nhận để đề nghị thanh toán.
*Nguồn: 3556/3176*

### MA_BS_DOC_KQ (Chuỗi, tối đa 255)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi mã của người có thẩm quyền đọc hoặc duyệt kết quả đọc (mã hóa theo số GPHN).
Lưu ý: 
- Trường hợp người có thẩm quyền đọc hoặc duyệt kết quả đọc là bác sỹ tuyến/cấp chuyên môn kỹ thuật cao hơn theo hình thức KBCB từ xa, hỗ trợ KBCB từ xa thì ghi theo nguyên tắc: MA_BAC_SI.TX.XXXXX, trong đó MA_BAC_SI ghi theo số GPHN của bác sỹ tuyến/cấp chuyên môn kỹ thuật cao hơn, XXXXX là mã cơ sở KCB nơi hỗ trợ chuyên môn;
- Trường hợp dịch vụ kỹ thuật được thực hiện bởi bác sỹ tại cơ sở KBCB chuyển giao kỹ thuật theo quy định tại Điều 84, Điều 85 Nghị định số 96/2023/NĐ-CP thì ghi theo nguyên tắc: MA_BAC_SI.CG.XXXXX, trong đó MA_BAC_SI ghi theo số GPHN của bác sỹ thực hiện chuyển giao kỹ thuật, XXXXX là mã cơ sở KBCB chuyển giao kỹ thuật.
*Nguồn: 3556/3176*

### DU_PHONG (Chuỗi, tối đa n)
Trường dữ liệu dự phòng khi cần thiết.
*Nguồn: 130*


## XML5 — Bảng 5. Chỉ tiêu chi tiết diễn biến lâm sàng (Ban hành kèm theo Quyết định số /QĐ-BYT ngày / /2026 của Bộ trưởng Bộ Y tế)

### MA_LK (Chuỗi, tối đa 100)
Là mã đợt điều trị duy nhất (dùng để liên kết giữa Bảng chỉ tiêu tổng hợp khám bệnh, chữa bệnh (bảng XML 1) và các bảng còn lại ban hành kèm theo Quyết định này trong một lần khám bệnh, chữa bệnh (PRIMARY KEY)).
*Nguồn: 130*

### STT (Số, tối đa 10)
Số thứ tự tăng từ 1 đến hết trong một lần gửi dữ liệu.
*Nguồn: 130*

### DIEN_BIEN_LS (Chuỗi, tối đa n)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi diễn biến lâm sàng của người bệnh trong lần khám và/hoặc ghi nội dung chăm sóc của nhân viên y tế. Khuyến khích cơ sở KBCB ghi diễn biến lâm sàng theo thuật ngữ y học lâm sàng được quy định tại các phụ lục ban hành kèm theo Quyết định số 2427/QĐ-BYT ngày 25/7/2025 của Bộ trưởng Bộ Y tế ban hành danh mục mã dùng chung thuật ngữ y học lâm sàng (đợt 1) và các quyết định ban hành các đợt tiếp theo. Đối với KBCB theo YHCT, khuyến khích các cơ sở KBCB ghi diễn biến lâm sàng theo thuật ngữ lâm sàng trong lĩnh vực YHCT (thể lâm sàng, triệu chứng,...) theo Quyết định số 2552/QĐ-BYT ngày 12/8/2025 ban hành danh mục mã dùng chung thuật ngữ y học cổ truyền (đợt 1) và các quyết định ban hành các đợt tiếp theo.
*Nguồn: 3556*

### GIAI_DOAN_BENH (Chuỗi, tối đa n)
Ghi giai đoạn bệnh trong trường hợp người bệnh đã được cơ sở KBCB xác định giai đoạn bệnh.
*Nguồn: 130*

### HOI_CHAN (Chuỗi, tối đa n)
Ghi kết quả hội chẩn (nếu có).
*Nguồn: 130*

### PHAU_THUAT (Chuỗi, tối đa n)
Ghi mô tả cách thức phẫu thuật, thủ thuật (nếu có).
*Nguồn: 130*

### THOI_DIEM_DBLS (Chuỗi, tối đa 12)
Ghi thời điểm diễn biến lâm sàng, gồm 12 ký tự, theo cấu trúc: yyyymmddHHMM, trong đó: 04 ký tự năm (yyyy) + 02 ký tự tháng (mm) + 02 ký tự ngày (dd) + 02 ký tự giờ, tính theo 24 giờ (HH) + 02 ký tự phút (MM).
Ví dụ: ngày 31/03/2015 15:20 được hiển thị là: 201503311520
*Nguồn: 130*

### NGUOI_THUC_HIEN (Chuỗi, tối đa 255)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi mã của nhân viên y tế thực hiện ghi chép diễn biến lâm sàng (mã hóa theo số GPHN). Trường hợp nhân viên y tế không phải đăng ký hành nghề thì ghi số CCCD hoặc số định danh cá nhân.
Lưu ý: Trường hợp có nhiều người thực hiện ghi chép diễn biến lâm sàng thì ghi người thực hiện chính đầu tiên, giữa các người thực hiện ghi chép diễn biến lâm sàng cách nhau bằng dấu chấm phẩy “;”.
*Nguồn: 3556/3176*

### DU_PHONG (Chuỗi, tối đa n)
Trường dữ liệu dự phòng khi cần thiết.
*Nguồn: 130*


## XML6 — Bảng 6. Chỉ tiêu hồ sơ bệnh án chăm sóc và điều trị HIV/AIDS (Ban hành kèm theo Quyết định số /QĐ-BYT ngày / /2026 của Bộ trưởng Bộ Y tế)

### MA_LK (Chuỗi, tối đa 100)
Là mã đợt điều trị duy nhất (dùng để liên kết giữa Bảng chỉ tiêu tổng hợp khám bệnh, chữa bệnh (bảng XML 1) và các bảng còn lại ban hành kèm theo Quyết định này trong một lần khám bệnh, chữa bệnh (PRIMARY KEY)).
*Nguồn: 130*

### MA_THE_BHYT (Chuỗi, tối đa n)
Ghi mã thẻ BHYT của người bệnh do cơ quan BHXH cấp.
Lưu ý:
- Khi tiếp đón người bệnh, cơ sở KBCB có trách nhiệm tra cứu trên Cổng tiếp nhận dữ liệu Hệ thống thông tin giám định BHYT của BHXH Việt Nam để kiểm tra thông tin thẻ BHYT. Trường hợp cấp cứu mà người bệnh hoặc thân nhân người bệnh không xuất trình được thẻ BHYT ngay thì cơ sở KBCB tra cứu thông tin thẻ BHYT trước khi người bệnh ra viện.
- Đối với thẻ BHYT của các đối tượng có các mã QN, HC, LS, XK, CY, CA do BHXH Bộ Quốc phòng, BHXH Bộ Công an cấp: Tra cứu để kiểm tra thời hạn sử dụng của thẻ BHYT trong trường hợp các đối tượng này không còn phục vụ trong lực lượng Quân đội, Công an, Cơ yếu.
- Trường hợp trong thời gian điều trị, người bệnh được cấp thẻ BHYT mới có thay đổi thông tin liên quan đến mã thẻ thì ghi tiếp mã thẻ mới (mỗi mã thẻ gồm có 15 ký tự), giữa các mã thẻ cách nhau bằng dấu chấm phẩy “;”.
- Trường hợp người bệnh chưa có thẻ BHYT, cơ sở KBCB sử dụng chức năng “Thông tuyến khám chữa bệnh\Tra cứu thẻ tạm của trẻ em hoặc của người hiến tạng” trên Cổng tiếp nhận dữ liệu của BHXH Việt Nam để tra cứu mã thẻ BHYT tạm thời.
- Trường hợp người bệnh không KBCB BHYT thì để trống trường thông tin này.
*Nguồn: 130*

### SO_CCCD (Chuỗi, tối đa n)
Sửa đổi toàn bộ nội dung diễn giải:
- Ghi số căn cước công dân hoặc số định danh cá nhân trên thẻ căn cước hoặc giấy chứng nhận căn cước hoặc giấy khai sinh của người bệnh. 
- Trường hợp người bệnh là người nước ngoài thì ghi số hộ chiếu.
- Trường hợp bất khả kháng như trẻ sơ sinh hoặc người bệnh mất ý thức, tâm thần không thể lấy được thông tin số định danh cá nhân của người bệnh thì để trống.
- Thay đổi kích thước tối đa n ký tự.
*Nguồn: 3556/3176*

### NGAY_SINH (Chuỗi, tối đa 12)
Sử dụng thông tin tại trường NGAY_SINH trong Bảng 1 ban hành kèm theo Quyết định này
*Nguồn: 3176*

### GIOI_TINH (Số, tối đa 1)
Sử dụng thông tin tại trường GIOI_TINH trong Bảng 1 ban hành kèm theo Quyết định này
*Nguồn: 3176*

### DIA_CHI (Chuỗi, tối đa 1024)
Sử dụng thông tin tại trường DIA_CHI trong Bảng 1 ban hành kèm theo Quyết định này
*Nguồn: 3176*

### MATINH_CU_TRU (Chuỗi, tối đa 3)
Sử dụng thông tin tại trường MATINH_CU_TRU trong Bảng 1 ban hành kèm theo Quyết định này
*Nguồn: 3176*

### MAHUYEN_CU_TRU (Chuỗi, tối đa 3)
Bổ sung nội dung diễn giải:
Để giá trị null
*Nguồn: 3556*

### MAXA_CU_TRU (Chuỗi, tối đa 5)
Sử dụng thông tin tại trường MAXA_CU_TRU trong Bảng 1 ban hành kèm theo Quyết định này
*Nguồn: 3176*

### NGAYKD_HIV (Chuỗi, tối đa 8)
Ghi thời điểm khẳng định HIV của người nhiễm HIV, định dạng yyyymmdd.
Trường hợp điều trị phơi nhiễm thì để trống trường thông tin này.
*Nguồn: 130*

### NOI_LAY_MAU_XN (Chuỗi, tối đa 5)
Ghi mã cơ sở KBCB nơi lấy mẫu máu xét nghiệm HIV do cơ quan có thẩm quyền cấp.
*Nguồn: 3176*

### NOI_XN_KD (Chuỗi, tối đa 5)
Ghi mã cơ sở KBCB nơi người bệnh làm xét nghiệm khẳng định HIV do cơ quan có thẩm quyền cấp.
*Nguồn: 3176*

### NOI_BDDT_ARV (Chuỗi, tối đa 5)
Ghi mã cơ sở KBCB đầu tiên nơi người bệnh nhận thuốc ARV trong chương trình chăm sóc và điều trị được ghi trong hồ sơ bệnh án của người bệnh do cơ quan có thẩm quyền cấp.
*Nguồn: 3176*

### BDDT_ARV (Chuỗi, tối đa 8)
Ghi thời điểm đầu tiên người bệnh nhận thuốc ARV trong chương trình chăm sóc và điều trị được ghi trong hồ sơ bệnh án của người bệnh; định dạng yyyymmdd.
*Nguồn: 130*

### MA_PHAC_DO_DIEU_TRI_BD (Chuỗi, tối đa 200)
Ghi mã phác đồ điều trị HIV/AIDS khi bắt đầu điều trị ARV theo danh mục mã phác đồ điều trị HIV/AIDS tại Phụ lục 10 ban hành kèm theo Quyết định số 5937/QĐ-BYT ngày 30/12/2021 của Bộ trưởng Bộ Y tế.
*Nguồn: 130*

### MA_BAC_PHAC_DO_BD (Số, tối đa 1)
Ghi mã bậc của phác đồ khi bắt đầu điều trị ARV sử dụng phác đồ điều trị là "Khác", trong đó:
- Mã "1": Phác đồ bậc 1;
- Mã "2": Phác đồ bậc 2;
- Mã "3": Phác đồ bậc 3.
*Nguồn: 130*

### MA_LYDO_DTRI (Số, tối đa 1)
Ghi mã lý do bệnh nhân đăng ký giai đoạn điều trị tại cơ sở KBCB, trong đó:
- Mã "1": Bệnh nhân HIV mới đăng ký lần đầu; 
- Mã "2": Bệnh nhân HIV chưa điều trị ARV chuyển tới; 
- Mã "3": Bệnh nhân HIV đã điều trị ARV chuyển tới;
- Mã "4": Bệnh nhân HIV đã điều trị ARV nay điều trị lại; 
- Mã "5": Bệnh nhân HIV chưa điều trị ARV đăng ký lại.
*Nguồn: 130*

### LOAI_DTRI_LAO (Số, tối đa 1)
Ghi mã loại điều trị lao, trong đó:
- Mã "0": Không điều trị lao; 
- Mã "1": Điều trị lao tiềm ẩn; 
- Mã "2": Điều trị lao;
- Mã "3": Điều trị lao kháng thuốc.
*Nguồn: 130*

### SANG_LOC_LAO (Số, tối đa 1)
Mã các phương pháp sàng lọc lao được thực hiện, trong đó:
- Mã "1": Không sàng lọc;
- Mã "2": Sàng lọc triệu chứng;
- Mã "3": Chụp X-quang phổi;
- Mã "4": Xét nghiệm Protein phản ứng C
*Nguồn: 3176*

### PHACDO_DTRI_LAO (Số, tối đa 2)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi mã phác đồ điều trị lao
 1. Lao nhạy cảm thuốc:
 + Mã "1": Phác đồ A1: 2HRZE/4RHE (phác đồ 06 tháng – điều trị lao cho người lớn)
 + Mã "2": Phác đồ A2: 2HRZE/4RH (phác đồ 06 tháng – điều trị lao cho trẻ em )
 + Mã "3": Phác đồ A1a: 2HPMZ/2HPM (phác đồ 4 tháng – điều trị lao cho người từ 12 tuổi trở lên) 
 + Mã "4": Phác đồ A2a: 2HRZE/2RH (phác đồ 4 tháng – điều trị lao cho trẻ em từ 3 tháng đến 16 tuổi) 
 + Mã "5": Phác đồ B1: 2HRZE/10RHE (phác đồ 12 tháng - điều trị lao cho người lớn)
 + Mã "6": Phác đồ B2: 2HRZE/10RH (phác đồ 12 tháng – điều trị lao cho trẻ em)
 + Mã "7": Phác đồ B2a: 6HRZEto (phác đồ 6 tháng – điều trị lao hệ thần kinh trung ương cho người từ 0 đến 19 tuổi)
 + Mã "8": Phác đồ cá thể 
 2. Lao Kháng thuốc
 + Mã "9": Phác đồ C1a: 4 Bdq[6]-Lfx(Mfx)-Pto-E-Z-Hh-Cfz / 5 Lfx-Cfz-Z-E ​(người lớn)
 + Mã G24"10": Phác đồ C1b: 4-6Bdq[6]-Lfx-Pto-E[2]-Z-Hh-Cfz / 5 Lfx-Cfz-Z (trẻ em)
 + Mã "11": Phác đồ C2a: 4-6 Bdq[6]- Lfx- Lzd [2]- E -Z-Hh- Cfz/ 5 Lfx/Mfx-Cfz-Z-E (người lớn)
+ Mã "12": Phác đồ C2b: 4-6Bdq[6]-Lfx-Lzd[2]-E[2]-Z-Hh-Cfz / 5 Lfx-Cfz-Z (trẻ em)
+ Mã "13": Phác đồ C3: 9-11 Bdq[6]-Lfx-Lzd-Cfz-(Z)
 + Mã "14": Phác đồ BPaL-M: 6 Bdq Pa Lzd Mfx​
 + Mã "15": Phác đồ BPaL: 6-9 Bdq Pa Lzd
 + Mã "16": Phác đồ D1: 20 Bdq [6] Lfx Lzd Cfz + 1 thuốc nhóm C
 + Mã "17": Phác đồ D2: 20 Lfx Lzd Cfz Cs +1 thuốc nhóm C 
 + Mã "18": Phác đồ E: Bdq Lzd Cfz Cs +1 thuốc nhóm C ​hoặc thành phần được xác định bởi hội đồng Lâm sàng
 + Mã "19": Phác đồ cá thể khác
 3. Lao tiềm ẩn
 + Mã "20": Phác đồ 6H/9H 
 + Mã "21": Phác đồ 3RH
 + Mã "22": Phác đồ 3HP
 + Mã "23": Phác đồ 1HP
 + Mã "24": Phác đồ 4R
 +Mã "25": Phác đồ 6L
+ Mã "26": Phác đồ INH
+ Mã "27": Phác đồ khác
*Nguồn: 3556/3176*

### NGAYBD_DTRI_LAO (Chuỗi, tối đa 8)
Ghi thời điểm bắt đầu điều trị bệnh lao hoặc lao tiềm ẩn tại cơ sở KBCB, định dạng yyyymmdd.
*Nguồn: 130*

### NGAYKT_DTRI_LAO (Chuỗi, tối đa 8)
Ghi thời điểm kết thúc điều trị bệnh lao hoặc lao tiềm ẩn tại cơ sở KBCB, định dạng yyyymmdd. 
Trường hợp chưa kết thúc điều trị thì để trống trường thông tin này.
*Nguồn: 130*

### KQ_DTRI_LAO (Số, tối đa 1)
Ghi mã kết quả điều trị lao, điều trị lao tiềm ẩn, trong đó:
- Mã "1": Đang điều trị;
- Mã "2": Hoàn thành;
- Mã "3": Thất bại;
- Mã "4": Tử vong;
- Mã "5": Bỏ điều trị;
- Mã "6": Ngừng điều trị (ghi rõ lý do);
- Mã "7": Không đánh giá.
*Nguồn: 3176*

### MA_LYDO_XNTL_VR (Số, tối đa 1)
Ghi mã lý do chỉ định xét nghiệm đo tải lượng vi rút ở người bệnh đang điều trị ARV, trong đó:
- Mã "1": Thường quy; 
- Mã "2": Nghi ngờ thất bại điều trị; 
- Mã "3": Khác.
*Nguồn: 130*

### NGAY_XN_TLVR (Chuỗi, tối đa 8)
Ghi thời điểm lấy mẫu làm xét nghiệm tải lượng virus, gồm 08 ký tự theo định dạng yyyymmdd.
Ví dụ: Thời điểm lấy mẫu làm xét nghiệm tải lượng virus là ngày 31/03/2017, khi đó trường thông tin này được hiển thị là: 20170331
*Nguồn: 130*

### KQ_XNTL_VR (Số, tối đa 1)
Sửa lại diễn giải: Ghi kết quả xét nghiệm tải lượng vi rút HIV, là số lượng bản sao vi rút HIV trên 1 ml máu, trong đó:
- Mã "1": Không phát hiện; 
- Mã "2": Dưới 50 bản sao/ml; 
- Mã "3": Từ 50 đến dưới 200 bản sao/ml; 
- Mã "4": Từ 200 đến 1000 bản sao/ml; 
- Mã "5: Trên 1000 bản sao/ml.
*Nguồn: 3176*

### NGAY_KQ_XN_TLVR (Chuỗi, tối đa 8)
Ghi thời điểm có kết quả xét nghiệm tải lượng virus, gồm 08 ký tự theo định dạng yyyymmdd.
Ví dụ: Ngày có kết quả xét nghiệm tải lượng virus là ngày 31/03/2017, khi đó trường thông tin này được được hiển thị là: 20170331
*Nguồn: 130*

### MA_LOAI_BN (Số, tối đa 1)
Ghi mã đối tượng đến khám, trong đó:
- Mã "1": Người nhiễm HIV; 
- Mã "2": Trẻ phơi nhiễm với HIV; 
- Mã "3": Điều trị dự phòng trước phơi nhiễm; 
- Mã "4": Điều trị dự phòng sau phơi nhiễm; 
- Mã "5": Khác.
*Nguồn: 130*

### GIAI_DOAN_LAM_SANG (Số, tối đa 1)
Ghi mã giai đoạn lâm sàng, trong đó:
- Mã "1": Giai đoạn I;
- Mã "2": Giai đoạn II;
- Mã "3": Giai đoạn III;
- Mã "4": Giai đoạn IV;
*Nguồn: 3176*

### NHOM_DOI_TUONG (Số, tối đa 2)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi mã nhóm đối tượng, trong đó:
- Mã "1" Người sử dụng ma túy. 
- Mã "2" Người bán dâm, 
- Mã "3" Người có quan hệ tình dục đồng giới, 
- Mã "4"Người chuyển đổi giới tính, 
- Mã "5" Vợ, chồng và thành viên khác của gia đình cùng sống chung với người nhiễm HIV; vợ, chồng của đối tượng quy định tại các mục 1, 2, 3, 4, 
- Mã "6" Người có quan hệ tình dục với người nhiễm HIV, 
- Mã "7"Người mắc các bệnh lây truyền qua đường tình dục, 
- Mã "8" Phạm nhân, người bị tạm giam, trại viên cơ sở giáo dục bắt buộc, học sinh trường giáo dưỡng, học viên cơ sở cai nghiện ma túy, 
- Mã "9"Nhóm bệnh nhân Lao, 
- Mã "10"Người nghi ngờ AIDS
- Mã "11" Đối tượng khác
*Nguồn: 3556/3176*

### MA_TINH_TRANG_DK (Chuỗi, tối đa 18)
Ghi mã tình trạng của đối tượng đến khám, trong đó:
- Mã "1": Trẻ dưới 18 tháng sinh ra từ mẹ nhiễm HIV;
- Mã "2": Phơi nhiễm;
- Mã "3": Đang điều trị lao;
- Mã "4": Có bầu;
- Mã "5": Chuyển dạ;
- Mã "6": Sau sinh;
- Mã "7": Viêm gan;
- Mã "8": Nghiện chích ma túy;
- Mã "9": Khác.
Trường hợp đối tượng khám có 2 tình trạng trở lên thì các Mã cách nhau bởi dấu chấm phẩy “;”. Ví dụ: 1;2;3
*Nguồn: 130*

### LAN_XN_PCR (Số, tối đa 1)
Ghi mã lần thực hiện xét nghiệm PCR, trong đó:
- Mã "1": lần 1; 
- Mã "2": lần 2; 
- Mã "3": lần 3 (chỉ áp dụng trong lần 1 âm tính và lần 2 dương tính). 
Trường thông tin này chỉ áp dụng cho trẻ dưới 18 tháng tuổi bị phơi nhiễm với HIV.
*Nguồn: 130*

### NGAY_XN_PCR (Chuỗi, tối đa 8)
Ghi ngày mà người bệnh thực hiện xét nghiệm PCR, gồm 08 ký tự theo định dạng yyyymmdd.
Ví dụ: Ngày mà người bệnh thực hiện xét nghiệm PCR là ngày 31/03/2017, khi đó, trường thông tin này được hiển thị là: 20170331
Trường thông tin này chỉ áp dụng cho trẻ dưới 18 tháng tuổi bị phơi nhiễm với HIV.
*Nguồn: 130*

### NGAY_KQ_XN_PCR (Chuỗi, tối đa 8)
Ghi ngày mà người bệnh có kết quả xét nghiệm PCR1, gồm 08 ký tự theo định dạng yyyymmdd.
Ví dụ: Ngày mà người bệnh có kết quả xét nghiệm PCR1 là ngày 31/03/2017, khi đó, trường thông tin này được hiển thị là: 20170331
Trường thông tin này chỉ áp dụng cho trẻ dưới 18 tháng tuổi bị phơi nhiễm với HIV
*Nguồn: 130*

### MA_KQ_XN_PCR (Số, tối đa 1)
Ghi mã kết quả xét nghiệm PCR1, trong đó:
- Mã "0": Âm tính; 
- Mã "1": Dương tính.
Trường thông tin này chỉ áp dụng cho trẻ dưới 18 tháng tuổi bị phơi nhiễm với HIV.
*Nguồn: 130*

### NGAY_NHAN_TT_MANG_THAI (Chuỗi, tối đa 8)
Ghi thời điểm nhận thông tin mang thai, gồm 08 ký tự theo định dạng yyyymmdd.
Ví dụ: Ngày nhận thông tin mang thai là ngày 31/03/2017, khi đó, trường thông tin này được hiển thị là: 20170331
*Nguồn: 130*

### NGAY_BAT_DAU_DT_CTX (Chuỗi, tối đa 8)
Ghi thời điểm bắt đầu điều trị Cotrimoxazol (CTX), gồm 08 ký tự theo định dạng yyyymmdd.
Ví dụ: Ngày bắt đầu điều trị Cotrimoxazol (CTX) là ngày 31/03/2017, khi đó, trường thông tin này được hiển thị là: 20170331
*Nguồn: 130*

### MA_XU_TRI (Chuỗi, tối đa 10)
- Sửa mã "6": Điều trị viêm gan B
- Sửa mã "7": Điều trị viêm gan C
- Mã "8": Khác
- Đổi kiểu dữ liệu thành chuỗi
- Tăng kích thước tối đa lên 10 ký tự
*Nguồn: 3176*

### NGAY_BAT_DAU_XU_TRI (Chuỗi, tối đa 8)
Ghi ngày bắt đầu xử trí của đợt điều trị ARV (áp dụng đối với trường hợp có mã xử trí (MA_XU_TRI) là "1"), gồm 08 ký tự theo định dạng yyyymmdd.
Ví dụ: Ngày bắt đầu xử trí của đợt điều trị ARV là ngày 31/03/2017, khi đó, trường thông tin này được hiển thị là: 20170331
*Nguồn: 130*

### NGAY_KET_THUC_XU_TRI (Chuỗi, tối đa 8)
Ghi ngày kết thúc xử trí của đợt điều trị ARV (áp dụng đối với trường hợp có mã xử trí (MA_XU_TRI) là "1"), gồm 08 ký tự theo định dạng yyyymmdd.
Ví dụ: Ngày kết thúc xử trí của đợt điều trị ARV là ngày 31/03/2017, khi đó, trường thông tin này được hiển thị là: 20170331
*Nguồn: 130*

### MA_PHAC_DO_DIEU_TRI (Chuỗi, tối đa 200)
Ghi mã phác đồ điều trị HIV/AIDS của đợt điều trị (Tham chiếu danh mục mã phác đồ điều trị HIV/AIDS tại Phụ lục 10 ban hành kèm theo Quyết định số 5937/QĐ-BYT ngày 30/12/2021 của Bộ trưởng Bộ Y tế).
*Nguồn: 130*

### MA_BAC_PHAC_DO (Số, tối đa 1)
Ghi mã bậc phác đồ của đợt điều trị khi phác đồ điều trị là "Khác", trong đó:
- Mã "1": Phác đồ bậc 1;
- Mã "2": Phác đồ bậc 2;
- Mã "3": Phác đồ bậc 3.
*Nguồn: 130*

### SO_NGAY_CAP_THUOC_ARV (Số, tối đa 3)
Ghi số ngày thuốc ARV được cấp (nhỏ hơn hoặc bằng với ngày trong trường thông tin NGAY_KET_THUC_XU_TRI trừ đi (-) ngày trong trường thông tin NGAY_BAT_DAU_XU_TRI)
*Nguồn: 130*

### NGAY_CHUYEN_PHAC_DO (Chuỗi, tối đa 8)
Ghi ngày chuyển phác đồ điều trị, gồm 08 ký tự theo định dạng yyyymmdd
*Nguồn: 3176*

### LY_DO_CHUYEN_PHAC_DO (Số, tối đa 1)
Ghi mã lý do chuyển phác đồ, trong đó:
- Mã "1": Thiếu thuốc;
- Mã "2": Tác dụng phụ;
- Mã "3": Thất bại điều trị;
- Mã "4": Tối ưu hoá phác đồ;
- Mã "5": Phác đồ mới theo hướng dẫn quốc gia;
- Mã "6": Khác.
*Nguồn: 3176*

### MA_CSKCB (Chuỗi, tối đa 5)
Ghi mã cơ sở KBCB nơi người bệnh đến khám bệnh, điều trị HIV/AIDS, do cơ quan có thẩm quyền cấp.
*Nguồn: 3176*

### DU_PHONG (Chuỗi, tối đa n)
Trường dữ liệu dự phòng khi cần
*Nguồn: 130*


## XML7 — Bảng 7. Chỉ tiêu dữ liệu giấy ra viện (Ban hành kèm theo Quyết định số /QĐ-BYT ngày / /2026 của Bộ trưởng Bộ Y tế)

### MA_LK (Chuỗi, tối đa 100)
Là mã đợt điều trị duy nhất (dùng để liên kết giữa Bảng chỉ tiêu tổng hợp khám bệnh, chữa bệnh (bảng XML 1) và các bảng còn lại ban hành kèm theo Quyết định này trong một lần khám bệnh, chữa bệnh (PRIMARY KEY)).
*Nguồn: 130*

### SO_LUU_TRU (Chuỗi, tối đa 200)
Ghi số lưu trữ, là số hồ sơ bệnh án của người bệnh trong đợt điều trị
*Nguồn: 130*

### MA_YTE (Chuỗi, tối đa 200)
Ghi mã y tế, lấy theo mã số người bệnh quy định tại trường MA_BN tại Bảng XML 1 ban hành kèm theo quyết định này.
*Nguồn: 130*

### MA_KHOA_RV (Chuỗi, tối đa 200)
Ghi mã khoa nơi tổng kết hồ sơ bệnh án của người bệnh.
*Nguồn: 130*

### NGAY_VAO (Chuỗi, tối đa 12)
Ghi thời điểm người bệnh đến KBCB, gồm 12 ký tự, theo định dạng yyyymmddHHMM.
Ví dụ: người bệnh đến KBCB lúc 15 giờ 20 phút ngày 31/03/2017 được hiển thị là: 201703311520.
*Nguồn: 130*

### NGAY_VAO_NOI_TRU (Chuỗi, tối đa 12)
Ghi thời điểm người bệnh vào điều trị nội trú hoặc điều trị ban ngày, gồm 12 ký tự, theo định dạng yyyymmddHHMM."
*Nguồn: 3556*

### NGAY_RA (Chuỗi, tối đa 12)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi thời điểm người bệnh kết thúc lần khám bệnh hoặc đợt điều trị tại cơ sở KBCB, gồm 12 ký tự theo định dạng yyyymmddHHMM.
Lưu ý: 
- Trường hợp điều trị ngoại trú thì ghi thời điểm kết thúc việc khám, chỉ định điều trị.
Bỏ phần lưu ý tại Quyết định số 130/QĐ-BYT
*Nguồn: 3556/3176*

### MA_DINH_CHI_THAI (Số, tối đa 1)
Ghi mã "1" là đình chỉ thai nghén, mã "0" là không đình chỉ thai nghén.
Trường hợp đình chỉ thai nghén bắt buộc nhập thông tin vào trường thông tin tuổi thai (TUOI_THAI) và trường thông tin nguyên nhân đình chỉ thai nghén (NGUYENNHAN_DINHCHI)
*Nguồn: 130*

### NGUYENNHAN_DINHCHI (Chuỗi, tối đa n)
Ghi nguyên nhân đình chỉ thai nghén.
Lưu ý: Bắt buộc ghi trường thông tin này khi MA_DINH_CHI_THAI là mã "1".
*Nguồn: 130*

### THOIGIAN_DINHCHI (Chuỗi, tối đa 12)
Ghi thời điểm đình chỉ thai nghén, gồm 12 ký tự, theo định dạng yyyymmddHHMM
Ví dụ: ngày 31/10/2022 15:20 được hiển thị là: 202210311520
Lưu ý: Bắt buộc ghi trường thông tin này khi MA_DINH_CHI_THAI = 1
*Nguồn: 130*

### TUOI_THAI (Số, tối đa 2)
Ghi rõ tuần tuổi thai thực tế (kể cả trường hợp đình chỉ thai ngoài tử cung, thai trứng cần xác định rõ tuần tuổi thai), trong đó tuổi thai luôn luôn lớn hơn hoặc bằng 1 và nhỏ hơn hoặc bằng tuổi 42 tuần tuổi.
Lưu ý: Bắt buộc ghi trường thông tin này khi MA_DINH_CHI_THAI = 1.
*Nguồn: 130*

### CHAN_DOAN_RV (Chuỗi, tối đa 1500)
Ghi đầy đủ chẩn đoán xác định bệnh chính, bệnh kèm theo và/hoặc các triệu chứng hoặc hội chứng, được bác sỹ ghi trong hồ sơ KBCB tại thời điểm kết thúc KBCB đối với người bệnh.
Lưu ý: Đối với việc ghi chẩn đoán ra viện để phục vụ việc tạo lập giấy chứng nhận nghỉ việc hưởng bảo hiểm xã hội thì thực hiện theo hướng dẫn tại Thông tư số 18/2022/TT-BYT của Bộ trưởng Bộ Y tế, trong đó:
- Nội dung chẩn đoán phải mô tả cụ thể về tình trạng sức khỏe hoặc ghi tên bệnh hoặc mã bệnh.
- Trường hợp mắc bệnh cần chữa trị dài ngày thì ghi mã bệnh; trường hợp chưa có mã bệnh thì ghi đầy đủ tên bệnh. Việc ghi mã bệnh và tên bệnh thực hiện theo quy định tại Thông tư số 46/2016/TT-BYT ngày 30 tháng 12 năm 2016 của Bộ trưởng Bộ Y tế ban hành danh mục bệnh dài ngày;
- Trường hợp điều trị dưỡng thai: Ghi rõ cụm từ “dưỡng thai”.
*Nguồn: 130*

### PP_DIEUTRI (Chuỗi, tối đa n)
Bổ sung nội dung diễn giải:
- Đối với điều trị vô sinh: Ghi rõ phương pháp điều trị (điều trị nội khoa/thủ thuật/ phẫu thuật/hỗ trợ sinh sản…).
- Đối với sảy thai, phá thai: Ghi chỉ định điều trị.
*Nguồn: 3556*

### GHI_CHU (Chuỗi, tối đa 1500)
Sửa đổi toàn bộ nội dung diễn giải:
- Trường thông tin này áp dụng đối với trường hợp cấp giấy ra viện để giải quyết chế độ BHXH.
- Ghi theo hướng dẫn tại mẫu số 2 của Phụ lục II ban hành kèm theo Thông tư số 25/2025/TT-BYT của Bộ trưởng Bộ Y tế.
*Nguồn: 3556*

### MA_TTDV (Chuỗi, tối đa 255)
Sửa đổi toàn bộ nội dung diễn giải:
- Ghi mã của người đứng đầu cơ sở KBCB hoặc người đại diện cơ sở KBCB được phân công ký và đóng dấu của cơ sở KBCB (mã hoá theo số GPHN).
- Trường hợp người ký không có GPHN thì ghi số căn cước hoặc số định danh cá nhân.
*Nguồn: 3556*

### MA_BS (Chuỗi, tối đa 255)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi mã của người hành nghề KBCB ký tên trên giấy ra viện (mã hoá theo số GPHN).
*Nguồn: 3556*

### TEN_BS (Chuỗi, tối đa 255)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi họ và tên của người hành nghề KBCB ký tên trên giấy ra viện.
*Nguồn: 3556*

### NGAY_CT (Chuỗi, tối đa 8)
Ghi ngày chứng từ (Giấy ra viện), theo định dạng yyyymmdd, là ngày Trưởng khoa hoặc Trưởng phòng hoặc Phó trưởng khoa hoặc Phó trưởng phòng cấp giấy ra viện. 
Lưu ý: Việc ghi ngày, tháng, năm tại phần chữ ký của Trưởng khoa hoặc Trưởng phòng hoặc Phó trưởng khoa hoặc Phó trưởng phòng điều trị phải trùng với ngày ra viện.
*Nguồn: 130*

### MA_CHA (Chuỗi, tối đa 10)
Ghi mã số định danh y tế (mã số BHXH) của người cha đối với trường hợp người bệnh là trẻ em dưới 16 tuổi (Nếu có cha (bố)).
Trường hợp không có cha hoặc người cha không có mã số BHXH thì để trống trường thông tin này.
*Nguồn: 3176*

### MA_ME (Chuỗi, tối đa 10)
Ghi mã số định danh y tế (mã số BHXH) của người mẹ đối với trường hợp người bệnh là trẻ em dưới 16 tuổi (Nếu có mẹ).
Trường hợp không có mẹ hoặc người cha không có mã số BHXH thì để trống trường thông tin này.
*Nguồn: 3176*

### MA_THE_TAM (Chuỗi, tối đa n)
Bổ sung nội dung diễn giải:
Tăng kích thước tối đa lên "n" ký tự.
*Nguồn: 3556*

### HO_TEN_CHA (Chuỗi, tối đa 255)
Ghi họ và tên cha đối với trường hợp người bệnh là trẻ em dưới 16 tuổi (Nếu có cha (bố)) theo quy định tại Phụ lục 3 Thông tư số 56/2017/TT-BYT của Bộ Y tế.
Trường hợp không có cha (bố) thì để trống trường thông tin này.
*Nguồn: 130*

### HO_TEN_ME (Chuỗi, tối đa 255)
Ghi họ và tên mẹ đối với trường hợp người bệnh là trẻ em dưới 16 tuổi (Nếu có mẹ) theo quy định tại Phụ lục 3 Thông tư số 56/2017/TT-BYT của Bộ Y tế.
Trường hợp không có mẹ thì để trống trường thông tin này.
*Nguồn: 130*

### SO_NGAY_NGHI (Số, tối đa 3)
Bổ sung: 
Tăng kích thước tối đa lên 3 ký tự
*Nguồn: 3556/3176*

### NGOAITRU_TUNGAY (Chuỗi, tối đa 8)
Ghi ngày bắt đầu nghỉ ngoại trú sau khi điều trị của người được cấp giấy ra viện theo định dạng yyyymmdd.
*Nguồn: 130*

### NGOAITRU_DENNGAY (Chuỗi, tối đa 8)
Ghi ngày kết thúc nghỉ ngoại trú sau khi điều trị của người được cấp giấy ra viện theo định dạng yyyymmdd.
*Nguồn: 130*

### DU_PHONG (Chuỗi, tối đa n)
Bổ sung thêm trường dự phòng
*Nguồn: 3176*


## XML8 — Bảng 8. Chỉ tiêu dữ liệu tóm tắt hồ sơ bệnh án (Ban hành kèm theo Quyết định số /QĐ-BYT ngày / /2026 của Bộ trưởng Bộ Y tế)

### MA_LK (Chuỗi, tối đa 100)
Là mã đợt điều trị duy nhất (dùng để liên kết giữa Bảng chỉ tiêu tổng hợp khám bệnh, chữa bệnh (bảng XML 1) và các bảng còn lại ban hành kèm theo Quyết định này trong một lần khám bệnh, chữa bệnh (PRIMARY KEY)).
*Nguồn: 130*

### MA_LOAI_KCB (Chuỗi, tối đa 10)
Sửa đổi toàn bộ nội dung diễn giải:
- Ghi mã loại hình KBCB theo Phụ lục 01 ban hành kèm theo Quyết định số 1804/QĐ-BYT ngày 19/6/2026 của Bộ trưởng Bộ Y tế và các văn bản sửa đổi, bổ sung.
- Tăng kích thước tối đa lên 10 ký tự.
- Trường hợp người bệnh trong một lần KBCB có nhiều loại hình KBCB (Ví dụ: Khám bệnh ngoại trú sau đó được chỉ định nhập viện điều trị nội trú theo yêu cầu chuyên môn...) thì cơ sở KBCB ghi đầy đủ các mã loại hình KBCB, phân cách bằng dấu chấm phẩy (;).
*Nguồn: 3556*

### HO_TEN_CHA (Chuỗi, tối đa 255)
Ghi họ và tên cha (bố) theo hồ sơ bệnh án của người bệnh (nếu có).
*Nguồn: 130*

### HO_TEN_ME (Chuỗi, tối đa 255)
Ghi họ và tên mẹ theo hồ sơ bệnh án của người bệnh (nếu có).
*Nguồn: 130*

### NGUOI_GIAM_HO (Chuỗi, tối đa 255)
Ghi họ và tên người giám hộ theo hồ sơ bệnh án của người bệnh (nếu có).
*Nguồn: 130*

### DON_VI (Chuỗi, tối đa 1024)
Ghi tên đơn vị của người hưởng.
Lưu ý:
- Ghi rõ đơn vị nơi người bệnh làm việc và đóng bảo hiểm xã hội theo thông tin do người đến khám bệnh cung cấp;
- Trường hợp con ốm thì ghi tên đơn vị mà người cha (bố) hoặc mẹ đang làm việc và đóng bảo hiểm xã hội theo thông tin do người đến khám bệnh cung cấp. Thực hiện việc ghi giấy chứng nhận nghỉ việc hưởng BHXH theo hướng dẫn tại Thông tư số 18/2022/TT-BYT của Bộ trưởng Bộ Y tế.
*Nguồn: 130*

### NGAY_VAO (Chuỗi, tối đa 12)
Ghi thời điểm người bệnh đến KBCB, gồm 12 ký tự, theo định dạng yyyymmddHHMM.
Ví dụ: người bệnh đến KBCB lúc 15 giờ 20 phút ngày 31/03/2017 được hiển thị là: 201703311520.
*Nguồn: 130*

### NGAY_RA (Chuỗi, tối đa 12)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi thời điểm người bệnh kết thúc lần khám bệnh hoặc đợt điều trị tại cơ sở KBCB, gồm 12 ký tự theo định dạng yyyymmddHHMM.
Lưu ý: 
- Trường hợp điều trị ngoại trú thì ghi thời điểm kết thúc việc khám, chỉ định điều trị.
Bỏ phần lưu ý tại Quyết định số 130/QĐ-BYT.
*Nguồn: 3556/3176*

### CHAN_DOAN_VAO (Chuỗi, tối đa n)
Ghi chẩn đoán của cơ sở KBCB ở thời điểm tiếp nhận người bệnh (Chẩn đoán sơ bộ).
*Nguồn: 130*

### CHAN_DOAN_RV (Chuỗi, tối đa n)
Ghi đầy đủ chẩn đoán xác định bệnh chính, bệnh kèm theo và/hoặc các triệu chứng hoặc hội chứng, được bác sỹ ghi trong hồ sơ KBCB tại thời điểm kết thúc KBCB đối với người bệnh.
Lưu ý: Đối với việc ghi chẩn đoán ra viện để phục vụ việc tạo lập giấy chứng nhận nghỉ việc hưởng bảo hiểm xã hội thì thực hiện theo hướng dẫn tại Thông tư số 18/2022/TT-BYT của Bộ trưởng Bộ Y tế, trong đó:
- Nội dung chẩn đoán phải mô tả cụ thể về tình trạng sức khỏe hoặc ghi tên bệnh hoặc mã bệnh.
- Trường hợp mắc bệnh cần chữa trị dài ngày thì ghi mã bệnh; trường hợp chưa có mã bệnh thì ghi đầy đủ tên bệnh. Việc ghi mã bệnh và tên bệnh thực hiện theo quy định tại Thông tư số 46/2016/TT-BYT ngày 30 tháng 12 năm 2016 của Bộ trưởng Bộ Y tế ban hành danh mục bệnh dài ngày;
- Trường hợp điều trị dưỡng thai: Ghi rõ cụm từ “dưỡng thai”
*Nguồn: 130*

### QT_BENHLY (Chuỗi, tối đa n)
Ghi quá trình bệnh lý và diễn biến lâm sàng.
*Nguồn: 130*

### TOMTAT_KQ (Chuỗi, tối đa n)
Ghi tóm tắt kết quả xét nghiệm cận lâm sàng có giá trị chẩn đoán.
*Nguồn: 130*

### PP_DIEUTRI (Chuỗi, tối đa n)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi phương pháp điều trị theo đúng hướng dẫn tại Thông tư số 25/2025/TT-BYT của Bộ trưởng Bộ Y tế.
*Nguồn: 3556*

### NGAY_SINHCON (Chuỗi, tối đa 8)
Trường hợp con chết sau khi sinh thì nhập ngày, tháng, năm sinh của con, theo định dạng yyyymmdd
*Nguồn: 130*

### NGAY_CONCHET (Chuỗi, tối đa 8)
Trường hợp con chết sau khi sinh thì nhập ngày, tháng, năm con chết, theo định dạng yyyymmdd
*Nguồn: 130*

### SO_CONCHET (Số, tối đa 2)
Trường hợp con chết sau khi sinh thì nhập số con bị chết.
*Nguồn: 130*

### KET_QUA_DTRI (Số, tối đa 1)
Sửa đổi, bổ sung một số nội dung:
- Mã "5": Tử vong tại cơ sở KBCB
*Nguồn: 3556/3176*

### GHI_CHU (Chuỗi, tối đa n)
Trường thông tin này chỉ áp dụng đối với trường hợp người mất hoặc bị hạn chế năng lực hành vi dân sự hoặc trẻ em dưới 16 tuổi phải ghi đầy đủ họ, tên của cha (bố) hoặc của mẹ hoặc người giám hộ của người bệnh theo quy định tại Phụ lục 4 ban hành kèm theo Thông tư số 18/2022/TT-BYT của Bộ trưởng Bộ Y tế.
*Nguồn: 130*

### MA_TTDV (Chuỗi, tối đa 255)
Bổ sung nội dung diễn giải:
Trường hợp người ký không có GPHN thì ghi số căn cước công dân hoặc số định danh cá nhân.
*Nguồn: 3556*

### NGAY_CT (Chuỗi, tối đa 8)
Ghi ngày chứng từ (Tóm tắt hồ sơ bệnh án), theo định dạng yyyymmdd, là ngày Trưởng khoa hoặc Trưởng phòng hoặc Phó trưởng khoa hoặc Phó trưởng phòng cấp tóm tắt hồ sơ bệnh án.
*Nguồn: 130*

### MA_THE_TAM (Chuỗi, tối đa n)
Bổ sung nội dung diễn giải:
Tăng kích thước tối đa lên "n" ký tự.
*Nguồn: 3556*

### DU_PHONG (Chuỗi, tối đa n)
Trường dữ liệu dự phòng khi cần thiết.
*Nguồn: 130*


## XML9 — Bảng 9. Chỉ tiêu dữ liệu giấy chứng sinh (Ban hành kèm theo Quyết định số /QĐ-BYT ngày / /2026 của Bộ trưởng Bộ Y tế)

### MA_LK (Chuỗi, tối đa 100)
Là mã đợt điều trị duy nhất (dùng để liên kết giữa Bảng chỉ tiêu tổng hợp khám bệnh, chữa bệnh (bảng XML 1) và các bảng còn lại ban hành kèm theo Quyết định này trong một lần khám bệnh, chữa bệnh (PRIMARY KEY)).
*Nguồn: 130*

### MA_BHXH_NND (Chuỗi, tối đa n)
Bổ sung nội dung diễn giải:
Tăng kích thước tối đa lên "n" ký tự
*Nguồn: 3556*

### MA_THE_NND (Chuỗi, tối đa n)
Bổ sung nội dung diễn giải:
Tăng kích thước tối đa lên "n" ký tự
*Nguồn: 3556*

### HO_TEN_NND (Chuỗi, tối đa 255)
Ghi họ và tên của mẹ hoặc của người nuôi dưỡng.
*Nguồn: 130*

### NGAYSINH_NND (Chuỗi, tối đa 8)
Ghi ngày sinh của mẹ hoặc người nuôi dưỡng, định dạng yyyymmdd
*Nguồn: 130*

### MA_DANTOC_NND (Chuỗi, tối đa 2)
Đổi kiểu dữ liệu thành chuỗi
*Nguồn: 3176*

### SO_CCCD_NND (Chuỗi, tối đa n)
Sửa đổi toàn bộ nội dung diễn giải:
- Ghi số căn cước công dân hoặc số định danh cá nhân trên thẻ căn cước của mẹ hoặc người nuôi dưỡng
- Trường hợp người nuôi dưỡng là người nước ngoài thì ghi số hộ chiếu.
- Thay đổi kích thước tối đa n ký tự
*Nguồn: 3556/3176*

### NGAYCAP_CCCD_NND (Chuỗi, tối đa 8)
Ghi ngày cấp chứng minh nhân dân hoặc căn cước công dân hoặc hộ chiếu của mẹ hoặc người nuôi dưỡng, định dạng yyyymmdd
*Nguồn: 130*

### NOICAP_CCCD_NND (Chuỗi, tối đa 1024)
Ghi nơi cấp chứng minh nhân dân hoặc căn cước công dân hoặc hộ chiếu của mẹ hoặc người nuôi dưỡng.
*Nguồn: 130*

### NOI_CU_TRU_NND (Chuỗi, tối đa 1024)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi địa chỉ nơi cư trú hiện tại của mẹ hoặc người nuôi dưỡng. 
Lưu ý: 
- Nếu là người Việt Nam: Ghi địa chỉ nơi cư trú theo địa danh 3 cấp: Thôn/bản, xã/phường/thị trấn, tỉnh/thành phố trực thuộc trung ương;
- Trường hợp người nước ngoài có địa chỉ nơi cư trú tại Việt Nam thì ghi giống như người Việt Nam;
- Trường hợp người nước ngoài không có địa chỉ nơi cư trú tại Việt Nam nhưng sinh đẻ tại cơ sở y tế của Việt Nam thì ghi tên tỉnh/thành phố/bang và quốc gia nơi họ đang sinh sống.
*Nguồn: 3556*

### MA_QUOCTICH (Chuỗi, tối đa 3)
Đổi kiểu dữ liệu thành chuỗi
*Nguồn: 3176*

### MATINH_CU_TRU (Chuỗi, tối đa 3)
Sửa đổi toàn bộ nội dung diễn giải:
Mã đơn vị hành chính cấp tỉnh nơi người bệnh đang cư trú (thường trú hoặc tạm trú). Ghi theo quy định tại Phụ lục I Quyết định số 19/2025/QĐ-TTg ngày 30/6/2025 của Thủ tướng Chính phủ.
*Nguồn: 3556*

### MAHUYEN_CU_TRU (Chuỗi, tối đa 3)
Bổ sung nội dung diễn giải:
Để giá trị null
*Nguồn: 3556*

### MAXA_CU_TRU (Chuỗi, tối đa 5)
Sửa đổi toàn bộ nội dung diễn giải:
Mã đơn vị hành chính cấp xã nơi người bệnh đang cư trú (thường trú hoặc tạm trú). Ghi theo quy định tại Phụ lục II Quyết định số 19/2025/QĐ-TTg ngày 30/6/2025 của Thủ tướng Chính phủ.
*Nguồn: 3556*

### HO_TEN_CHA (Chuỗi, tối đa 255)
Ghi họ và tên cha (bố) của trẻ được cấp giấy chứng sinh.
*Nguồn: 130*

### MA_THE_TAM (Chuỗi, tối đa n)
Bổ sung nội dung diễn giải:
Tăng kích thước tối đa lên "n" ký tự
*Nguồn: 3556*

### HO_TEN_CON (Chuỗi, tối đa 255)
Ghi họ và tên dự định đặt cho con (nếu có).
*Nguồn: 130*

### GIOI_TINH_CON (Số, tối đa 1)
Ghi giới tính con, trong đó:
- Mã "1": Nam; 
- Mã "2": Nữ; 
- Mã "3": Chưa xác định.
*Nguồn: 130*

### SO_CON (Số, tối đa 2)
Ghi số lượng con trong lần sinh này.
*Nguồn: 130*

### LAN_SINH (Số, tối đa 2)
Ghi số lần sinh con (tính cả lần sinh này).
*Nguồn: 130*

### SO_CON_SONG (Số, tối đa 2)
Ghi số con hiện đang sống (tính cả trẻ sinh ra lần này).
*Nguồn: 130*

### CAN_NANG_CON (Số, tối đa 10)
Ghi số cân nặng của con, tính theo gram (ký hiệu là: g) (ví dụ: 3.6 kg = 3600g).
*Nguồn: 130*

### NGAY_SINH_CON (Chuỗi, tối đa 12)
Ghi ngày sinh con theo định dạng yyyymmddHHMM.
*Nguồn: 130*

### NOI_SINH_CON (Chuỗi, tối đa 1024)
Ghi địa chỉ nơi con được sinh ra. 
Lưu ý:
- Trường hợp trẻ em được sinh ra tại bệnh viện, thì ghi tên bệnh viện và địa danh hành chính nơi trẻ em được sinh ra. Ví dụ: bệnh viện đa khoa tỉnh Nam Định);
- Trường hợp trẻ em được sinh tại cơ sở y tế khác thì ghi tên cơ sở y tế và địa danh hành chính 3 cấp nơi trẻ em sinh ra (Ví dụ: Trạm y tế xã Liên Bảo, huyện Vụ Bản, tỉnh Nam Định);
- Trường hợp trẻ em được sinh tại nhà thì ghi địa chỉ nhà và địa danh 3 cấp: cấp xã/phường, quận/huyện, tỉnh/thành phố trực thuộc trung ương 
Ví dụ: sinh tại nhà ở xã Liên Bảo, huyện Vụ Bản, tỉnh Nam Định;
- Trường hợp trẻ em được sinh ra tại nơi khác, ngoài cơ sở KBCB thì cũng ghi nơi trẻ em được sinh ra và địa danh 3 cấp hành chính.
Ví dụ: đẻ trên đường đi, tại xã Liên Bảo, huyện Vụ Bản, tỉnh Nam Định.
- Trường hợp trẻ em bị bỏ rơi thì ghi rõ trẻ bị bỏ rơi và nơi tìm thấy trẻ, với địa danh 3 cấp hành chính.
Ví dụ: trẻ bị bỏ rơi tại xã Liên Bảo, huyện Vụ Bản, tỉnh Nam Định.
*Nguồn: 130*

### TINH_TRANG_CON (Chuỗi, tối đa n)
Ghi rõ tình trạng của trẻ tại thời điểm làm Giấy chứng sinh: khỏe mạnh, yếu, dị tật hoặc các biểu hiện liên quan đến sức khỏe khác (nếu có). 
Lưu ý: Nếu trẻ bị dị dạng, dị tật, ghi cụ thể loại dị dạng, dị tật, kể cả khuyết tật về hình thái của trẻ nếu phát hiện được.
*Nguồn: 130*

### SINHCON_PHAUTHUAT (Số, tối đa 1)
Ghi:
- Mã "1": sinh con phải phẫu thuật;
- Mã "0": sinh con không phải phẫu thuật.
*Nguồn: 130*

### SINHCON_DUOI32TUAN (Số, tối đa 1)
Ghi:
- Mã "1": sinh con dưới 32 tuần tuổi;
- Mã "0" là không sinh con dưới 32 tuần tuổi.
*Nguồn: 130*

### GHI_CHU (Chuỗi, tối đa n)
Trường hợp sinh con phải phẫu thuật hoặc sinh con dưới 32 tuần tuổi hoặc vừa sinh con dưới 32 tuần tuổi lại vừa phải phẫu thuật thì trong phần ghi chú phải ghi rõ một trong các nội dung sau "Sinh con phải phẫu thuật" hoặc "Sinh con dưới 32 tuần tuổi" hoặc "Phẫu thuật, sinh con dưới 32 tuần tuổi".
*Nguồn: 130*

### NGUOI_DO_DE (Chuỗi, tối đa 255)
Ghi họ và tên người đỡ đẻ.
*Nguồn: 130*

### NGUOI_GHI_PHIEU (Chuỗi, tối đa 255)
Ghi họ và tên người ghi phiếu.
*Nguồn: 130*

### NGAY_CT (Chuỗi, tối đa 8)
Ghi ngày cấp chứng từ (Giấy chứng sinh), định dạng yyyymmdd, ghi theo ngày dương lịch.
*Nguồn: 130*

### SO (Chuỗi, tối đa 200)
Ghi số của chứng từ (Giấy chứng sinh) tại cơ sở KBCB.
*Nguồn: 130*

### QUYEN_SO (Chuỗi, tối đa 200)
Ghi quyển số của chứng từ (Giấy chứng sinh) tại cơ sở KBCB.
*Nguồn: 130*

### MA_TTDV (Chuỗi, tối đa 255)
Bổ sung nội dung diễn giải:
Trường hợp người ký không có GPHN thì ghi số căn cước công dân hoặc số định danh cá nhân.
*Nguồn: 3556*

### DU_PHONG (Chuỗi, tối đa n)
Bổ sung thêm trường dự phòng
*Nguồn: 3176*


## XML10 — Bảng 10. Chỉ tiêu dữ liệu giấy chứng nhận nghỉ dưỡng thai (Ban hành kèm theo Quyết định số /QĐ-BYT ngày / /2026 của Bộ trưởng Bộ Y tế)

### MA_LK (Chuỗi, tối đa 100)
Là mã đợt điều trị duy nhất (dùng để liên kết giữa Bảng chỉ tiêu tổng hợp khám bệnh, chữa bệnh (bảng XML 1) và các bảng còn lại ban hành kèm theo Quyết định này trong một lần khám bệnh, chữa bệnh (PRIMARY KEY)).
*Nguồn: 130*

### SO_SERI (Chuỗi, tối đa 200)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi số Seri chứng từ (Giấy chứng nhận nghỉ dưỡng thai) do cơ sở KBCB quy định theo Mẫu số 11 ban hành kèm theo Thông tư 25/2025/TT-BYT của Bộ trưởng Bộ Y tế.
*Nguồn: 3556*

### SO_CT (Chuỗi, tối đa 200)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi số chứng từ phục vụ việc quản lý nội bộ của cơ sở KBCB quy định theo Mẫu số 11 ban hành kèm theo Thông tư 25/2025/TT-BYT của Bộ trưởng Bộ Y tế.
*Nguồn: 3556*

### SO_NGAY (Số, tối đa 3)
Ghi số ngày nghỉ căn cứ vào tình trạng sức khỏe của người bệnh (SO_NGAY = DEN_NGAY - TU_NGAY).
*Nguồn: 130*

### DON_VI (Chuỗi, tối đa 1024)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi tên đơn vị làm việc của người hưởng.
Lưu ý:
- Ghi rõ đơn vị nơi người bệnh làm việc và đóng bảo hiểm xã hội theo thông tin do người đến khám bệnh cung cấp;
- Thực hiện việc ghi giấy chứng nhận nghỉ dưỡng thai theo hướng dẫn tại Mẫu số 11 ban hành kèm theo Thông tư 25/2025/TT-BYT của Bộ trưởng Bộ Y tế.
*Nguồn: 3556*

### CHAN_DOAN_RV (Chuỗi, tối đa n)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi đầy đủ chẩn đoán xác định bệnh chính, bệnh kèm theo và/hoặc các triệu chứng hoặc hội chứng được bác sỹ ghi trong hồ sơ KBCB tại thời điểm kết thúc KBCB đối với người bệnh.
Lưu ý: Đối với việc ghi chẩn đoán ra viện để phục vụ việc tạo lập giấy chứng nhận nghỉ việc hưởng bảo hiểm xã hội thì thực hiện theo hướng dẫn tại Thông tư số 25/2025/TT-BYT của Bộ trưởng Bộ Y tế, trong đó:
- Nội dung chẩn đoán phải mô tả cụ thể về tình trạng sức khỏe, ghi tên bệnh hoặc mã bệnh.
- Trường hợp mắc bệnh cần chữa trị dài ngày thì ghi mã bệnh; trường hợp chưa có mã bệnh thì ghi đầy đủ tên bệnh. Việc ghi mã bệnh và tên bệnh thực hiện theo quy định tại Phụ lục I ban hành kèm theo Thông tư số 25/2025/TT-BYT và cập nhật theo Thông tư số 06/2026/TT-BYT của Bộ trưởng Bộ Y tế;
- Trường hợp điều trị dưỡng thai: Ghi rõ cụm từ “dưỡng thai”.
*Nguồn: 3556*

### TU_NGAY (Chuỗi, tối đa 8)
Ghi ngày bắt đầu nghỉ dưỡng thai, theo định dạng yyyymmdd.
Lưu ý: Việc ghi ngày bắt đầu được nghỉ phải trùng với ngày người bệnh đến khám.
Ví dụ: Ngày khám là ngày 13 tháng 7 năm 2018 và phải nghỉ 30 ngày thì tại phần số ngày nghỉ để điều trị bệnh ghi là 30 ngày và ghi rõ là từ ngày 13 tháng 7 năm 2018 đến ngày 11 tháng 8 năm 2018).
*Nguồn: 130*

### DEN_NGAY (Chuỗi, tối đa 8)
Ghi ngày kết thúc nghỉ dưỡng thai, theo định dạng yyyymmdd
*Nguồn: 130*

### MA_TTDV (Chuỗi, tối đa 255)
Bổ sung nội dung diễn giải:
Trường hợp người ký không có GPHN thì ghi số căn cước công dân hoặc số định danh cá nhân.
*Nguồn: 3556*

### TEN_BS (Chuỗi, tối đa 255)
Ghi họ và tên của Trưởng khoa hoặc Phó trưởng khoa hoặc Bác sỹ hành nghề KBCB được uỷ quyền ký tên theo quy định của Thủ trưởng cơ sở KBCB.
*Nguồn: 130*

### MA_BS (Chuỗi, tối đa 255)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi mã của Trưởng khoa hoặc Trưởng phòng hoặc Phó trưởng khoa hoặc Phó trưởng phòng hoặc Bác sỹ hành nghề KBCB ký tên theo quy định của Thủ trưởng cơ sở KBCB (mã hoá theo số GPHN).
 Tăng kích thước tối đa 255 ký tự.
*Nguồn: 3556/3176*

### NGAY_CT (Chuỗi, tối đa 8)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi ngày cấp chứng từ (Giấy chứng nhận nghỉ dưỡng thai), theo định dạng yyyymmdd
*Nguồn: 3556/3176*

### DU_PHONG (Chuỗi, tối đa n)
Bổ sung thêm trường dự phòng
*Nguồn: 3176*


## XML11 — Bảng 11. Chỉ tiêu dữ liệu giấy chứng nhận nghỉ việc hưởng bảo hiểm xã hội (Ban hành kèm theo Quyết định số /QĐ-BYT ngày / /2026 của Bộ trưởng Bộ Y tế)

### MA_LK (Chuỗi, tối đa 100)
Là mã đợt điều trị duy nhất (dùng để liên kết giữa Bảng chỉ tiêu tổng hợp khám bệnh, chữa bệnh (bảng XML 1) và các bảng còn lại ban hành kèm theo Quyết định này trong một lần khám bệnh, chữa bệnh (PRIMARY KEY)).
*Nguồn: 130*

### SO_CT (Chuỗi, tối đa 200)
Ghi số chứng từ, là mã lưu trữ giấy chứng nhận nghỉ việc hưởng BHXH tại cơ sở KBCB.
*Nguồn: 130*

### SO_SERI (Chuỗi, tối đa 200)
Ghi số định danh chứng từ (Giấy chứng nhận nghỉ việc hưởng BHXH) của mỗi đợt điều trị theo quy định của cơ sở KBCB.
*Nguồn: 130*

### SO_KCB (Chuỗi, tối đa 200)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi số chứng từ phục vụ việc quản lý nội bộ của cơ sở KBCB theo Mẫu số 07 ban hành kèm theo Thông tư 25/2025/TT-BYT của Bộ trưởng Bộ Y tế.
*Nguồn: 3556*

### DON_VI (Chuỗi, tối đa 1024)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi tên đơn vị của người hưởng BHXH.
Lưu ý:
- Ghi rõ đơn vị nơi người bệnh làm việc và đóng bảo hiểm xã hội theo thông tin do người đến khám bệnh cung cấp;
- Trường hợp con ốm thì ghi tên đơn vị mà người cha (bố) hoặc mẹ đang làm việc và đóng bảo hiểm xã hội theo thông tin do người đến khám bệnh cung cấp. Thực hiện việc ghi giấy chứng nhận nghỉ việc hưởng BHXH theo hướng dẫn tại Thông tư 25/2025/TT-BYT của Bộ trưởng Bộ Y tế.
*Nguồn: 3556*

### MA_BHXH (Chuỗi, tối đa n)
Bổ sung nội dung diễn giải:
Tăng kích thước tối đa lên "n" ký tự
*Nguồn: 3556*

### MA_THE_BHYT (Chuỗi, tối đa n)
Ghi mã thẻ BHYT của người bệnh do cơ quan BHXH cấp.
Lưu ý:
- Khi tiếp đón người bệnh, cơ sở KBCB có trách nhiệm tra cứu trên Cổng tiếp nhận dữ liệu Hệ thống thông tin giám định BHYT của BHXH Việt Nam để kiểm tra thông tin thẻ BHYT. Trường hợp cấp cứu mà người bệnh hoặc thân nhân người bệnh không xuất trình được thẻ BHYT ngay thì cơ sở KBCB tra cứu thông tin thẻ BHYT trước khi người bệnh ra viện.
- Đối với thẻ BHYT của các đối tượng có các mã QN, HC, LS, XK, CY, CA do BHXH Bộ Quốc phòng, BHXH Bộ Công an cấp: Tra cứu để kiểm tra thời hạn sử dụng của thẻ BHYT trong trường hợp các đối tượng này không còn phục vụ trong lực lượng Quân đội, Công an, Cơ yếu.
- Trường hợp trong thời gian điều trị, người bệnh được cấp thẻ BHYT mới có thay đổi thông tin liên quan đến mã thẻ thì ghi tiếp mã thẻ mới (mỗi mã thẻ gồm có 15 ký tự), giữa các mã thẻ cách nhau bằng dấu chấm phẩy “;”;
- Trường hợp người bệnh chưa có thẻ BHYT, cơ sở KBCB sử dụng chức năng “Thông tuyến khám chữa bệnh\Tra cứu thẻ tạm của trẻ em hoặc của người hiến tạng” trên Cổng tiếp nhận dữ liệu Hệ thống thông tin giám định BHYT của BHXH Việt Nam để tra cứu mã thẻ BHYT tạm thời.
- Trường hợp người bệnh không KBCB BHYT thì để trống trường thông tin này.
*Nguồn: 130*

### CHAN_DOAN_RV (Chuỗi, tối đa n)
Sửa đổi toàn bộ nội dung diễn giải:
Đối với việc ghi chẩn đoán ra viện để phục vụ việc tạo lập giấy chứng nhận nghỉ việc hưởng bảo hiểm xã hội thì thực hiện theo hướng dẫn tại Thông tư số 25/2025/TT-BYT của Bộ trưởng Bộ Y tế, trong đó:
- Nội dung chẩn đoán phải mô tả cụ thể về tình trạng sức khỏe, ghi tên bệnh hoặc mã bệnh.
- Trường hợp mắc bệnh cần chữa trị dài ngày thì ghi mã bệnh; trường hợp chưa có mã bệnh thì ghi đầy đủ tên bệnh. Việc ghi mã bệnh và tên bệnh thực hiện theo Phụ lục I ban hành kèm theo Thông tư số 25/2025/TT-BYT và cập nhật theo Thông tư số 06/2026/TT-BYT của Bộ trưởng Bộ Y tế;
- Trường hợp điều trị dưỡng thai: Ghi rõ cụm từ “dưỡng thai”.
*Nguồn: 3556*

### PP_DIEUTRI (Chuỗi, tối đa n)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi phương pháp điều trị cho người bệnh như nội khoa, ngoại khoa, xạ trị, hoá trị hoặc xạ trị + nội khoa
*Nguồn: 3556/3176*

### MA_DINH_CHI_THAI (Số, tối đa 1)
Ghi mã "1" là đình chỉ thai nghén, mã "0" là không đình chỉ thai nghén.
Trường hợp đình chỉ thai nghén bắt buộc nhập thông tin vào trường thông tin tuổi thai (TUOI_THAI) và trường thông tin nguyên nhân đình chỉ thai nghén (NGUYENNHAN_DINHCHI).
*Nguồn: 130*

### NGUYENNHAN_DINHCHI (Chuỗi, tối đa n)
Ghi nguyên nhân đình chỉ thai nghén.
Lưu ý: Bắt buộc ghi trường thông tin này khi MA_DINH_CHI_THAI là mã "1".
*Nguồn: 130*

### TUOI_THAI (Số, tối đa 2)
Ghi tuổi thai thực tế (theo tuần), trong đó tuổi thai luôn luôn lớn hơn hoặc bằng 1 và nhỏ hơn hoặc bằng tuổi 42 tuần tuổi.
Lưu ý: Bắt buộc ghi trường thông tin này khi MA_DINH_CHI_THAI = 1.
*Nguồn: 130*

### SO_NGAY_NGHI (Số, tối đa 3)
Ghi số ngày nghỉ căn cứ vào tình trạng sức khỏe của người bệnh.
Lưu ý: Việc quyết định số ngày nghỉ phải căn cứ vào tình trạng sức khỏe của người bệnh nhưng tối đa không quá 30 ngày cho một lần cấp giấy chứng nhận nghỉ việc hưởng bảo hiểm xã hội. Riêng trường hợp người bệnh điều trị bệnh lao theo chương trình chống lao quốc gia thì thời gian nghỉ tối đa không quá 180 ngày cho một lần cấp giấy chứng nhận nghỉ việc hưởng bảo hiểm xã hội. 
Trường hợp người lao động bị sẩy thai, phá thai, nạo, hút thai, thai chết lưu mà tuổi thai từ 13 tuần tuổi trở lên thì thời gian nghỉ tối đa theo quy định của Luật bảo hiểm xã hội nhưng không quá 50 ngày cho một lần cấp giấy chứng nhận nghỉ việc hưởng bảo hiểm xã hội.
*Nguồn: 130*

### TU_NGAY (Chuỗi, tối đa 8)
Ghi ngày bắt đầu hưởng chế độ, theo định dạng yyyymmdd và phải trùng khớp với ngày người bệnh đến khám.
*Nguồn: 130*

### DEN_NGAY (Chuỗi, tối đa 8)
Ghi ngày kết thúc hưởng chế độ, theo định dạng yyyymmdd
*Nguồn: 130*

### HO_TEN_CHA (Chuỗi, tối đa 255)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi họ và tên cha (bố) của người bệnh (nếu có) trong trường hợp người bệnh là trẻ em dưới 07 tuổi theo quy định tại Mẫu số 07 ban hành kèm theo Thông tư số 25/2025/TT-BYT của Bộ trưởng Bộ Y tế. Trường hợp không có cha (bố) thì để trống trường thông tin này.
*Nguồn: 3556*

### HO_TEN_ME (Chuỗi, tối đa 255)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi họ và tên mẹ của người bệnh (nếu có) trong trường hợp người bệnh là trẻ em dưới 07 tuổi theo quy định tại Mẫu số 07 ban hành kèm theo Thông tư số 25/2025/TT-BYT. Trường hợp không có mẹ thì để trống trường thông tin này.
*Nguồn: 3556*

### MA_TTDV (Chuỗi, tối đa 255)
Bổ sung nội dung diễn giải:
Trường hợp Thủ trưởng đơn vị hoặc người được ủy quyền không có GPHN thì ghi số căn cước công dân hoặc số định danh cá nhân.
*Nguồn: 3556*

### MA_BS (Chuỗi, tối đa 255)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi mã của Trưởng khoa hoặc Trưởng phòng hoặc Phó trưởng khoa hoặc Phó trưởng phòng hoặc Bác sỹ hành nghề KBCB ký tên theo quy định của Thủ trưởng cơ sở KBCB (mã hóa theo số GPHN).
Tăng kích thước tối đa 255 ký tự.
*Nguồn: 3556/3176*

### NGAY_CT (Chuỗi, tối đa 8)
Ghi ngày cấp chứng từ (Giấy chứng nhận nghỉ việc hưởng BHXH), theo định dạng yyyymmdd và phải trùng với ngày người lao động đến khám bệnh. Trường hợp đợt khám bệnh kéo dài từ 2 ngày trở lên thì ngày, tháng, năm cấp phải trùng với ngày cuối cùng của đợt người lao động đến khám bệnh và cần được chỉ định nghỉ ngoại trú.
*Nguồn: 130*

### MA_THE_TAM (Chuỗi, tối đa n)
Bổ sung nội dung diễn giải:
Tăng kích thước tối đa lên "n" ký tự
*Nguồn: 3556*

### MAU_SO (Chuỗi, tối đa 5)
Các cơ sở KBCB sử dụng chuỗi CT07 để xác định đây là Giấy nghỉ việc hưởng bảo hiểm xã hội. Mẫu số mặc định để trống không điền thì hệ thống tự điền CT07.
*Nguồn: 130*

### DU_PHONG (Chuỗi, tối đa n)
Bổ sung thêm trường dự phòng
*Nguồn: 3176*


## XML12 — Bảng 12. Chỉ tiêu dữ liệu giám định y khoa (Ban hành kèm theo Quyết định số /QĐ-BYT ngày / /2026 của Bộ trưởng Bộ Y tế)

### NGUOI_CHU_TRI (Chuỗi, tối đa 255)
Ghi họ và tên người chủ trì trong danh mục người chủ trì hội đồng giám định y khoa đã nhập trên Cổng tiếp nhận của cơ quan BHXH.
*Nguồn: 130*

### CHUC_VU (Số, tối đa 1)
Ghi chức vụ của người chủ trì, trong đó: mã "1": Chủ tịch; mã "2": Người ký thay chủ tịch.
*Nguồn: 130*

### NGAY_HOP (Chuỗi, tối đa 8)
Ghi ngày, tháng, năm họp hội đồng giám định y khoa, theo định dạng yyyymmdd
*Nguồn: 130*

### HO_TEN (Chuỗi, tối đa 255)
Ghi họ và tên người được giám định y khoa.
*Nguồn: 130*

### NGAY_SINH (Chuỗi, tối đa 8)
Ghi ngày, tháng, năm sinh của người được giám định y khoa, theo định dạng yyyymmdd
*Nguồn: 130*

### SO_CCCD (Chuỗi, tối đa n)
Sửa đổi toàn bộ nội dung diễn giải:
- Ghi số định danh cá nhân trên thẻ căn cước hoặc căn cước công dân hoặc giấy chứng nhận căn cước hoặc giấy khai sinh của người được giám định y khoa. 
- Trường hợp người được giám định y khoa là người nước ngoài thì ghi số hộ chiếu.
- Trường hợp bất khả kháng như trẻ sơ sinh hoặc người mất ý thức, tâm thần không thể lấy được thông tin số định danh cá nhân thì để trống.
- Thay đổi kích thước tối đa n ký tự
*Nguồn: 3556/3176*

### NGAY_CAP_CCCD (Chuỗi, tối đa 8)
Ghi ngày cấp chứng minh nhân dân hoặc thẻ căn cước công dân hoặc hộ chiếu của người được giám định y khoa, theo định dạng yyyymmdd
*Nguồn: 130*

### NOI_CAP_CCCD (Chuỗi, tối đa 1024)
Ghi nơi cấp chứng minh nhân dân hoặc thẻ căn cước công dân hoặc hộ chiếu của người được giám định y khoa.
*Nguồn: 130*

### DIA_CHI (Chuỗi, tối đa 1024)
Ghi địa chỉ nơi cư trú hiện tại của người được giám định y khoa.
Lưu ý: Ghi cụ thể số nhà hoặc Thôn/Xóm; phường/xã; quận, huyện/thị xã/TP thuộc tỉnh; tinh, thành phố trực thuộc trung ương.
*Nguồn: 130*

### MATINH_CU_TRU (Chuỗi, tối đa 3)
Sửa đổi toàn bộ nội dung diễn giải:
Mã đơn vị hành chính cấp tỉnh nơi người bệnh đang cư trú (thường trú hoặc tạm trú). Ghi theo quy định tại Phụ lục I Quyết định số 19/2025/QĐ-TTg ngày 30/6/2025 của Thủ tướng Chính phủ.
*Nguồn: 3556*

### MAHUYEN_CU_TRU (Chuỗi, tối đa 3)
Bổ sung nội dung diễn giải:
Để giá trị null
*Nguồn: 3556*

### MAXA_CU_TRU (Chuỗi, tối đa 5)
Sửa đổi toàn bộ nội dung diễn giải:
Mã đơn vị hành chính cấp xã nơi người bệnh đang cư trú (thường trú hoặc tạm trú). Ghi theo quy định tại Phụ lục II Quyết định số 19/2025/QĐ-TTg ngày 30/6/2025 của Thủ tướng Chính phủ.
*Nguồn: 3556*

### MA_BHXH (Chuỗi, tối đa n)
Bổ sung nội dung diễn giải:
Tăng kích thước tối đa lên "n" ký tự
*Nguồn: 3556*

### MA_THE_BHYT (Chuỗi, tối đa n)
Bổ sung nội dung diễn giải:
Tăng kích thước tối đa lên "n" ký tự
*Nguồn: 3556*

### NGHE_NGHIEP (Chuỗi, tối đa 100)
Ghi nghề nghiệp của người đề nghị khám giám định y khoa (nếu có).
*Nguồn: 130*

### DIEN_THOAI (Chuỗi, tối đa 15)
Ghi số điện thoại liên hệ của người đề nghị giám định y khoa
*Nguồn: 130*

### MA_DOI_TUONG (Chuỗi, tối đa 20)
Ghi mã đối tượng giám định (BB: Bệnh binh; BHXH1L: Hưởng BHXH 1 lần; BNN: Bệnh nghề nghiệp; CĐHH: Chất độc hóa học; KNLĐH: Nghỉ hưu trước tuổi; KNLĐT: Tuất; NKT: Người khuyết tật; NVQS: Khám tuyển nghĩa vụ quân sự; TB: Thương binh; TH: Giám định tổng hợp; TNLĐ: Tai nạn lao động).
Ghi chú: Trường hợp một đối tượng mà có từ hai mã đối tượng trở lên thì liệt kê các mã đối tượng, giữa các mã đối tượng cách nhau bằng dấu chấm phẩy ";".
*Nguồn: 130*

### KHAM_GIAM_DINH (Số, tối đa 1)
Ghi mã khám giám định, trong đó:
- Mã "1": Khám giám định lần đầu;
- Mã "2": Khám giám định lại;
- Mã "3": Khám giám định tái phát;
- Mã "4": Khám phúc quyết (vượt khả năng chuyên môn, hoặc đối tượng không đồng ý, hoặc theo đề nghị của Cục Quản lý KCB/Cục Người có công/BHXH);
- Mã "5": Khám phúc quyết lần cuối;
- Mã "6": Khám bổ sung;
- Mã "7": Khám vết thương còn sót;
- Mã "8": Giám định tổng hợp.
*Nguồn: 130*

### SO_BIEN_BAN (Chuỗi, tối đa 200)
Ghi số thứ tự trong biên bản họp hội đồng giám định y khoa.
*Nguồn: 130*

### TYLE_TTCT_CU (Số, tối đa 3)
Ghi tỷ lệ (%) tổn thương cơ thể do thương tật, bệnh tật, bệnh nghề nghiệp của lần giám định trước (lần gần nhất) theo kết luận của Hội đồng giám định y khoa.
Ghi chú: Trường thông tin này để trống nếu không có tỷ lệ tổn thương cơ thể của lần giám định trước (lần gần nhất).
*Nguồn: 130*

### DANG_HUONG_CHE_DO (Chuỗi, tối đa 10)
- Đổi kiểu dữ liệu thành chuỗi
- Tăng kích thước tối đa lên 10 ký tự
*Nguồn: 3176*

### NGAY_CHUNG_TU (Chuỗi, tối đa 8)
Ghi ngày chứng từ (ngày họp Hội đồng giám định y khoa), theo định dạng yyyymmdd
*Nguồn: 130*

### SO_GIAY_GIOI_THIEU (Chuỗi, tối đa 200)
Ghi số giấy giới thiệu.
*Nguồn: 130*

### NGAY_DE_NGHI (Chuỗi, tối đa 8)
Ghi ngày đề nghị, theo định dạng yyyymmdd
*Nguồn: 130*

### MA_DONVI (Chuỗi, tối đa 200)
Ghi mã cơ quan, đơn vị quản lý hoặc cơ quan, đơn vị giới thiệu đối tượng khám giám định y khoa.
*Nguồn: 130*

### GIOI_THIEU_CUA (Chuỗi, tối đa 1024)
Ghi tên đầy đủ của cơ quan, đơn vị quản lý hoặc cơ quan, đơn vị giới thiệu đối tượng khám giám định y khoa.
*Nguồn: 130*

### KET_QUA_KHAM (Chuỗi, tối đa n)
Ghi kết quả khám của Hội đồng Giám định y khoa (được thể hiện trong Biên bản giám định y khoa).
*Nguồn: 130*

### SO_VAN_BAN_CAN_CU (Chuỗi, tối đa 200)
Ghi số văn bản (Ghi đầy đủ số và ký tự của văn bản) làm căn cứ khám giám định y khoa phù hợp với đối tượng giám định (Ví dụ: Thông tư 34/2012/TTLT-BYT-BLĐTBXH; Thông tư 28/2013/TTLT-BYT-BLDTBXH; Thông tư 20/2016/TTLT-BYT-BLĐTBXH; Thông tư 52/2017/TT-BYT; Thông tư 56/2017/TT-BYT; Thông tư 01/2019/TT-BLĐTBXH; Thông tư 45/2014/TTLT-BYT-BLĐTBXH; Nghị định 28/2012/NĐ-CP;...). 
Nếu có nhiều văn bản làm căn cứ giám định, kết luận thì ghi đầy đủ các số hiệu văn bản, giữa các số hiệu văn bản phân cách bằng dấu chấm phẩy “;”.
*Nguồn: 130*

### TYLE_TTCT_MOI (Số, tối đa 3)
Ghi tỷ lệ (%) tổn thương cơ thể do thương tật, bệnh tật, bệnh nghề nghiệp của lần giám định này theo kết luận của Hội đồng giám định y khoa.
*Nguồn: 130*

### TONG_TYLE_TTCT (Số, tối đa 3)
Ghi tổng tỷ lệ tổn thương cơ thể, do thương tật, bệnh tật, bệnh nghề nghiệp (nếu có) theo kết luận của Hội đồng giám định y khoa.
Lưu ý: chỉ ghi trường thông tin này trong trường hợp khám giám định tổng hợp, khám bổ sung, khám vết thương còn sót.
*Nguồn: 130*

### DANG_KHUYETTAT (Số, tối đa 1)
Ghi mã dạng khuyết tật theo quy định về dạng khuyết tật tại Mẫu số 01 ban hành kèm theo Thông tư số 01/2019/TT-BLĐTBXH ngày 02/01/2019 của Bộ Lao động - Thương binh - Xã hội, trong đó:
- Mã "1": Khuyết tật vận động; 
- Mã "2": Khuyết tật nghe, nói; 
- Mã "3": Khuyết tật nhìn; 
- Mã "4": Khuyết tật thần kinh, tâm thần; 
- Mã "5": Khuyết tật trí tuệ; 
- Mã "6": Khuyết tật khác. 
Trường thông tin này chỉ ghi trong trường hợp khám giám định người khuyết tật.
*Nguồn: 130*

### MUC_DO_KHUYETTAT (Số, tối đa 1)
Ghi mã mức độ khuyết tật theo quy định về mức độ khuyết tật tại Mẫu số 01 ban hành kèm theo Thông tư số 01/2019/TT-BLĐTBXH ngày 02/01/2019 của Bộ Lao động - Thương Binh - Xã hội, trong đó: 
- Mã "1": Thực hiện được; 
- Mã "2": Thực hiện được nhưng cần trợ giúp; 
- Mã "3": Không thực hiện được; 
- Mã "4: Không xác định được.
Trường thông tin này chỉ ghi trong trường hợp khám giám định người khuyết tật.
*Nguồn: 130*

### DE_NGHI (Chuỗi, tối đa n)
Ghi nội dung đề nghị.
*Nguồn: 130*

### DUOC_XACDINH (Chuỗi, tối đa n)
Ghi ghi chú được xác định, ghi đầy đủ nội dung theo quy định tại khoản 2 Điều 4 Thông tư số 56/2017/TT-BYT: Đối với các trường hợp không tự kiểm soát hoặc không tự thực hiện được các hoạt động đi lại, mặc quần áo, vệ sinh cá nhân và những việc khác phục vụ nhu cầu sinh hoạt cá nhân hằng ngày mà cần có người theo dõi, trợ giúp, chăm sóc hoàn toàn.
*Nguồn: 130*

### DU_PHONG (Chuỗi, tối đa n)
Trường dữ liệu dự phòng khi cần.
*Nguồn: 130*


## XML13 — Bảng 13. Chỉ tiêu dữ liệu phiếu chuyển cơ sở khám bệnh, chữa bệnh bảo hiểm y tế (Ban hành kèm theo Quyết định số /QĐ-BYT ngày / /2026 của Bộ trưởng Bộ Y tế)

### MA_LK (Chuỗi, tối đa 100)
Là mã đợt điều trị duy nhất (dùng để liên kết giữa Bảng chỉ tiêu tổng hợp khám bệnh, chữa bệnh (bảng XML 1) và các bảng còn lại ban hành kèm theo Quyết định này trong một lần khám bệnh, chữa bệnh (PRIMARY KEY)).
*Nguồn: 130*

### SO_HOSO (Chuỗi, tối đa 50)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi số hồ sơ Phiếu chuyển cơ sở KBCB do cơ sở KBCB quy định theo mẫu tại Phụ lục VI ban hành kèm theo Thông tư số 01/2025/TT-BYT của Bộ trưởng Bộ Y tế
*Nguồn: 3556/3176*

### SO_CHUYENTUYEN (Chuỗi, tối đa 50)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi số của sổ chuyển cơ sở KBCB do cơ sở KBCB quy định theo mẫu tại Phụ lục VI ban hành kèm theo Thông tư số 01/2025/TT-BYT của Bộ trưởng Bộ Y tế
*Nguồn: 3556/3176*

### GIAY_CHUYEN_TUYEN (Chuỗi, tối đa 50)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi số Phiếu chuyển cơ sở KBCB do cơ sở KBCB cấp theo mẫu tại Phụ lục VI ban hành kèm theo Thông tư số 01/2025/TT-BYT của Bộ trưởng Bộ Y tế
*Nguồn: 3556/3176*

### MA_CSKCB (Chuỗi, tối đa 5)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi mã cơ sở KBCB nơi cấp giấy chuyển tuyến/giấy chuyển cơ sở KBCB
*Nguồn: 3176*

### MA_NOI_DI (Chuỗi, tối đa 100)
Sửa đổi tên trường: 
MA_CSKCB_DI
Ghi tương tự hướng dẫn tại trường MA_NOI_DI tại Bảng 1, trường hợp người bệnh được chuyển từ nhiều cơ sở KCB đến thì ghi lần lượt mã của từng cơ sở KCB, cách nhau bằng dấu chấm phẩy (;). Tăng kích thước tối đa lên 100 ký tự.
*Nguồn: 3176*

### MA_NOI_DEN (Chuỗi, tối đa 5)
Sửa đổi toàn bộ nội dung diễn giải:
Đổi tên trường: MA_CSKCB_DEN. Ghi theo hướng dẫn trường MA_NOI_DEN tại Bảng 1
*Nguồn: 3176*

### HO_TEN (Chuỗi, tối đa 255)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi họ và tên của người bệnh được chuyển tuyến/chuyển cơ sở KBCB
*Nguồn: 3176*

### NGAY_SINH (Chuỗi, tối đa 12)
Sử dụng thông tin tại trường NGAY_SINH trong Bảng 1 ban hành kèm theo Quyết định này
*Nguồn: 130*

### GIOI_TINH (Số, tối đa 1)
Sử dụng thông tin tại trường GIOI_TINH trong Bảng 1 ban hành kèm theo Quyết định này
*Nguồn: 130*

### MA_QUOCTICH (Chuỗi, tối đa 3)
Sử dụng thông tin tại trường MA_QUOCTICH trong Bảng 1 ban hành kèm theo Quyết định này
*Nguồn: 130*

### MA_DANTOC (Chuỗi, tối đa 2)
Sử dụng thông tin tại trường MA_DANTOC trong Bảng 1 ban hành kèm theo Quyết định này
*Nguồn: 130*

### MA_NGHE_NGHIEP (Chuỗi, tối đa 5)
Sử dụng thông tin tại trường MA_NGHE_NGHIEP trong Bảng 1 ban hành kèm theo Quyết định này
*Nguồn: 130*

### DIA_CHI (Chuỗi, tối đa 1024)
Sử dụng thông tin tại trường DIA_CHI trong Bảng 1 ban hành kèm theo Quyết định này
*Nguồn: 130*

### MA_THE_BHYT (Chuỗi, tối đa n)
Sử dụng thông tin tại trường MA_THE_BHYT trong Bảng 1 ban hành kèm theo Quyết định này
*Nguồn: 130*

### GT_THE_DEN (Chuỗi, tối đa n)
Sử dụng thông tin tại trường GT_THE_DEN trong Bảng 1 ban hành kèm theo Quyết định này
*Nguồn: 130*

### NGAY_VAO (Chuỗi, tối đa 100)
Sử dụng thông tin tại trường NGAY_VAO trong Bảng 1 ban hành kèm theo Quyết định này
*Nguồn: 130*

### NGAY_VAO_NOI_TRU (Chuỗi, tối đa 12)
Sử dụng thông tin tại trường NGAY_VAO_NOI_TRU trong Bảng 1 ban hành kèm theo Quyết định này
*Nguồn: 130*

### NGAY_RA (Chuỗi, tối đa 100)
Sử dụng thông tin tại trường NGAY_RA trong Bảng 1 ban hành kèm theo Quyết định này
*Nguồn: 130*

### DAU_HIEU_LS (Chuỗi, tối đa n)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi các dấu hiệu lâm sàng của người bệnh khi chuyển tuyến/chuyển cơ sở KBCB
*Nguồn: 3176*

### CHAN_DOAN_RV (Chuỗi, tối đa n)
Sử dụng thông tin tại trường CHAN_DOAN_RV trong Bảng 1 ban hành kèm theo Quyết định này
*Nguồn: 130*

### QT_BENHLY (Chuỗi, tối đa n)
Ghi quá trình bệnh lý và diễn biến lâm sàng.
*Nguồn: 130*

### TOMTAT_KQ (Chuỗi, tối đa n)
Ghi tóm tắt kết quả xét nghiệm, cận lâm sàng có giá trị chẩn đoán.
*Nguồn: 130*

### PP_DIEUTRI (Chuỗi, tối đa n)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi phương pháp, thủ thuật, kỹ thuật, thuốc đã sử dụng trong điều trị cho người bệnh
*Nguồn: 3176*

### MA_BENH_CHINH (Chuỗi, tối đa 7)
Sử dụng thông tin tại trường MA_BENH_CHINH trong Bảng 1 ban hành kèm theo Quyết định này
*Nguồn: 130*

### MA_BENH_KT (Chuỗi, tối đa 100)
Sử dụng thông tin tại trường MA_BENH_KT trong Bảng 1 ban hành kèm theo Quyết định này
*Nguồn: 130*

### MA_BENH_YHCT (Chuỗi, tối đa 255)
Sử dụng thông tin tại trường MA_BENH_YHCT trong Bảng 1 ban hành kèm theo Quyết định này
*Nguồn: 130*

### TINH_TRANG_CT (Chuỗi, tối đa n)
Sửa đổi tên trường: TINH_TRANG_CT 
Ghi tình trạng người bệnh tại thời điểm chuyển tuyến/chuyển cơ sở KBCB.
*Nguồn: 3176*

### MA_LOAI_RV (Số, tối đa 1)
Sử dụng thông tin tại trường MA_LOAI_RV trong Bảng 1 ban hành kèm theo Quyết định này
*Nguồn: 130*

### MA_LYDO_CT (Số, tối đa 1)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi mã lý do chuyển tuyến/chuyển cơ sở KBCB. Ghi mã 1 trong trường hợp đủ điều kiện chuyển tuyến/chuyển cơ sở KBCB phù hợp với quy định chuyển tuyến/chuyển cơ sở KBCB; Ghi mã 2 trong trường hợp đủ điều kiện chuyển tuyến/chuyển cơ sở KBCB do không phù hợp với khả năng đáp ứng của cơ sở KBCB; Ghi mã 3 trong trường hợp chuyển tuyến/chuyển cơ sở KBCB theo yêu cầu của người bệnh hoặc người đại diện hợp pháp của người bệnh.
*Nguồn: 3176*

### HUONG_DIEU_TRI (Chuỗi, tối đa n)
Ghi hướng điều trị sắp tới cho người bệnh.
*Nguồn: 130*

### PHUONGTIEN_VC (Chuỗi, tối đa 255)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi phương tiện vận chuyển người bệnh khi thực hiện chuyển tuyến/chuyển cơ sở KBCB
*Nguồn: 3176*

### HOTEN_NGUOI_HT (Chuỗi, tối đa 255)
Ghi họ và tên người hộ tống người bệnh (nếu có).
*Nguồn: 130*

### CHUCDANH_NGUOI_HT (Chuỗi, tối đa 255)
Ghi chức danh, trình độ chuyên môn người hộ tống người bệnh (nếu có).
*Nguồn: 130*

### MA_BAC_SI (Chuỗi, tối đa 255)
Để giá trị null
*Nguồn: 3556/3176*

### MA_TTDV (Chuỗi, tối đa 255)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi mã của người đứng đầu cơ sở KBCB hoặc người được người đứng đầu cơ sở KBCB ủy quyền được ký giấy chuyển tuyến KBCB BHYT/chuyển cơ sở KBCB (mã hoá theo số GPHN). Trường hợp không có GPHN thì ghi số căn cước công dân hoặc số định danh cá nhân.
Đổi kiểu dữ liệu thành chuỗi và tăng kích thước tối đa 255 ký tự.
*Nguồn: 3176*

### DU_PHONG (Chuỗi, tối đa n)
Bổ sung:
Ghi dữ liệu chữ ký số của cơ sở KBCB.
*Nguồn: 3176*


## XML14 — Bảng 14. Chỉ tiêu dữ liệu giấy hẹn khám lại (Ban hành kèm theo Quyết định số /QĐ-BYT ngày / /2026 của Bộ trưởng Bộ Y tế)

### MA_LK (Chuỗi, tối đa 100)
Là mã đợt điều trị duy nhất (dùng để liên kết giữa Bảng chỉ tiêu tổng hợp khám bệnh, chữa bệnh (bảng XML 1) và các bảng còn lại ban hành kèm theo Quyết định này trong một lần khám bệnh, chữa bệnh (PRIMARY KEY)).
*Nguồn: 130*

### SO_GIAYHEN_KL (Chuỗi, tối đa 50)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi số Phiếu hẹn khám lại do cơ sở KBCB cấp theo mẫu tại Phụ lục V ban hành kèm theo Thông tư số 01/2025/TT-BYT của Bộ trưởng Bộ Y tế
*Nguồn: 3556/3176*

### MA_CSKCB (Chuỗi, tối đa 5)
Ghi mã cơ sở KBCB nơi cấp giấy hẹn khám lại.
*Nguồn: 130*

### HO_TEN (Chuỗi, tối đa 255)
Ghi họ và tên của người bệnh được cấp giấy hẹn khám lại.
*Nguồn: 130*

### NGAY_SINH (Chuỗi, tối đa 12)
Sử dụng thông tin tại trường NGAY_SINH trong Bảng 1 ban hành kèm theo Quyết định này
*Nguồn: 130*

### GIOI_TINH (Số, tối đa 1)
Sử dụng thông tin tại trường GIOI_TINH trong Bảng 1 ban hành kèm theo Quyết định này
*Nguồn: 130*

### DIA_CHI (Chuỗi, tối đa 1024)
Sử dụng thông tin tại trường DIA_CHI trong Bảng 1 ban hành kèm theo Quyết định này
*Nguồn: 130*

### MA_THE_BHYT (Chuỗi, tối đa n)
Sử dụng thông tin tại trường MA_THE_BHYT trong Bảng 1 ban hành kèm theo Quyết định này
*Nguồn: 130*

### GT_THE_DEN (Chuỗi, tối đa n)
Sử dụng thông tin tại trường GT_THE_DEN trong Bảng 1 ban hành kèm theo Quyết định này
*Nguồn: 130*

### NGAY_VAO (Chuỗi, tối đa 12)
Sử dụng thông tin tại trường NGAY_VAO trong Bảng 1 ban hành kèm theo Quyết định này
*Nguồn: 130*

### NGAY_VAO_NOI_TRU (Chuỗi, tối đa 12)
Sử dụng thông tin tại trường NGAY_VAO_NOI_TRU trong Bảng 1 ban hành kèm theo Quyết định này
*Nguồn: 130*

### NGAY_RA (Chuỗi, tối đa 12)
Sử dụng thông tin tại trường NGAY_RA trong Bảng 1 ban hành kèm theo Quyết định này
*Nguồn: 130*

### NGAY_HEN_KL (Chuỗi, tối đa 200)
Sửa đổi toàn bộ nội dung diễn giải: 
- Ghi thời điểm người bệnh được hẹn khám lại, gồm 12 ký tự theo định dạng yyyymmddHHMM. Trường hợp không xác định được giờ phút cụ thể thì ghi 0000. Trường hợp có nhiều hơn 1 ngày hẹn tái khám thì ghi các ngày cách nhau bằng dấu ";"
- Tăng kích thước tối đa lên 200
*Nguồn: 3556/3176*

### CHAN_DOAN_RV (Chuỗi, tối đa n)
Sử dụng thông tin tại trường CHAN_DOAN_RV trong Bảng 1 ban hành kèm theo Quyết định này
*Nguồn: 130*

### MA_BENH_CHINH (Chuỗi, tối đa 7)
Sử dụng thông tin tại trường MA_BENH_CHINH trong Bảng 1 ban hành kèm theo Quyết định này
*Nguồn: 130*

### MA_BENH_KT (Chuỗi, tối đa 100)
Sử dụng thông tin tại trường MA_BENH_KT trong Bảng 1 ban hành kèm theo Quyết định này
*Nguồn: 130*

### MA_BENH_YHCT (Chuỗi, tối đa 255)
Sử dụng thông tin tại trường MA_BENH_YHCT trong Bảng 1 ban hành kèm theo Quyết định này
*Nguồn: 130*

### MA_DOITUONG_KCB (Chuỗi, tối đa 50)
Sửa đổi toàn bộ nội dung diễn giải:
- Ghi mã đối tượng đến KBCB theo Bộ mã DMDC do Bộ trưởng Bộ Y tế ban hành;
- Tăng kích thước tối đa lên 50 ký tự, trường hợp có nhiều mã đối tượng đến KBCB thì ghi đầy đủ các mã đối tượng đến KBCB, phân cách bằng dấu chấm phẩy “;”.
*Nguồn: 3556/3176*

### MA_BAC_SI (Chuỗi, tối đa 255)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi mã người hành nghề chỉ định người bệnh khám lại (mã hóa theo số GPHN)
Lưu ý: Trường hợp người hành nghề được huy động, điều động tham gia phòng, chống dịch hoặc thiên tai, thảm họa tại cơ sở KBCB khác, mã hoá theo nguyên tắc: MA_BAC_SI.HD.XXXXX, trong đó MA_BAC_SI ghi theo số GPHN của người hành nghề được điều động, XXXXX là mã cơ sở KCB nơi cử người hành nghề đi; trường hợp người hành nghề không đăng ký hành nghề nhưng được huy động thì XXXXX ghi 2 ký tự đầu là mã tỉnh nơi ra quyết định huy động, 3 ký tự sau ghi XXX.
*Nguồn: 3176*

### MA_TTDV (Chuỗi, tối đa 255)
Để giá trị null
*Nguồn: 3556/3176*

### NGAY_CT (Chuỗi, tối đa 8)
Ghi ngày cấp giấy hẹn khám lại, theo định dạng yyyymmdd
*Nguồn: 130*

### DU_PHONG (Chuỗi, tối đa n)
Bổ sung:
Ghi dữ liệu chữ ký số của cơ sở KBCB.
*Nguồn: 3176*


## XML15 — Bảng 15. Chỉ tiêu thông tin quản lý điều trị bệnh lao (Ban hành kèm theo Quyết định số /QĐ-BYT ngày / /2026 của Bộ trưởng Bộ Y tế)

### MA_LK (Chuỗi, tối đa 100)
Là mã đợt điều trị duy nhất (dùng để liên kết giữa Bảng chỉ tiêu tổng hợp khám bệnh, chữa bệnh (bảng XML 1) và các bảng còn lại ban hành kèm theo Quyết định này trong một lần khám bệnh, chữa bệnh (PRIMARY KEY)).
*Nguồn: 130*

### STT (Số, tối đa 10)
Là số thứ tự tăng từ 1 đến hết trong một lần gửi dữ liệu.
*Nguồn: 130*

### MA_BN (Chuỗi, tối đa 100)
Là mã người bệnh theo quy định của cơ sở KBCB
*Nguồn: 130*

### HO_TEN (Chuỗi, tối đa 255)
Là họ và tên của người bệnh.
- Lưu ý: Trường hợp trẻ sau khi sinh ra được hưởng quyền lợi BHYT theo quy định của Luật BHYT nhưng chưa được cơ quan BHXH cấp thẻ BHYT do chưa làm thủ tục cấp giấy khai sinh thì cơ sở KBCB thực hiện ghi họ và tên của trẻ theo quy định tại điểm b khoản 1 Điều 10 Thông tư số 30/2020/TT-BYT ngày 31 tháng 12 năm 2020 của Bộ trưởng Bộ Y tế quy định chi tiết và hướng dẫn biện pháp thi hành một số điều của Nghị định số 146/2018/NĐ-CP ngày 17/10/2018 của Chính phủ quy định chi tiết và hướng dẫn biện pháp thi hành một số điều của Luật BHYT, cụ thể:
+ Nếu trẻ sơ sinh có mẹ hoặc cha (bố): ghi theo họ và tên của mẹ hoặc của cha (bố);
+ Nếu trẻ sơ sinh không có mẹ hoặc cha (bố) nhưng có người giám hộ: ghi theo họ và tên của người giám hộ;
+ Nếu trẻ sơ sinh không có người nhận hoặc bỏ rơi tại cơ sở KBCB: ghi tên cơ sở KBCB nơi đang thực hiện việc điều trị cho trẻ.
*Nguồn: 130*

### SO_CCCD (Chuỗi, tối đa n)
Sửa đổi toàn bộ nội dung diễn giải:
- Ghi số căn cước công dân hoặc số định danh cá nhân trên thẻ căn cước hoặc giấy chứng nhận căn cước hoặc giấy khai sinh của người bệnh. 
- Trường hợp người bệnh là người nước ngoài thì ghi số hộ chiếu.
- Trường hợp bất khả kháng như trẻ sơ sinh hoặc người bệnh mất ý thức, tâm thần không thể lấy được thông tin số định danh cá nhân của người bệnh thì để trống.
- Thay đổi kích thước tối đa n ký tự
*Nguồn: 3176*

### PHANLOAI_LAO_VITRI (Số, tối đa 1)
Ghi mã phân loại Bệnh nhân lao theo vị trí giải phẫu
 + Mã "1": Lao phổi 
 + Mã "2": Lao ngoài phổi
*Nguồn: 130*

### PHANLOAI_LAO_TS (Số, tối đa 1)
Ghi mã phân loại Bệnh nhân lao theo tiền sử điều trị
 + Mã "1": Lao mới 
 + Mã "2": Tái phát
 + Mã "3": Thất bại
 + Mã "4": Điều trị lại sau bỏ trị
 + Mã "5": Điều trị lại khác
 + Mã "6": Không rõ tiền sử điều trị
*Nguồn: 130*

### PHANLOAI_LAO_HIV (Số, tối đa 1)
Ghi mã phân loại bệnh nhân lao theo tình trạng nhiễm HIV
 - Mã "1": Lao/HIV (+)
 - Mã "2": Lao/HIV (-)
 - Mã "3": BN lao không rõ tình trạng HIV
*Nguồn: 130*

### PHANLOAI_LAO_VK (Số, tối đa 1)
Ghi mã phân loại Bệnh nhân lao theo bằng chứng vi khuẩn học
 + Mã "1": Lao có bằng chứng vi khuẩn học
 + Mã "2": Lao không có bằng chứng vi khuẩn học
*Nguồn: 130*

### PHANLOAI_LAO_KT (Số, tối đa 1)
Ghi mã phân loại BN lao theo tình trạng kháng thuốc
 - Mã "1": Lao kháng đơn thuốc
 - Mã "2": Lao kháng nhiều thuốc
 - Mã "3": Lao đa kháng thuốc
 - Mã "4": Lao kháng Rifampicin-Lao kháng R 
 - Mã "5": Lao tiền siêu kháng
 - Mã "6": Lao siêu kháng thuốc
*Nguồn: 130*

### LOAI_DTRI_LAO (Số, tối đa 1)
Ghi mã loại điều trị lao, trong đó:
 - Mã "0": Không điều trị lao
 - Mã "1": Điều trị lao tiềm ẩn
 - Mã "2": Điều trị lao nhạy cảm thuốc
 - Mã "3": Điều trị lao kháng thuốc
*Nguồn: 130*

### NGAYBD_DTRI_LAO (Chuỗi, tối đa 8)
Ghi thời điểm bắt đầu điều trị bệnh lao hoặc lao tiềm ẩn tại cơ sở KBCB, định dạng yyyymmdd.
*Nguồn: 130*

### PHACDO_DTRI_LAO (Số, tối đa 2)
Sửa đổi toàn bộ nội dung diễn giải:
Ghi mã phác đồ điều trị lao
 1. Lao nhạy cảm thuốc:
 + Mã "1": Phác đồ A1: 2HRZE/4RHE (phác đồ 06 tháng – điều trị lao cho người lớn)
 + Mã "2": Phác đồ A2: 2HRZE/4RH (phác đồ 06 tháng – điều trị lao cho trẻ em )
 + Mã "3": Phác đồ A1a: 2HPMZ/2HPM (phác đồ 4 tháng – điều trị lao cho người từ 12 tuổi trở lên) 
 + Mã "4": Phác đồ A2a: 2HRZE/2RH (phác đồ 4 tháng – điều trị lao cho trẻ em từ 3 tháng đến 16 tuổi) 
 + Mã "5": Phác đồ B1: 2HRZE/10RHE (phác đồ 12 tháng - điều trị lao cho người lớn)
 + Mã "6": Phác đồ B2: 2HRZE/10RH (phác đồ 12 tháng – điều trị lao cho trẻ em)
 + Mã "7": Phác đồ B2a: 6HRZEto (phác đồ 6 tháng – điều trị lao hệ thần kinh trung ương cho người từ 0 đến 19 tuổi)
 + Mã "8": Phác đồ cá thể 
 2. Lao Kháng thuốc
 + Mã "9": Phác đồ C1a: 4 Bdq[6]-Lfx(Mfx)-Pto-E-Z-Hh-Cfz / 5 Lfx-Cfz-Z-E ​(người lớn)
 + Mã "10": Phác đồ C1b: 4-6Bdq[6]-Lfx-Pto-E[2]-Z-Hh-Cfz / 5 Lfx-Cfz-Z (trẻ em)
 + Mã "11": Phác đồ C2a: 4-6 Bdq[6]- Lfx- Lzd [2]- E -Z-Hh- Cfz/ 5 Lfx/Mfx-Cfz-Z-E (người lớn)
+ Mã "12": Phác đồ C2b: 4-6Bdq[6]-Lfx-Lzd[2]-E[2]-Z-Hh-Cfz / 5 Lfx-Cfz-Z (trẻ em)
+ Mã "13": Phác đồ C3: 9-11 Bdq[6]-Lfx-Lzd-Cfz-(Z)
 + Mã "14": Phác đồ BPaL-M: 6 Bdq Pa Lzd Mfx​
 + Mã "15": Phác đồ BPaL: 6-9 Bdq Pa Lzd
 + Mã "16": Phác đồ D1: 20 Bdq [6] Lfx Lzd Cfz + 1 thuốc nhóm C
 + Mã "17": Phác đồ D2: 20 Lfx Lzd Cfz Cs +1 thuốc nhóm C 
 + Mã "18": Phác đồ E: Bdq Lzd Cfz Cs +1 thuốc nhóm C ​hoặc thành phần được xác định bởi hội đồng Lâm sàng
 + Mã "19": Phác đồ cá thể khác
 3. Lao tiềm ẩn
 + Mã "20": Phác đồ 6H/9H 
 + Mã "21": Phác đồ 3RH
 + Mã "22": Phác đồ 3HP
 + Mã "23": Phác đồ 1HP
 + Mã "24": Phác đồ 4R
 +Mã "25": Phác đồ 6L
+ Mã "26": Phác đồ INH
+ Mã "27": Phác đồ khác
*Nguồn: 3176*

### NGAYKT_DTRI_LAO (Chuỗi, tối đa 8)
Ghi thời điểm kết thúc điều trị bệnh lao hoặc lao tiềm ẩn tại cơ sở KBCB, định dạng yyyymmdd. 
Trường hợp chưa kết thúc điều trị thì để trống trường thông tin này.
*Nguồn: 130*

### KET_QUA_DTRI_LAO (Số, tối đa 1)
Ghi mã đánh giá kết quả điều trị, trong đó:
 - Mã "1": Khỏi: người bệnh lao phổi có bằng chứng vi khuẩn học tại thời điểm bắt đầu điều trị, có kết quả xét nghiệm đờm trực tiếp hoặc nuôi cấy âm tính tháng cuối của quá trình điều trị và ít nhất 1 lần trước đó.
 - Mã "2":Hoàn thành điều trị: người bệnh lao hoàn thành liệu trình điều trị, không có bằng chứng thất bại, nhưng cũng không có xét nghiệm đờm trực tiếp hoặc nuôi cấy âm tính vào tháng cuối của quá trình điều trị và ít nhất 1 lần trước đó, bất kể không làm xét nghiệm hay không có kết quả xét nghiệm.
 - Mã "3":Thất bại: người bệnh lao có kết quả xét nghiệm đờm trực tiếp hoặc nuôi cấy dương tính từ tháng thứ 5 trở đi của quá trình điều trị.
 - Mã "4":Chết: người bệnh lao chết do bất cứ nguyên nhân gì trước hoặc trong quá trình điều trị lao.
 - Mã "5":Không theo dõi được (bỏ): người bệnh lao ngừng điều trị liên tục từ 2 tháng trở lên.
 - Mã "6":Không đánh giá: người bệnh lao không được đánh giá kết quả điều trị. Bao gồm các trường hợp chuyển tới đơn vị điều trị khác và không có phản hồi kết quả điều trị, cũng như các trường hợp đơn vị báo cáo không biết kết quả điều trị của bệnh nhân.
*Nguồn: 130*

### MA_CSKCB (Chuỗi, tối đa 5)
Ghi mã cơ sở KBCB nơi người bệnh đến khám bệnh, điều trị do cơ quan có thẩm quyền cấp.
*Nguồn: 130*

### NGAYKD_HIV (Chuỗi, tối đa 8)
Ghi thời điểm khẳng định HIV của người nhiễm HIV, định dạng yyyymmdd.
Trường hợp điều trị phơi nhiễm thì để trống trường thông tin này.
*Nguồn: 130*

### BDDT_ARV (Chuỗi, tối đa 8)
Ghi thời điểm đầu tiên người bệnh nhận thuốc ARV trong chương trình chăm sóc và điều trị được ghi trong hồ sơ bệnh án của người bệnh; định dạng yyyymmdd.
*Nguồn: 130*

### NGAY_BAT_DAU_DT_CTX (Chuỗi, tối đa 8)
Ghi thời điểm bắt đầu điều trị Cotrimoxazol (CTX), định dạng yyyymmdd.
*Nguồn: 130*

### DU_PHONG (Chuỗi, tối đa n)
Bổ sung nội dung diễn giải:
Ghi dữ liệu chữ ký số của cơ sở KBCB.
*Nguồn: 3176*
