# Thuốc có điều kiện thanh toán theo nhóm bệnh (TT 20/2022 và thuốc YHCT): quy tắc DRUG_INDIC_TT20_ICD

Nguồn: bảng "Thuốc có điều kiện thanh toán" trong file "Cài cảnh báo thuốc và ICD 10 - Thanh toán BHYT.xlsx" (Drive BHYT_EXCEL) cho nhóm ICD, ghi chú Phụ lục I TT 20/2022/TT-BYT (bản trích đã đối chiếu PDF gốc) cho chữ điều kiện. Sinh bằng `node scripts/gen-bhyt-drug-tt20-icd.mjs`.

Cách kiểm: dòng thuốc được nhận theo hoạt chất trong danh mục thuốc của cơ sở (mã thuốc, mã HIS), không có thì theo tên. Ca không có mã ICD nào trong nhóm thì cảnh báo, không tính tiền. Thuốc đã có quy tắc chỉ định viết riêng thì không báo lại.

## Đưa vào quy tắc (83 STT)

| STT | TT 20 STT | Hoạt chất | Nhóm ICD |
|---|---|---|---|
| 1 | 40 | Fentanyl | C00.-–C97.- |
| 2 | 55 | Oxycodone | C00.-–C97.- |
| 3 | 79 | Diacerein | M16.- HOẶC M17.- |
| 4 | 80 | Glucosamin | M17.- |
| 5 | 82 | Alendronat | M80.- HOẶC M81.- |
| 6 | 83 | Alendronat natri + cholecalciferol (Vitamin D3) | M80.- HOẶC M81.- |
| 7 | 84 | Alpha chymotrypsin | S00.-–T14.- HOẶC T20.-–T32.-) |
| 8 | 85 | Calcitonin | M80.- + Z74.0 HOẶC M88.- HOẶC (E83.5 + C00.-–C97.-) |
| 9 | 93 | Zoledronic acid | (C00.-–C97.- + C79.5) HOẶC M80.-/M81.- |
| 10 | 126 | Glutathion | (C00.-–C97.- + Z92.3) HOẶC (C00.-–C97.- + Z51.1) |
| 11 | 132 | Natri nitrit | T65.0 |
| 12 | 142 | Silibinin | T62.0 |
| 13 | 143 | Succimer | T56.0 |
| 14 | 144 | Sugammadex | J44.-/J45.- HOẶC I50.-/I47.-–I49.-/I05.-–I08.-/I34.-–I39.-/I20.-–I25.- HOẶC E66.- HOẶC G71.0/G70.0; các nhánh 1 và 6 không có ICD bắt buộc |
| 15 | 170 | Amoxicilin + sulbactam | H65.-/H66.- HOẶC J12.-–J18.- |
| 16 | 249 | Tigecyclin* | K65.-/K63.1/K35.-–K37.- HOẶC L02.-/L03.-/L08.9 |
| 17 | 261 | Darunavir | B20.-–B24.- HOẶC Z21 |
| 18 | 265 | Raltegravir | B20.-–B24.- HOẶC Z21 |
| 19 | 279 | Pegylated interferon (peginterferon) alpha (2a hoặc 2b) | B17.1 HOẶC B18.2 |
| 20 | 283 | Oseltamivir | J09.-–J11.- |
| 21 | 285 | Valganciclovir* | B25.- + Z94.- |
| 22 | 287 | Molnupiravir | U07.1 |
| 23 | 288 | Amphotericin B* | B37.5/B37.6/B37.7/B37.8 + (N18.-/N17.- nếu dùng do suy thận) |
| 24 | 291 | Caspofungin* | B37.5/B37.6/B37.7/B37.8 HOẶC B44.-; có thể kèm D70.- + R50.9 khi điều trị kinh nghiệm |
| 25 | 307 | Posaconazol* | B48.8/B46.-/B45.-/B43.-/B47.- HOẶC B38.- |
| 26 | 309 | Voriconazol* | B44.- HOẶC B37.5/B37.7/B37.8 HOẶC B48.8 |
| 27 | 328 | Bedaquiline | A15.-–A19.- + U82.- HOẶC Z20.1/Z29.2 |
| 28 | 330 | Clofazimine | A15.-–A19.- + U82.- HOẶC Z20.1/Z29.2 |
| 29 | 332 | Delamanid | A15.-–A19.- + U82.- HOẶC Z20.1/Z29.2 |
| 30 | 335 | PAS- Na | A15.-–A19.- + U82.- HOẶC Z20.1/Z29.2 |
| 31 | 336 | Prothionamid | A15.-–A19.- + U82.- HOẶC Z20.1/Z29.2 |
| 32 | 344 | Flunarizin | G43.- |
| 33 | 347 | Bendamustine | C91.1 HOẶC C82.-–C86.- |
| 34 | 382 | Pemetrexed | C34.- HOẶC C45.0 |
| 35 | 385 | Tegafur + gimeracil + oteracil kali | C16.- + C77.-/C78.-/C79.- |
| 36 | 393 | Cetuximab | (C18.-/C19/C20 + C77.-/C78.-/C79.-) HOẶC C00.-–C14.-/C30.-–C32.- |
| 37 | 394 | Erlotinib | C34.- |
| 38 | 395 | Gefitinib | C34.- |
| 39 | 396 | Imatinib | C92.1; C49.4; D48.1 |
| 40 | 397 | Nilotinib | C92.1 |
| 41 | 400 | Rituximab | C82.-–C86.- |
| 42 | 401 | Sorafenib | C22.0 HOẶC C73 HOẶC C64 |
| 43 | 402 | Trastuzumab | C50.- HOẶC C16.- (+ mã di căn nếu có) |
| 44 | 403 | Abiraterone acetate | C61 |
| 45 | 417 | Các kháng thể gắn với interferon ở người | J00.-–J06.- |
| 46 | 420 | Glycyl funtumin (hydroclorid) | C00.-–C97.- |
| 47 | 431 | Pinene + camphene + cineol + fenchone + borneol + anethol | N20.1 + (Z98.8 nếu sau tán sỏi) |
| 48 | 463 | Albumin | E88.0 HOẶC R57.- HOẶC J80 |
| 49 | 464 | Albumin + immuno globulin | R57.1/R57.2 + (T20.-–T32.- HOẶC S00.-–T14.- HOẶC E86 HOẶC mã nhiễm trùng nặng) |
| 50 | 470 | Phức hợp kháng yếu tố ức chế yếu tố VIII bắc cầu (Factor Eight Inhibitor Bypassing Activity - FEIBA) | D66 HOẶC D67 + mã tình trạng chảy máu |
| 51 | 480 | Tinh bột este hóa (hydroxyethyl starch) | E86/R57.1 HOẶC A97.2 |
| 52 | 483 | Eltrombopag | D69.3 |
| 53 | 492 | Trimetazidin | I20.1/I20.8/I20.9 |
| 54 | 495 | Isoprenalin | R57.0/I44.-–I45.-/J98.0 |
| 55 | 562 | Apixaban | U07.1 |
| 56 | 586 | Bosentan | I27.0; I27.2 |
| 57 | 588 | Prostaglandin E1 | Q25.0 |
| 58 | 589 | Fructose 1,6 diphosphat | I20.-–I25.- HOẶC I21.- HOẶC R57.- HOẶC (Z98.8 + mã bệnh gan nền) HOẶC T20.-–T32.- |
| 59 | 590 | Indomethacin | Q25.0 |
| 60 | 593 | Nimodipin | I60.- HOẶC S06.6 |
| 61 | 594 | Nitric oxid (nitrogen monoxid) (NO) | I27.0; I27.2 |
| 62 | 595 | Succinic acid + nicotinamid + inosine + riboflavin natri phosphat | I63.- |
| 63 | 635 | Recombinant human Epidermal Growth Factor (rhEGF) | E10.5/E11.5 + L97.- |
| 64 | 736 | L-Ornithin - L- aspartat | K72.-/K76.8 + mã bệnh gan nền |
| 65 | 762 | Somatropin | E23.0 HOẶC P05.1 + R62.8 HOẶC Q96.- HOẶC N18.- + R62.8 HOẶC Q87.1 |
| 66 | 794 | Liraglutide | E11.9 + (I10 HOẶC mã bệnh tim mạch cụ thể) + (N18.3–N18.5 nếu đã chẩn đoán bệnh thận mạn) |
| 67 | 810 | Immune globulin | D69.3 HOẶC G61.0 HOẶC M30.3 HOẶC D80.1 + mã nhiễm trùng HOẶC B08.4 HOẶC Z20.4/B05.- HOẶC U10.9 HOẶC D69.4 + mã biến cố sau tiêm chủng |
| 68 | 823 | Tolperison | I69.- + R25.2; có thể kèm G81.- |
| 69 | 826 | Besifloxacin | H10.-–H16.- + B95.6 |
| 70 | 834 | Bromfenac | H20.-–H22.- + Z98.8 |
| 71 | 857 | Nepafenac | H20.-–H22.- + Z98.8 + E10.-–E14.- |
| 72 | 887 | Levonorgestrel | N92.0 HOẶC N92.1 |
| 73 | 907 | Acid thioctic (Meglumin thioctat) | E10.4†/E11.4† + G63.2* |
| 74 | 940 | Peptid (Cerebrolysin concentrate) | I60.-–I64.- HOẶC S06.- |
| 75 | 944 | Cytidin-5monophosphat disodium + uridin | G50.-–G64.- HOẶC S14.-/S24.-/S34.-/S44.-/S54.-/S64.-/S74.-/S84.-/S94.- |
| 76 | 946 | Ginkgo biloba | I73.1/I70.2 HOẶC E10.3†/E11.3† + H36.0* HOẶC H81.-/H93.1/H91.- HOẶC I67.8 HOẶC I73.0 |
| 77 | 947 | Mecobalamin | D51.- HOẶC (E53.8 + G63.8*) |
| 78 | 948 | Pentoxifyllin | I73.9; I70.2 |
| 79 | 949 | Piracetam | G25.3 |
| 80 | 950 | Vinpocetin | F01.- |
| 81 | 961 | Omalizumab | J45.0 |
| 82 | 1014 | Calci-3-methyl-2-oxovalerat + calci-4-methyl-2-oxovalerat + calci-2-oxo-3-phenylpropionat + calci-3-methyl-2-oxobutyrat + calci-DL-2-hydroxy-4-methylthiobutyrat + L-lysin acetat + L-threonin + L-tryptophan + L-histidin + L-tyrosin (*) | N18.- + R79.8 |
| 83 | 1017 | Lysin + Vitamin + Khoáng chất | E40.-–E46.- |

## Không đưa vào (55 STT)

| STT | TT 20 STT | Hoạt chất | Lý do |
|---|---|---|---|
| 1 | 92 | Tocilizumab | Văn bản cho thanh toán theo tờ hướng dẫn sử dụng, không giới hạn bằng nhóm bệnh |
| 2 | 194 | Ceftazidim + avibactam | Ghi chú COVID-19 của kháng sinh, kháng nấm chưa đọc được bản gốc (quy tắc này đã gỡ từ trước) |
| 3 | 197 | Ceftolozan + tazobactam | Ghi chú COVID-19 của kháng sinh, kháng nấm chưa đọc được bản gốc (quy tắc này đã gỡ từ trước) |
| 4 | 260 | Abacavir (ABC) | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 5 | 262 | Efavirenz (EFV hoặc EFZ) | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 6 | 263 | Lamivudin | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 7 | 264 | Nevirapin (NVP) | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 8 | 266 | Ritonavir | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 9 | 267 | Tenofovir (TDF) | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 10 | 268 | Zidovudin (ZDV hoặc AZT) | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 11 | 269 | Lamivudin + tenofovir | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 12 | 270 | Lamivudine+ zidovudin | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 13 | 271 | Lopinavir + ritonavir (LPV/r) | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 14 | 272 | Tenofovir + lamivudin + efavirenz | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 15 | 273 | Tenoforvir + lamivudine + dolutegravir | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 16 | 274 | Zidovudin (ZDV hoặc AZT) + lamivudin + nevirapin (NVP) | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 17 | 289 | Anidulafungin | Ghi chú COVID-19 của kháng sinh, kháng nấm chưa đọc được bản gốc (quy tắc này đã gỡ từ trước) |
| 18 | 302 | Micafungin | Ghi chú COVID-19 của kháng sinh, kháng nấm chưa đọc được bản gốc (quy tắc này đã gỡ từ trước) |
| 19 | 318 | Ethambutol | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 20 | 319 | Isoniazid | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 21 | 320 | Isoniazid + ethambutol | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 22 | 321 | Pyrazinamid | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 23 | 322 | Rifampicin | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 24 | 323 | Rifampicin + isoniazid | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 25 | 324 | Rifampicin + isoniazid + pyrazinamid | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 26 | 325 | Rifampicin + isoniazid + pyrazinamid + ethambutol | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 27 | 326 | Streptomycin | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 28 | 327 | Amikacin | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 29 | 329 | Capreomycin | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 30 | 331 | Cycloserin | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 31 | 333 | Ethionamid | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 32 | 334 | Kanamycin | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 33 | 255 | Linezolid* | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 34 | 234 | Levofloxacin | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 35 | 236 | Moxifloxacin | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 36 | 365 | Everolimus | Văn bản không giới hạn chỉ định cho mọi trường hợp (chỉ đổi tỷ lệ hoặc có nhánh không điều kiện) |
| 37 | 423 | Tacrolimus | Văn bản cho thanh toán theo tờ hướng dẫn sử dụng, không giới hạn bằng nhóm bệnh |
| 38 | 569 | Streptokinase | Văn bản không giới hạn chỉ định cho mọi trường hợp (chỉ đổi tỷ lệ hoặc có nhánh không điều kiện) |
| 39 | 572 | Urokinase | Văn bản không giới hạn chỉ định cho mọi trường hợp (chỉ đổi tỷ lệ hoặc có nhánh không điều kiện) |
| 40 | 573 | Atorvastatin | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 41 | 578 | Fenofibrat | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 42 | 584 | Simvastatin | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 43 | 755 | Methyl prednisolon | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 44 | 786 | Insulin analog tác dụng nhanh, ngắn (Aspart, Lispro, Glulisine) | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 45 | 787 | Insulin analog tác dụng chậm, kéo dài (Glargine, Detemir, Degludec) | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 46 | 788 | Insulin analog trộn, hỗn hợp | Văn bản không giới hạn chỉ định cho mọi trường hợp (chỉ đổi tỷ lệ hoặc có nhánh không điều kiện) |
| 47 | 789 | Insulin người tác dụng nhanh, ngắn | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 48 | 790 | Insulin người tác dụng trung bình, trung gian | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 49 | 791 | Insulin người trộn, hỗn hợp | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |
| 50 | 941 | Choline alfoscerat | Ghi chú trong file khác nguyên văn TT 20/2022 hiện hành |
| 51 | 942 | Citicolin | Ghi chú trong file khác nguyên văn TT 20/2022 hiện hành |
| 52 | 943 | Panax notoginseng saponins | Ghi chú trong file khác nguyên văn TT 20/2022 hiện hành |
| 53 | 945 | Galantamin | Ghi chú trong file khác nguyên văn TT 20/2022 hiện hành |
| 54 | 990 | Acid amin + glucose + lipid (*) | Không có nhóm ICD xác định |
| 55 | 999 | Nhũ dịch lipid | Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV |

## Thuốc YHCT (12 STT)

Nguồn: bảng "Thuốc YDCT có ĐK thanh toán" cùng file cho nhóm ICD, ghi chú danh mục thuốc YHCT (TT 05/2015/TT-BYT, hợp nhất 2025, bản trích đã đối chiếu PDF gốc) cho chữ điều kiện. Cả 12 dòng của bảng đều đưa vào quy tắc. Điều kiện đi kèm (hạng bệnh viện, bác sỹ YHCT, tuổi trẻ em) vẫn phải đối chiếu hồ sơ.

| STT | STT danh mục YHCT | Thành phần | Nhóm ICD |
|---|---|---|---|
| 1 | 15 | Bồ bồ | B15.-–B19.-; R74.0 |
| 2 | 53 | Cao toàn phần không xà phòng hóa quả bơ, Cao toàn phần không xà phòng hóa dầu đậu nành | M16.- HOẶC M17.- |
| 3 | 75 | Thanh phong đằng, Quế chi, Độc hoạt, Khương hoạt, Ngưu tất, Tang ký sinh, Phục linh, Tần giao, Lộc nhung, Uy linh tiên, Ý dĩ nhân, Đẳng sâm, Hoàng kỳ, Câu kỷ tử, Bạch truật, Đương quy, Xích thược, Mộc hương, Diên hồ sách, Hoàng cầm | M06.4 HOẶC M13.0 HOẶC M25.5 |
| 4 | 103 | Ngưu nhĩ phong, La liễu | K52.9 HOẶC K51.- HOẶC K50.1 |
| 5 | 106 | Nhân sâm, Bạch truật, Cam thảo, Đại táo, Bạch linh, Hoài sơn, Cát cánh, Sa nhân, Bạch biển đậu, Ý dĩ, Liên nhục | E40.-–E46.-; R62.8; R63.0; E55.0; K30/K52.9/A09.- |
| 6 | 109 | Phấn hoa cải dầu | N40 |
| 7 | 125 | Đan sâm, Tam thất, Borneol/Băng phiến/Camphor | I47.-–I49.- HOẶC I20.- |
| 8 | 143 | Xuyên khung, Tần giao, Bạch chỉ, Đương quy, Mạch môn, Hồng sâm, Ngô thù du, Ngũ vị tử, Băng phiến/Borneol | I60.-–I64.- HOẶC I69.- |
| 9 | 163 | Linh chi, Đương quy | E78.0/E78.2/E78.5 HOẶC I70.-; trường hợp bệnh tim mạch khác: mã bệnh cụ thể |
| 10 | 178 | Đương quy di thực | (C00.-–C97.- + Z51.0/Z51.1) HOẶC A15.-–A19.- HOẶC B20.-–B24.-/Z21 HOẶC I67.8/I73.9 |
| 11 | 187 | Nhân sâm, Thủy điệt, Toàn yết, Xích thược, Thuyền thoái, Thổ miết trùng, Ngô công, Đàn hương, Giáng hương, Nhũ hương, Toan táo nhân, Băng phiến | I20.-–I25.- HOẶC I60.-–I64.-/I69.- |
| 12 | 207 | Ngũ sắc, (Tân di hoa, Thương Nhĩ Tử) | J01.- HOẶC J32.- HOẶC J30.0–J30.4 |

## Báo cáo "Thuốc có điều kiện thanh toán chưa có ICD" (Cấu hình)

Không tính là thuốc có điều kiện theo bệnh khi mọi ghi chú của thuốc không nói về bệnh: chỉ áp cho trạm y tế xã, phòng khám đa khoa; chỉ giới hạn hạng bệnh viện; chỉ đổi tỷ lệ thanh toán theo dạng thuốc; chỉ liệt kê tên được thanh toán; chỉ loại trừ một đường tiêm. Thuốc có dấu (*) phải hội chẩn vẫn liệt kê.
