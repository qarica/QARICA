// Siêu dữ liệu từng quy tắc theo Sổ tay BHYT (file bộ quy tắc v5): mã chuyên đề (loại chi phí + loại sai sót), ghi chú cấu hình và hướng dẫn xử lý bổ sung.
// Chỉ là mô tả/phân loại để tra cứu và xuất Excel; logic của quy tắc nằm trong mã, không đọc từ đây.
export const RULE_META: Record<string, { topic: string; config: string }> = {
 "PRICE_ABOVE_NQ": {
  "topic": "DL_AG",
  "config": "ma_chuyen_de=DL_AG; chi_phi=DL; sai_sot=AG; so_sanh=DON_GIA_BV_vs_GIA_PHE_DUYET; xu_ly=giam_tru_phan_vuot"
 },
 "ICD_MISSING": {
  "topic": "DL_DL",
  "config": "ma_chuyen_de=DL_DL; chi_phi=DL; sai_sot=DL; bat_buoc_truong=MA_BENH_CHINH; kiem_tra_ma_di_kem=true"
 },
 "ICD_MISMATCH": {
  "topic": "DL_SC",
  "config": "ma_chuyen_de=DL_SC; chi_phi=DL; sai_sot=SC; doi_chieu=MA_BENH_vs_CHI_DINH_DV_THUOC_VTYT; ngoai_le=xet_nghiem_thuong_quy_benh_man_tinh"
 },
 "ICD_CONTRAINDICATED": {
  "topic": "DL_SC",
  "config": "ma_chuyen_de=DL_SC; chi_phi=DL; sai_sot=SC; doi_chieu=MA_BENH_vs_CHONG_CHI_DINH"
 },
 "TECHNIQUE_NOT_APPROVED_FOR_DEPT": {
  "topic": "DV_KH",
  "config": "ma_chuyen_de=DV_KH; chi_phi=DV; sai_sot=KH; can_cu=TT23_2024_TT25_2026_TT35_2016; doi_chieu=danh_muc_ky_thuat_khoa; chuyen_tiep=2027-12-31; xu_ly=can_doi_chieu_khong_tien"
 },
 "DUPLICATE_ITEM": {
  "topic": "DL_CN",
  "config": "ma_chuyen_de=DL_CN; chi_phi=DL; sai_sot=CN; khoa_trung=MA_LK_MA_CP_NGAY_YL"
 },
 "NOT_CONCURRENT": {
  "topic": "DV_CN",
  "config": "ma_chuyen_de=DV_CN; chi_phi=DV; sai_sot=CN; pham_vi=cung_ngay_hoac_cung_dot; giu_dich_vu=theo_chuyen_de_DVKT"
 },
 "LIMIT_EXCEEDED": {
  "topic": "DL_SQ",
  "config": "ma_chuyen_de=DL_SQ; chi_phi=DL; sai_sot=SQ; doi_chieu=SO_LUONG_BV_vs_DINH_MUC_GIOI_HAN"
 },
 "EXAM_WITH_ENT_ENDOSCOPY": {
  "topic": "TK_CN",
  "config": "ma_chuyen_de=TK_CN; chi_phi=TK; sai_sot=CN; loai_dich_vu=kham_TMH_vs_noi_soi_TMH; cung_ngay=true"
 },
 "EXAM_REPEATED_SPECIALTY": {
  "topic": "TK_CN",
  "config": "ma_chuyen_de=TK_CN; chi_phi=TK; sai_sot=CN; chuyen_khoa=RHM_YHCT_PHCN; can_cu=TT39_2024_Dieu4b"
 },
 "XML_DEPT_MAPPING_WARNING": {
  "topic": "DL_DL",
  "config": "ma_chuyen_de=DL_DL; chi_phi=DL; sai_sot=DL; truong_xml=XML3.MA_KHOA; doi_chieu=khoa_kham_benh_vs_khoa_nguoi_thuc_hien_CLS; xu_ly=canh_bao_khong_tien; ma_quy_tac=XML_DEPT_MAPPING_WARNING"
 },
 "XML_BED_CODE_FORMAT": {
  "topic": "DL_DL",
  "config": "ma_chuyen_de=DL_DL; chi_phi=DL; sai_sot=DL; truong_xml=MA_GIUONG; chuan_xml=QD130_4750_3176_3556"
 },
 "XML_ICD_MAIN_MULTIPLE": {
  "topic": "DL_DL",
  "config": "ma_chuyen_de=DL_DL; chi_phi=DL; sai_sot=DL; truong_xml=MA_BENH_CHINH; so_luong_toi_da=1"
 },
 "XML_ICD_SECONDARY_OVER_12": {
  "topic": "DL_DL",
  "config": "ma_chuyen_de=DL_DL; chi_phi=DL; sai_sot=DL; truong_xml=MA_BENH_KT; max_ma_kem_theo=12"
 },
 "XML_COPAY_OVER_6TLCS": {
  "topic": "DL_DL",
  "config": "ma_chuyen_de=DL_DL; chi_phi=DL; sai_sot=DL; truong_xml=T_BNCCT_NGAY_MIEN_CCT_NAM_NAM_LIEN_TUC; can_cu=ND188_2025_Dieu18"
 },
 "XML_FIELD_TOO_LONG": {
  "topic": "DL_DL",
  "config": "ma_chuyen_de=DL_DL; chi_phi=DL; sai_sot=DL; kiem_tra=do_dai_chuoi_vs_kich_thuoc_toi_da_XML"
 },
 "XML_ICD_SEPARATOR": {
  "topic": "DL_DL",
  "config": "ma_chuyen_de=DL_DL; chi_phi=DL; sai_sot=DL; dau_phan_cach=;; ap_dung=MA_BENH_KT_MA_BENH_YHCT"
 },
 "XML_ICD_OTHER_OVERLAP": {
  "topic": "DL_DL",
  "config": "ma_chuyen_de=DL_DL; chi_phi=DL; sai_sot=DL; kiem_tra=trung_lap_MA_BENH_CHINH_MA_BENH_KT_MA_BENH_KHAC"
 },
 "XML_TOTAL_DRUG_VTYT_NOT_NULL": {
  "topic": "DL_DL",
  "config": "ma_chuyen_de=DL_DL; chi_phi=DL; sai_sot=DL; truong_xml=XML1.T_THUOC_T_VTYT; can_cu=QD3556_Bang1_STT46_47; xu_ly=chi_canh_bao_khong_tien"
 },
 "XML_OUTPATIENT_TO_INPATIENT_RATE": {
  "topic": "DL_DL",
  "config": "ma_chuyen_de=DL_DL; chi_phi=DL; sai_sot=DL; truong_xml=XML1.MA_LOAI_KCB_XML2_XML3.MUC_HUONG_NGAY_YL; can_cu=QD3556_Bang1_MA_LOAI_KCB; xu_ly=chi_canh_bao_khong_tien"
 },
 "DVKT_TRANSFER_CLS_CODE_FORMAT": {
  "topic": "DL_DL",
  "config": "ma_chuyen_de=DL_DL; chi_phi=DV; sai_sot=DL; truong_xml=XML3.MA_DICH_VU; mau=XX.YYYY.ZZZZ.(K|C).WWWWW; can_cu=QD3556_Bang3_MA_DICH_VU; xu_ly=chi_canh_bao_khong_tien"
 },
 "XML_HUYEN_NOT_NULL": {
  "topic": "DL_DL",
  "config": "ma_chuyen_de=DL_DL; chi_phi=DL; sai_sot=DL; truong_xml=MA_HUYEN_CU_TRU; gia_tri_yeu_cau=null; chuan_xml=QD3556"
 },
 "XML_DOITUONG_KCB_INVALID": {
  "topic": "DL_DM",
  "config": "ma_chuyen_de=DL_DM; chi_phi=DL; sai_sot=DM; truong_xml=MA_DOITUONG_KCB; danh_muc=QD3276_QD_BYT"
 },
 "XML_DOITUONG_KCB_REDUCED_BENEFIT": {
  "topic": "DL_ST",
  "config": "ma_chuyen_de=DL_ST; chi_phi=DL; sai_sot=ST; truong_xml=MA_DOITUONG_KCB_MUC_HUONG; can_cu=Luat51_2024_Dieu22_ND188_2025_Dieu19_QD3276"
 },
 "XML_CHRONIC_VISIT_TYPE_01": {
  "topic": "DL_TK",
  "config": "ma_chuyen_de=DL_TK; chi_phi=DL; sai_sot=TK; truong_xml=MA_LOAI_KCB; doi_tuong=benh_man_tinh"
 },
 "XML_TOTAL_BALANCE": {
  "topic": "DL_DL",
  "config": "ma_chuyen_de=DL_DL; chi_phi=DL; sai_sot=DL; cong_thuc=T_TONGCHI_BV=T_TONGCHI_BH+T_NGUONKHAC+T_BNTT; T_TONGCHI_BH=T_BHTT+T_BNCCT"
 },
 "XML_PP_DIEU_TRI_BLANK": {
  "topic": "DL_DL",
  "config": "truong_xml=PP_DIEU_TRI; can_cu=TT25_2025_va_chuan_XML"
 },
 "XML_TRANSFER_IN_INCOMPLETE": {
  "topic": "DL_DL",
  "config": "ma_chuyen_de=DL_DL; chi_phi=DL; sai_sot=DL; truong_xml=MA_NOI_DI_Bang1_Bang13; can_cu=TT01_2025_PLIII_PLVI_QD3556"
 },
 "XML_TRANSFER_OUT_MISMATCH": {
  "topic": "DL_DL",
  "config": "ma_chuyen_de=DL_DL; chi_phi=DL; sai_sot=DL; truong_xml=MA_NOI_DEN_MA_LOAI_RV_MA_LYDO_CT; chuan_xml=QD3176_QD3556"
 },
 "DQ_RESULT_BEFORE_ORDER": {
  "topic": "DL_DL",
  "config": "ma_chuyen_de=DL_DL; chi_phi=DL; sai_sot=DL; nhom=chat_luong_du_lieu_XML; ma_quy_tac=DQ_RESULT_BEFORE_ORDER; xu_ly=can_doi_chieu_khong_tien"
 },
 "DQ_RESULT_AFTER_DISCHARGE": {
  "topic": "DL_DL",
  "config": "ma_chuyen_de=DL_DL; chi_phi=DL; sai_sot=DL; nhom=chat_luong_du_lieu_XML; ma_quy_tac=DQ_RESULT_AFTER_DISCHARGE; xu_ly=can_doi_chieu_khong_tien"
 },
 "DQ_ORDER_OUTSIDE_STAY": {
  "topic": "DL_DL",
  "config": "ma_chuyen_de=DL_DL; chi_phi=DL; sai_sot=DL; nhom=chat_luong_du_lieu_XML; ma_quy_tac=DQ_ORDER_OUTSIDE_STAY; xu_ly=can_doi_chieu_khong_tien"
 },
 "DQ_ADMIT_AFTER_DISCHARGE": {
  "topic": "DL_DL",
  "config": "ma_chuyen_de=DL_DL; chi_phi=DL; sai_sot=DL; nhom=chat_luong_du_lieu_XML; ma_quy_tac=DQ_ADMIT_AFTER_DISCHARGE; xu_ly=can_doi_chieu_khong_tien"
 },
 "DQ_CLS_NO_RESULT_DATE": {
  "topic": "DL_DL",
  "config": "ma_chuyen_de=DL_DL; chi_phi=DL; sai_sot=DL; nhom=chat_luong_du_lieu_XML; ma_quy_tac=DQ_CLS_NO_RESULT_DATE; xu_ly=can_doi_chieu_khong_tien"
 },
 "DQ_INVALID_GENDER": {
  "topic": "DL_DL",
  "config": "ma_chuyen_de=DL_DL; chi_phi=DL; sai_sot=DL; truong_xml=GIOI_TINH; gia_tri_hop_le=1_2_3; can_cu=QD130_4750_3176_1931_3556; xu_ly=can_doi_chieu_khong_tien"
 },
 "DQ_ZERO_TREAT_DAYS": {
  "topic": "DL_DL",
  "config": "ma_chuyen_de=DL_DL; chi_phi=DL; sai_sot=DL; nhom=chat_luong_du_lieu_XML; ma_quy_tac=DQ_ZERO_TREAT_DAYS; xu_ly=can_doi_chieu_khong_tien"
 },
 "DQ_EXAM_AFTER_DEATH": {
  "topic": "DL_DL",
  "config": "ma_chuyen_de=DL_DL; chi_phi=DL; sai_sot=DL; nhom=chat_luong_du_lieu_XML; ma_quy_tac=DQ_EXAM_AFTER_DEATH; xu_ly=can_doi_chieu_khong_tien"
 },
 "DQ_TREAT_DAYS_MISMATCH": {
  "topic": "DL_DL",
  "config": "ma_chuyen_de=DL_DL; chi_phi=DL; sai_sot=DL; truong_xml=SO_NGAY_DTRI_MA_LOAI_KCB_NGAY_VAO_NGAY_RA; can_cu=QD3176_QD3556_Bang1_STT39; xu_ly=can_doi_chieu_khong_tien"
 },
 "BED_STATISTICAL_EXCESS": {
  "topic": "TG_TK",
  "config": "ma_chuyen_de=TG_TK; chi_phi=TG; sai_sot=TK; nhom=giuong_benh; ma_quy_tac=BED_STATISTICAL_EXCESS; can_cu=TT39_2024_va_chuan_XML"
 },
 "BED_SHORT_STAY": {
  "topic": "TG_SQ",
  "config": "ma_chuyen_de=TG_SQ; chi_phi=TG; sai_sot=SQ; nhom=giuong_benh; ma_quy_tac=BED_SHORT_STAY; can_cu=TT39_2024_va_chuan_XML"
 },
 "BED_FOLDING_FULL_PRICE": {
  "topic": "TG_ST",
  "config": "ma_chuyen_de=TG_ST; chi_phi=TG; sai_sot=ST; nhom=giuong_benh; ma_quy_tac=BED_FOLDING_FULL_PRICE; can_cu=TT39_2024_va_chuan_XML"
 },
 "BED_MULTI_DEPT_DAY_OVER": {
  "topic": "TG_ST",
  "config": "ma_chuyen_de=TG_ST; chi_phi=TG; sai_sot=ST; nhom=giuong_benh; ma_quy_tac=BED_MULTI_DEPT_DAY_OVER; can_cu=TT39_2024_Dieu4c_khoan2_va_QD3556_TYLE_TT_DV"
 },
 "BED_SURGICAL_PRICE_BEFORE_SURGERY": {
  "topic": "TG_ST",
  "config": "ma_chuyen_de=TG_ST; chi_phi=TG; sai_sot=ST; nhom=giuong_benh; ma_quy_tac=BED_SURGICAL_PRICE_BEFORE_SURGERY; can_cu=TT39_2024_Dieu4c"
 },
 "BED_SURGICAL_PRICE_NO_PROCEDURE": {
  "topic": "TG_ST",
  "config": "ma_chuyen_de=TG_ST; chi_phi=TG; sai_sot=ST; nhom=giuong_benh; ma_quy_tac=BED_SURGICAL_PRICE_NO_PROCEDURE; can_cu=TT39_2024_Dieu4c"
 },
 "BED_SURGICAL_PRICE_OVER_10_DAYS": {
  "topic": "TG_ST",
  "config": "ma_chuyen_de=TG_ST; chi_phi=TG; sai_sot=ST; nhom=giuong_benh; ma_quy_tac=BED_SURGICAL_PRICE_OVER_10_DAYS; can_cu=TT39_2024_Dieu4c_khoan3"
 },
 "BED_NO_CARE_DAY": {
  "topic": "TG_SQ",
  "config": "ma_chuyen_de=TG_SQ; chi_phi=TG; sai_sot=SQ; nhom=giuong_benh; ma_quy_tac=BED_NO_CARE_DAY; can_cu=TT39_2024_va_chuan_XML"
 },
 "BED_EARLY_DISCHARGE": {
  "topic": "TG_SQ",
  "config": "ma_chuyen_de=TG_SQ; chi_phi=TG; sai_sot=SQ; nhom=giuong_benh; ma_quy_tac=BED_EARLY_DISCHARGE; can_cu=TT39_2024_va_chuan_XML"
 },
 "BED_OVER_CAPACITY": {
  "topic": "TG_ST",
  "config": "ma_chuyen_de=TG_ST; chi_phi=TG; sai_sot=ST; nhom=giuong_benh; ma_quy_tac=BED_OVER_CAPACITY; can_cu=TT39_2024_va_chuan_XML"
 },
 "BED_SHARED_UNDERPAID_RATIO": {
  "topic": "TG_ST",
  "config": "ma_chuyen_de=TG_ST; chi_phi=TG; sai_sot=ST; nhom=giuong_benh; ma_quy_tac=BED_SHARED_UNDERPAID_RATIO; can_cu=TT39_2024_va_chuan_XML"
 },
 "BED_DELIVERY_OVER_NORM": {
  "topic": "TG_SQ",
  "config": "ma_chuyen_de=TG_SQ; chi_phi=TG; sai_sot=SQ; nhom=giuong_benh; ma_quy_tac=BED_DELIVERY_OVER_NORM; can_cu=TT39_2024_va_chuan_XML"
 },
 "EXAM_IN_INPATIENT_WARD": {
  "topic": "TK_KH",
  "config": "ma_chuyen_de=TK_KH; chi_phi=TK; sai_sot=KH; nhom=cong_kham; ma_quy_tac=EXAM_IN_INPATIENT_WARD; can_cu=TT39_2024_Dieu4b_CV285"
 },
 "EXAM_EMERGENCY_ADMIT": {
  "topic": "TK_KH",
  "config": "ma_chuyen_de=TK_KH; chi_phi=TK; sai_sot=KH; nhom=cong_kham; ma_quy_tac=EXAM_EMERGENCY_ADMIT; can_cu=TT39_2024_Dieu4b_CV285"
 },
 "EXAM_PICKUP_ONLY": {
  "topic": "TK_KH",
  "config": "ma_chuyen_de=TK_KH; chi_phi=TK; sai_sot=KH; nhom=cong_kham; ma_quy_tac=EXAM_PICKUP_ONLY; can_cu=TT39_2024_Dieu4b_CV285"
 },
 "EXAM_OVER_CAPACITY": {
  "topic": "TK_ST",
  "config": "ma_chuyen_de=TK_ST; chi_phi=TK; sai_sot=ST; nhom=cong_kham; ma_quy_tac=EXAM_OVER_CAPACITY; can_cu=TT39_2024_Dieu4b_CV285"
 },
 "EXAM_AFTER_INPATIENT": {
  "topic": "TK_KH",
  "config": "ma_chuyen_de=TK_KH; chi_phi=TK; sai_sot=KH; nhom=cong_kham; ma_quy_tac=EXAM_AFTER_INPATIENT; can_cu=TT39_2024_Dieu4b_CV285"
 },
 "EXAM_SECOND_SPECIALTY_FULL_PRICE": {
  "topic": "TK_ST",
  "config": "ma_chuyen_de=TK_ST; chi_phi=TK; sai_sot=ST; nhom=cong_kham; ma_quy_tac=EXAM_SECOND_SPECIALTY_FULL_PRICE; can_cu=TT39_2024_Dieu4b_CV285"
 },
 "EXAM_VISIT_RATIO_SCALE": {
  "topic": "TK_ST",
  "config": "ma_chuyen_de=TK_ST; chi_phi=TK; sai_sot=ST; nhom=cong_kham; ma_quy_tac=EXAM_VISIT_RATIO_SCALE; can_cu=QD3556_TYLE_TT_DV"
 },
 "LAB_PAIR_CBC_WITH_HEMATOGRAM": {
  "topic": "XN_CN",
  "config": "ma_chuyen_de=XN_CN; chi_phi=XN; sai_sot=CN; nhom=xet_nghiem_thuoc_vtyt_khong_dong_thoi; pham_vi=cung_ngay_yl; ma_quy_tac=LAB_PAIR_CBC_WITH_HEMATOGRAM"
 },
 "LAB_PAIR_CBC_WITH_MANUAL_PLATELET": {
  "topic": "XN_CN",
  "config": "ma_chuyen_de=XN_CN; chi_phi=XN; sai_sot=CN; nhom=xet_nghiem_thuoc_vtyt_khong_dong_thoi; pham_vi=cung_ngay_yl; ma_quy_tac=LAB_PAIR_CBC_WITH_MANUAL_PLATELET"
 },
 "LAB_PAIR_RETICULOCYTE_WITH_HEMATOGRAM_MARROW": {
  "topic": "XN_CN",
  "config": "ma_chuyen_de=XN_CN; chi_phi=XN; sai_sot=CN; nhom=xet_nghiem_thuoc_vtyt_khong_dong_thoi; pham_vi=cung_ngay_yl; ma_quy_tac=LAB_PAIR_RETICULOCYTE_WITH_HEMATOGRAM_MARROW"
 },
 "LAB_PAIR_BACTERIAL_CULTURE_WITH_GRAM_STAIN": {
  "topic": "XN_CN",
  "config": "ma_chuyen_de=XN_CN; chi_phi=XN; sai_sot=CN; nhom=xet_nghiem_thuoc_vtyt_khong_dong_thoi; pham_vi=cung_ngay_yl; ma_quy_tac=LAB_PAIR_BACTERIAL_CULTURE_WITH_GRAM_STAIN"
 },
 "LAB_PAIR_IONIZED_CALCIUM_WITH_TOTAL_CALCIUM": {
  "topic": "XN_CN",
  "config": "ma_chuyen_de=XN_CN; chi_phi=XN; sai_sot=CN; nhom=xet_nghiem_thuoc_vtyt_khong_dong_thoi; pham_vi=cung_ngay_yl; ma_quy_tac=LAB_PAIR_IONIZED_CALCIUM_WITH_TOTAL_CALCIUM"
 },
 "LAB_PAIR_BLOOD_GAS_WITH_ELECTROLYTE_LACTATE": {
  "topic": "XN_CN",
  "config": "ma_chuyen_de=XN_CN; chi_phi=XN; sai_sot=CN; nhom=xet_nghiem_thuoc_vtyt_khong_dong_thoi; pham_vi=cung_ngay_yl; ma_quy_tac=LAB_PAIR_BLOOD_GAS_WITH_ELECTROLYTE_LACTATE"
 },
 "LAB_PAIR_DENGUE_NS1_WITH_IGM_IGG": {
  "topic": "XN_CN",
  "config": "ma_chuyen_de=XN_CN; chi_phi=XN; sai_sot=CN; nhom=xet_nghiem_thuoc_vtyt_khong_dong_thoi; pham_vi=cung_ngay_yl; ma_quy_tac=LAB_PAIR_DENGUE_NS1_WITH_IGM_IGG"
 },
 "LAB_PAIR_CHLAMYDIA_RAPID_WITH_VAGINAL_SMEAR": {
  "topic": "XN_CN",
  "config": "ma_chuyen_de=XN_CN; chi_phi=XN; sai_sot=CN; nhom=xet_nghiem_thuoc_vtyt_khong_dong_thoi; pham_vi=cung_ngay_yl; ma_quy_tac=LAB_PAIR_CHLAMYDIA_RAPID_WITH_VAGINAL_SMEAR"
 },
 "LAB_PAIR_HP_RAPID_WITH_STOMACH_ENDOSCOPY": {
  "topic": "XN_CN",
  "config": "ma_chuyen_de=XN_CN; chi_phi=XN; sai_sot=CN; nhom=xet_nghiem_thuoc_vtyt_khong_dong_thoi; pham_vi=cung_ngay_yl; ma_quy_tac=LAB_PAIR_HP_RAPID_WITH_STOMACH_ENDOSCOPY"
 },
 "LAB_PAIR_HP_GIEMSA_WITH_STOMACH_BIOPSY": {
  "topic": "XN_CN",
  "config": "ma_chuyen_de=XN_CN; chi_phi=XN; sai_sot=CN; nhom=xet_nghiem_thuoc_vtyt_khong_dong_thoi; pham_vi=cung_ngay_yl; ma_quy_tac=LAB_PAIR_HP_GIEMSA_WITH_STOMACH_BIOPSY"
 },
 "LAB_PAIR_OXYGEN_WITH_VENTILATOR": {
  "topic": "XN_CN",
  "config": "ma_chuyen_de=XN_CN; chi_phi=XN; sai_sot=CN; nhom=xet_nghiem_thuoc_vtyt_khong_dong_thoi; pham_vi=cung_ngay_yl; ma_quy_tac=LAB_PAIR_OXYGEN_WITH_VENTILATOR"
 },
 "LAB_PAIR_ANESTHETIC_IN_SURGERY_PRICE": {
  "topic": "XN_CC",
  "config": "ma_chuyen_de=XN_CC; chi_phi=XN; sai_sot=CC; nhom=xet_nghiem_thuoc_vtyt_khong_dong_thoi; pham_vi=cung_ngay_yl; ma_quy_tac=LAB_PAIR_ANESTHETIC_IN_SURGERY_PRICE"
 },
 "LAB_PAIR_ANTICOAGULANT_IN_DIALYSIS": {
  "topic": "XN_CC",
  "config": "ma_chuyen_de=XN_CC; chi_phi=XN; sai_sot=CC; nhom=xet_nghiem_thuoc_vtyt_khong_dong_thoi; pham_vi=cung_ngay_yl; ma_quy_tac=LAB_PAIR_ANTICOAGULANT_IN_DIALYSIS"
 },
 "LAB_PAIR_OXYTOCIN_IN_DELIVERY": {
  "topic": "XN_CC",
  "config": "ma_chuyen_de=XN_CC; chi_phi=XN; sai_sot=CC; nhom=xet_nghiem_thuoc_vtyt_khong_dong_thoi; pham_vi=cung_ngay_yl; ma_quy_tac=LAB_PAIR_OXYTOCIN_IN_DELIVERY"
 },
 "LAB_PAIR_VITAMIN_K1_IN_DELIVERY": {
  "topic": "XN_CC",
  "config": "ma_chuyen_de=XN_CC; chi_phi=XN; sai_sot=CC; nhom=xet_nghiem_thuoc_vtyt_khong_dong_thoi; pham_vi=cung_ngay_yl; ma_quy_tac=LAB_PAIR_VITAMIN_K1_IN_DELIVERY"
 },
 "LAB_PAIR_XPERT_CARTRIDGE_IN_PRICE": {
  "topic": "XN_CC",
  "config": "ma_chuyen_de=XN_CC; chi_phi=XN; sai_sot=CC; nhom=xet_nghiem_thuoc_vtyt_khong_dong_thoi; pham_vi=cung_ngay_yl; ma_quy_tac=LAB_PAIR_XPERT_CARTRIDGE_IN_PRICE"
 },
 "LAB_PAIR_MRI_CONTRAST_IN_PRICE": {
  "topic": "XN_CC",
  "config": "ma_chuyen_de=XN_CC; chi_phi=XN; sai_sot=CC; nhom=xet_nghiem_thuoc_vtyt_khong_dong_thoi; pham_vi=cung_ngay_yl; ma_quy_tac=LAB_PAIR_MRI_CONTRAST_IN_PRICE"
 },
 "LAB_PAIR_INJECTION_SUPPLIES_WITH_INJECTION_SERVICE": {
  "topic": "VT_CN",
  "config": "ma_chuyen_de=VT_CN; chi_phi=VT; sai_sot=CN; nhom=xet_nghiem_thuoc_vtyt_khong_dong_thoi; pham_vi=cung_ngay_yl; ma_quy_tac=LAB_PAIR_INJECTION_SUPPLIES_WITH_INJECTION_SERVICE"
 },
 "LAB_INTERVAL_LIPID_PANEL_60D": {
  "topic": "XN_KC",
  "config": "ma_chuyen_de=XN_KC; chi_phi=XN; sai_sot=KC; nhom=tan_suat_xet_nghiem_thuoc; kiem_tra=khoang_cach_ngay_giua_2_lan; ma_quy_tac=LAB_INTERVAL_LIPID_PANEL_60D"
 },
 "LAB_INTERVAL_CBC_180D_CHRONIC": {
  "topic": "XN_KC",
  "config": "ma_chuyen_de=XN_KC; chi_phi=XN; sai_sot=KC; nhom=tan_suat_xet_nghiem_thuoc; kiem_tra=khoang_cach_ngay_giua_2_lan; ma_quy_tac=LAB_INTERVAL_CBC_180D_CHRONIC"
 },
 "LAB_INTERVAL_CREATININE_1Y_NO_KIDNEY": {
  "topic": "XN_KC",
  "config": "ma_chuyen_de=XN_KC; chi_phi=XN; sai_sot=KC; nhom=tan_suat_xet_nghiem_thuoc; kiem_tra=khoang_cach_ngay_giua_2_lan; ma_quy_tac=LAB_INTERVAL_CREATININE_1Y_NO_KIDNEY"
 },
 "LAB_INTERVAL_HBV_VIRAL_LOAD_90D": {
  "topic": "XN_KC",
  "config": "ma_chuyen_de=XN_KC; chi_phi=XN; sai_sot=KC; nhom=tan_suat_xet_nghiem_thuoc; kiem_tra=khoang_cach_ngay_giua_2_lan; ma_quy_tac=LAB_INTERVAL_HBV_VIRAL_LOAD_90D"
 },
 "LAB_INTERVAL_HCV_VIRAL_LOAD_140D": {
  "topic": "XN_KC",
  "config": "ma_chuyen_de=XN_KC; chi_phi=XN; sai_sot=KC; nhom=tan_suat_xet_nghiem_thuoc; kiem_tra=khoang_cach_ngay_giua_2_lan; ma_quy_tac=LAB_INTERVAL_HCV_VIRAL_LOAD_140D"
 },
 "LAB_INTERVAL_HBA1C_90D": {
  "topic": "XN_KC",
  "config": "ma_chuyen_de=XN_KC; chi_phi=XN; sai_sot=KC; nhom=tan_suat_xet_nghiem_thuoc; kiem_tra=khoang_cach_ngay_giua_2_lan; ma_quy_tac=LAB_INTERVAL_HBA1C_90D"
 },
 "LAB_INTERVAL_AFP_90D_NO_LIVER_CA": {
  "topic": "XN_KC",
  "config": "ma_chuyen_de=XN_KC; chi_phi=XN; sai_sot=KC; nhom=tan_suat_xet_nghiem_thuoc; kiem_tra=khoang_cach_ngay_giua_2_lan; ma_quy_tac=LAB_INTERVAL_AFP_90D_NO_LIVER_CA"
 },
 "LAB_INTERVAL_URIC_ACID_90D": {
  "topic": "XN_KC",
  "config": "ma_chuyen_de=XN_KC; chi_phi=XN; sai_sot=KC; nhom=tan_suat_xet_nghiem_thuoc; kiem_tra=khoang_cach_ngay_giua_2_lan; ma_quy_tac=LAB_INTERVAL_URIC_ACID_90D"
 },
 "LAB_INTERVAL_DIALYSIS_CBC_30D": {
  "topic": "XN_KC",
  "config": "ma_chuyen_de=XN_KC; chi_phi=XN; sai_sot=KC; nhom=tan_suat_xet_nghiem_thuoc; kiem_tra=khoang_cach_ngay_giua_2_lan; ma_quy_tac=LAB_INTERVAL_DIALYSIS_CBC_30D"
 },
 "LAB_INTERVAL_DIALYSIS_3M": {
  "topic": "XN_KC",
  "config": "ma_chuyen_de=XN_KC; chi_phi=XN; sai_sot=KC; nhom=tan_suat_xet_nghiem_thuoc; kiem_tra=khoang_cach_ngay_giua_2_lan; ma_quy_tac=LAB_INTERVAL_DIALYSIS_3M"
 },
 "LAB_INTERVAL_DIALYSIS_6M": {
  "topic": "XN_KC",
  "config": "ma_chuyen_de=XN_KC; chi_phi=XN; sai_sot=KC; nhom=tan_suat_xet_nghiem_thuoc; kiem_tra=khoang_cach_ngay_giua_2_lan; ma_quy_tac=LAB_INTERVAL_DIALYSIS_6M"
 },
 "LAB_INTERVAL_PALONOSETRON_7D": {
  "topic": "TH_KC",
  "config": "ma_chuyen_de=TH_KC; chi_phi=TH; sai_sot=KC; nhom=tan_suat_xet_nghiem_thuoc; kiem_tra=khoang_cach_ngay_giua_2_lan; ma_quy_tac=LAB_INTERVAL_PALONOSETRON_7D"
 },
 "LAB_INTERVAL_RANIBIZUMAB_28D": {
  "topic": "TH_KC",
  "config": "ma_chuyen_de=TH_KC; chi_phi=TH; sai_sot=KC; nhom=tan_suat_xet_nghiem_thuoc; kiem_tra=khoang_cach_ngay_giua_2_lan; ma_quy_tac=LAB_INTERVAL_RANIBIZUMAB_28D"
 },
 "LAB_NEED_LIPID_PANEL_NO_DISORDER": {
  "topic": "XN_SC",
  "config": "ma_chuyen_de=XN_SC; chi_phi=XN; sai_sot=SC; nhom=chi_dinh_xet_nghiem_thuoc; doi_chieu=ICD_va_dich_vu_dieu_tri; ma_quy_tac=LAB_NEED_LIPID_PANEL_NO_DISORDER"
 },
 "LAB_NEED_HBSAG_HCV_RAPID_NO_LIVER_DISEASE": {
  "topic": "XN_SC",
  "config": "ma_chuyen_de=XN_SC; chi_phi=XN; sai_sot=SC; nhom=chi_dinh_xet_nghiem_thuoc; doi_chieu=ICD_va_dich_vu_dieu_tri; ma_quy_tac=LAB_NEED_HBSAG_HCV_RAPID_NO_LIVER_DISEASE"
 },
 "LAB_NEED_CULTURE_BACTERIAL_NO_ANTIBIOTIC": {
  "topic": "XN_SC",
  "config": "ma_chuyen_de=XN_SC; chi_phi=XN; sai_sot=SC; nhom=chi_dinh_xet_nghiem_thuoc; doi_chieu=ICD_va_dich_vu_dieu_tri; ma_quy_tac=LAB_NEED_CULTURE_BACTERIAL_NO_ANTIBIOTIC"
 },
 "LAB_NEED_CULTURE_FUNGAL_NO_ANTIFUNGAL": {
  "topic": "XN_SC",
  "config": "ma_chuyen_de=XN_SC; chi_phi=XN; sai_sot=SC; nhom=chi_dinh_xet_nghiem_thuoc; doi_chieu=ICD_va_dich_vu_dieu_tri; ma_quy_tac=LAB_NEED_CULTURE_FUNGAL_NO_ANTIFUNGAL"
 },
 "LAB_NEED_ABO_RH_NO_SURGERY_TRANSFUSION": {
  "topic": "XN_SC",
  "config": "ma_chuyen_de=XN_SC; chi_phi=XN; sai_sot=SC; nhom=chi_dinh_xet_nghiem_thuoc; doi_chieu=ICD_va_dich_vu_dieu_tri; ma_quy_tac=LAB_NEED_ABO_RH_NO_SURGERY_TRANSFUSION"
 },
 "LAB_NEED_COAGULATION_NO_SURGERY_TRANSFUSION": {
  "topic": "XN_SC",
  "config": "ma_chuyen_de=XN_SC; chi_phi=XN; sai_sot=SC; nhom=chi_dinh_xet_nghiem_thuoc; doi_chieu=ICD_va_dich_vu_dieu_tri; ma_quy_tac=LAB_NEED_COAGULATION_NO_SURGERY_TRANSFUSION"
 },
 "LAB_NEED_TROPONIN_NO_CARDIAC": {
  "topic": "XN_SC",
  "config": "ma_chuyen_de=XN_SC; chi_phi=XN; sai_sot=SC; nhom=chi_dinh_xet_nghiem_thuoc; doi_chieu=ICD_va_dich_vu_dieu_tri; ma_quy_tac=LAB_NEED_TROPONIN_NO_CARDIAC"
 },
 "LAB_NEED_PRO_GRP_NO_SCLC": {
  "topic": "XN_SC",
  "config": "ma_chuyen_de=XN_SC; chi_phi=XN; sai_sot=SC; nhom=chi_dinh_xet_nghiem_thuoc; doi_chieu=ICD_va_dich_vu_dieu_tri; ma_quy_tac=LAB_NEED_PRO_GRP_NO_SCLC"
 },
 "LAB_NEED_ALPHA_CHYMOTRYPSIN_NO_EDEMA_CAUSE": {
  "topic": "XN_SC",
  "config": "ma_chuyen_de=XN_SC; chi_phi=XN; sai_sot=SC; nhom=chi_dinh_xet_nghiem_thuoc; doi_chieu=ICD_va_dich_vu_dieu_tri; ma_quy_tac=LAB_NEED_ALPHA_CHYMOTRYPSIN_NO_EDEMA_CAUSE"
 },
 "DRUG_INDIC_AMOXICILLIN_SULBACTAM_INJ": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_TT37_2024_QD5948; ma_quy_tac=DRUG_INDIC_AMOXICILLIN_SULBACTAM_INJ"
 },
 "DRUG_INDIC_AMPICILLIN_SULBACTAM_NO_INFECTION": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=HDSD_chuyen_de_PL7; ma_quy_tac=DRUG_INDIC_AMPICILLIN_SULBACTAM_NO_INFECTION"
 },
 "DRUG_INDIC_CEFOTAXIME_GOLDCEFO_NO_INFECTION": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=HDSD_chuyen_de_PL7; ma_quy_tac=DRUG_INDIC_CEFOTAXIME_GOLDCEFO_NO_INFECTION"
 },
 "DRUG_CONTRA_PHALINTOP_DIABETES_CONTRAINDICATED": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=HDSD_chuyen_de_PL7; ma_quy_tac=DRUG_CONTRA_PHALINTOP_DIABETES_CONTRAINDICATED"
 },
 "DRUG_CONTRA_TIOGA_CONTRAINDICATED": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=HDSD_chuyen_de_PL7; ma_quy_tac=DRUG_CONTRA_TIOGA_CONTRAINDICATED"
 },
 "DRUG_CONTRA_GELACTIVE_FORT_CONTRAINDICATED": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=HDSD_chuyen_de_PL7; ma_quy_tac=DRUG_CONTRA_GELACTIVE_FORT_CONTRAINDICATED"
 },
 "DRUG_INDIC_FENTANYL_PATCH_NOT_CANCER": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_PL_I; ma_quy_tac=DRUG_INDIC_FENTANYL_PATCH_NOT_CANCER"
 },
 "DRUG_INDIC_OXYCODONE_NOT_CANCER": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_PL_I; ma_quy_tac=DRUG_INDIC_OXYCODONE_NOT_CANCER"
 },
 "DRUG_INDIC_TT20_ICD": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_PL_I; nguon_icd=Cai canh bao thuoc va ICD 10 (Drive BHYT_EXCEL); xu_ly=canh_bao_khong_tien; ma_quy_tac=DRUG_INDIC_TT20_ICD"
 },
 "DRUG_INDIC_ALENDRONATE_NOT_OSTEOPOROSIS": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_PL_I; ma_quy_tac=DRUG_INDIC_ALENDRONATE_NOT_OSTEOPOROSIS"
 },
 "DRUG_INDIC_PEGINTERFERON_NOT_HCV": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_PL_I; ma_quy_tac=DRUG_INDIC_PEGINTERFERON_NOT_HCV"
 },
 "DRUG_INDIC_PEMETREXED_NOT_NSCLC_MESOTHELIOMA": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_PL_I; ma_quy_tac=DRUG_INDIC_PEMETREXED_NOT_NSCLC_MESOTHELIOMA"
 },
 "DRUG_INDIC_ABIRATERONE_NOT_PROSTATE_CA": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_PL_I; ma_quy_tac=DRUG_INDIC_ABIRATERONE_NOT_PROSTATE_CA"
 },
 "DRUG_INDIC_LEVONORGESTREL_IUS_NOT_MENORRHAGIA": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_PL_I; ma_quy_tac=DRUG_INDIC_LEVONORGESTREL_IUS_NOT_MENORRHAGIA"
 },
 "LAB_NEED_SCC_NOT_CERVIX_LUNG_CANCER": {
  "topic": "XN_SC",
  "config": "ma_chuyen_de=XN_SC; chi_phi=XN; sai_sot=SC; nhom=chi_dinh_xet_nghiem_thuoc; doi_chieu=ICD_va_dich_vu_dieu_tri; ma_quy_tac=LAB_NEED_SCC_NOT_CERVIX_LUNG_CANCER"
 },
 "LAB_NEED_FROZEN_SECTION_NO_SURGERY": {
  "topic": "XN_SC",
  "config": "ma_chuyen_de=XN_SC; chi_phi=XN; sai_sot=SC; nhom=chi_dinh_xet_nghiem_thuoc; doi_chieu=ICD_va_dich_vu_dieu_tri; ma_quy_tac=LAB_NEED_FROZEN_SECTION_NO_SURGERY"
 },
 "LAB_NEED_HYPOTHERMIA_THERAPEUTIC": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien_chi_dinh; doi_chieu=ICD_va_ho_so; ma_quy_tac=LAB_NEED_HYPOTHERMIA_THERAPEUTIC"
 },
 "LAB_NEED_BLADDER_PRESSURE_NEURO": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien_chi_dinh; doi_chieu=ICD_va_ho_so; ma_quy_tac=LAB_NEED_BLADDER_PRESSURE_NEURO"
 },
 "LAB_NEED_SPASTICITY_BOTULINUM_PHENOL": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien_chi_dinh; doi_chieu=ICD_va_ho_so; ma_quy_tac=LAB_NEED_SPASTICITY_BOTULINUM_PHENOL"
 },
 "LAB_NEED_CARDIAC_MRI_MYOCARDIUM": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien_chi_dinh; doi_chieu=ICD_va_ho_so; ma_quy_tac=LAB_NEED_CARDIAC_MRI_MYOCARDIUM"
 },
 "LAB_NEED_CARDIAC_MRI_CONGENITAL": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien_chi_dinh; doi_chieu=ICD_va_ho_so; ma_quy_tac=LAB_NEED_CARDIAC_MRI_CONGENITAL"
 },
 "LAB_NEED_CORONARY_MRI": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien_chi_dinh; doi_chieu=ICD_va_ho_so; ma_quy_tac=LAB_NEED_CORONARY_MRI"
 },
 "LAB_NEED_THALASSEMIA_GENE_TEST": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien_chi_dinh; doi_chieu=ICD_va_ho_so; ma_quy_tac=LAB_NEED_THALASSEMIA_GENE_TEST"
 },
 "LAB_NEED_FACTOR_XIII_NO_COAG_DISORDER": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien_chi_dinh; doi_chieu=ICD_va_ho_so; ma_quy_tac=LAB_NEED_FACTOR_XIII_NO_COAG_DISORDER"
 },
 "LAB_NEED_HER2_GENE_NO_CANCER": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien_chi_dinh; doi_chieu=ICD_va_ho_so; ma_quy_tac=LAB_NEED_HER2_GENE_NO_CANCER"
 },
 "LAB_NEED_BONE_MARROW_IHC_NO_HEMATOLOGIC_DX": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien_chi_dinh; doi_chieu=ICD_va_ho_so; ma_quy_tac=LAB_NEED_BONE_MARROW_IHC_NO_HEMATOLOGIC_DX"
 },
 "LAB_NEED_IMMUNOELECTROPHORESIS_NO_DX": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien_chi_dinh; doi_chieu=ICD_va_ho_so; ma_quy_tac=LAB_NEED_IMMUNOELECTROPHORESIS_NO_DX"
 },
 "LAB_NEED_RESIN_HEMOPERFUSION_NO_POISONING": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien_chi_dinh; doi_chieu=ICD_va_ho_so; ma_quy_tac=LAB_NEED_RESIN_HEMOPERFUSION_NO_POISONING"
 },
 "LAB_NEED_PELVIC_FLOOR_TRAINING_NO_DX": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien_chi_dinh; doi_chieu=ICD_va_ho_so; ma_quy_tac=LAB_NEED_PELVIC_FLOOR_TRAINING_NO_DX"
 },
 "LAB_NEED_PICCO_NO_SHOCK": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien_chi_dinh; doi_chieu=ICD_va_ho_so; ma_quy_tac=LAB_NEED_PICCO_NO_SHOCK"
 },
 "LAB_NEED_DSA_VASCULAR_MALFORMATION_NO_DX": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien_chi_dinh; doi_chieu=ICD_va_ho_so; ma_quy_tac=LAB_NEED_DSA_VASCULAR_MALFORMATION_NO_DX"
 },
 "DVKT_ORTHOSIS_PER_COURSE_OVER_CAP": {
  "topic": "DV_SQ",
  "config": "ma_chuyen_de=DV_SQ; chi_phi=DV; sai_sot=SQ; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=ca; ma_quy_tac=DVKT_ORTHOSIS_PER_COURSE_OVER_CAP"
 },
 "DVKT_ADL_TRAINING_OVER_CAP": {
  "topic": "DV_SQ",
  "config": "ma_chuyen_de=DV_SQ; chi_phi=DV; sai_sot=SQ; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=ca; ma_quy_tac=DVKT_ADL_TRAINING_OVER_CAP"
 },
 "DVKT_COGNITIVE_TRAINING_OVER_CAP": {
  "topic": "DV_SQ",
  "config": "ma_chuyen_de=DV_SQ; chi_phi=DV; sai_sot=SQ; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=ca; ma_quy_tac=DVKT_COGNITIVE_TRAINING_OVER_CAP"
 },
 "DVKT_PAIR_ACUPUNCTURE_ANESTHESIA_WITH_SURGERY": {
  "topic": "DV_ST",
  "config": "ma_chuyen_de=DV_ST; chi_phi=DV; sai_sot=ST; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_ACUPUNCTURE_ANESTHESIA_WITH_SURGERY"
 },
 "LAB_NEED_CORONARY_ANGIOGRAPHY_NO_ISCHEMIC_DX": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien; ma_quy_tac=LAB_NEED_CORONARY_ANGIOGRAPHY_NO_ISCHEMIC_DX"
 },
 "LAB_NEED_CORONARY_CT_NO_DX": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien; ma_quy_tac=LAB_NEED_CORONARY_CT_NO_DX"
 },
 "LAB_NEED_RF_ABLATION_NO_ARRHYTHMIA": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien; ma_quy_tac=LAB_NEED_RF_ABLATION_NO_ARRHYTHMIA"
 },
 "LAB_NEED_VIDEO_EEG_NO_EPILEPSY": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien; ma_quy_tac=LAB_NEED_VIDEO_EEG_NO_EPILEPSY"
 },
 "LAB_NEED_DSA_EPISTAXIS_NO_DX": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien; ma_quy_tac=LAB_NEED_DSA_EPISTAXIS_NO_DX"
 },
 "LAB_NEED_DOUBLE_LUMEN_TUBE_NO_HEMOPTYSIS": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien; ma_quy_tac=LAB_NEED_DOUBLE_LUMEN_TUBE_NO_HEMOPTYSIS"
 },
 "LAB_NEED_BURN_BATH_NO_BURN_DX": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien; ma_quy_tac=LAB_NEED_BURN_BATH_NO_BURN_DX"
 },
 "LAB_NEED_BOTULINUM_BLADDER_NO_DX": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien; ma_quy_tac=LAB_NEED_BOTULINUM_BLADDER_NO_DX"
 },
 "LAB_NEED_HYPERBARIC_OXYGEN_NO_WOUND": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien; ma_quy_tac=LAB_NEED_HYPERBARIC_OXYGEN_NO_WOUND"
 },
 "LAB_NEED_SWALLOW_TRAINING_NO_DX": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien; ma_quy_tac=LAB_NEED_SWALLOW_TRAINING_NO_DX"
 },
 "LAB_NEED_VORTEX_BATH_NO_SUDECK": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien; ma_quy_tac=LAB_NEED_VORTEX_BATH_NO_SUDECK"
 },
 "LAB_NEED_MRI_LIVER_SPECIFIC_CONTRAST_NO_PLAIN_MRI": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien; ma_quy_tac=LAB_NEED_MRI_LIVER_SPECIFIC_CONTRAST_NO_PLAIN_MRI"
 },
 "LAB_NEED_ANTIBODY_IDENTIFICATION_NO_SCREENING": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien; ma_quy_tac=LAB_NEED_ANTIBODY_IDENTIFICATION_NO_SCREENING"
 },
 "LAB_NEED_Y90_MICROSPHERE_NO_LIVER_CANCER": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=vtyt_co_dieu_kien; ma_quy_tac=LAB_NEED_Y90_MICROSPHERE_NO_LIVER_CANCER"
 },
 "LAB_NEED_CATIONIC_EMULSION_NO_OCULAR_SURFACE_PROCEDURE": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=vtyt_co_dieu_kien; ma_quy_tac=LAB_NEED_CATIONIC_EMULSION_NO_OCULAR_SURFACE_PROCEDURE"
 },
 "LAB_NEED_AORTIC_ROOT_VALVE_NO_ROOT_DX": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien; ma_quy_tac=LAB_NEED_AORTIC_ROOT_VALVE_NO_ROOT_DX"
 },
 "LAB_NEED_PULMONARY_VALVE_CONDUIT_NO_DX": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien; ma_quy_tac=LAB_NEED_PULMONARY_VALVE_CONDUIT_NO_DX"
 },
 "LAB_NEED_HLA_TYPING_NO_TRANSPLANT": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien; ma_quy_tac=LAB_NEED_HLA_TYPING_NO_TRANSPLANT"
 },
 "LAB_NEED_CD25_NO_HLH_OR_TRANSPLANT": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien; ma_quy_tac=LAB_NEED_CD25_NO_HLH_OR_TRANSPLANT"
 },
 "LAB_NEED_C_DIFFICILE_NO_DIARRHEA": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien; ma_quy_tac=LAB_NEED_C_DIFFICILE_NO_DIARRHEA"
 },
 "LAB_NEED_COLONY_CULTURE_NO_DX": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien; ma_quy_tac=LAB_NEED_COLONY_CULTURE_NO_DX"
 },
 "LAB_NEED_SUBGLOTTIC_ETT_NO_VENTILATION": {
  "topic": "VT_SC",
  "config": "ma_chuyen_de=VT_SC; chi_phi=VT; sai_sot=SC; nhom=vtyt_dieu_kien_TT24_2025; can_cu=TT24_2025_Dieu1_khoan6b; ma_quy_tac=LAB_NEED_SUBGLOTTIC_ETT_NO_VENTILATION"
 },
 "LAB_NEED_CLOSED_DRAIN_SET_NO_CRANIAL_SURGERY": {
  "topic": "VT_SC",
  "config": "ma_chuyen_de=VT_SC; chi_phi=VT; sai_sot=SC; nhom=vtyt_dieu_kien_TT24_2025; can_cu=TT24_2025_Dieu1_khoan6b; ma_quy_tac=LAB_NEED_CLOSED_DRAIN_SET_NO_CRANIAL_SURGERY"
 },
 "LAB_NEED_DEEP_BRAIN_STIM_NO_PARKINSON_PROCEDURE": {
  "topic": "VT_SC",
  "config": "ma_chuyen_de=VT_SC; chi_phi=VT; sai_sot=SC; nhom=vtyt_dieu_kien_TT24_2025; can_cu=TT24_2025_Dieu1_khoan6b; ma_quy_tac=LAB_NEED_DEEP_BRAIN_STIM_NO_PARKINSON_PROCEDURE"
 },
 "DRUG_INDIC_GALANMER_NOT_B12_ANEMIA": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; ma_quy_tac=DRUG_INDIC_GALANMER_NOT_B12_ANEMIA"
 },
 "DRUG_INDIC_OBIKITON_NOT_MALNUTRITION": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; ma_quy_tac=DRUG_INDIC_OBIKITON_NOT_MALNUTRITION"
 },
 "DRUG_INDIC_CALCIUM_SUPPLEMENT_NO_DEFICIENCY_DX": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; ma_quy_tac=DRUG_INDIC_CALCIUM_SUPPLEMENT_NO_DEFICIENCY_DX"
 },
 "LAB_NEED_EGD_WITH_HEART_FAILURE": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien; ma_quy_tac=LAB_NEED_EGD_WITH_HEART_FAILURE"
 },
 "LAB_NEED_RESPIRATORY_KINESITHERAPY_NO_CHRONIC_LUNG_DX": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien; ma_quy_tac=LAB_NEED_RESPIRATORY_KINESITHERAPY_NO_CHRONIC_LUNG_DX"
 },
 "LAB_NEED_TEE_NO_CARDIAC_INDICATION": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien_chi_dinh; doi_chieu=ICD_va_ho_so; ma_quy_tac=LAB_NEED_TEE_NO_CARDIAC_INDICATION"
 },
 "LAB_NEED_BODY_PLETHYSMOGRAPHY_NO_DX": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_co_dieu_kien_chi_dinh; doi_chieu=ICD_va_ho_so; ma_quy_tac=LAB_NEED_BODY_PLETHYSMOGRAPHY_NO_DX"
 },
 "LAB_NEED_EEG_NO_NEURO_DX": {
  "topic": "XN_SC",
  "config": "ma_chuyen_de=XN_SC; chi_phi=XN; sai_sot=SC; nhom=chi_dinh_xet_nghiem_thuoc; doi_chieu=ICD_va_dich_vu_dieu_tri; ma_quy_tac=LAB_NEED_EEG_NO_NEURO_DX"
 },
 "DRUG_INDIC_COMPOUND_NUTRITION_RENAL_ORAL": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_TT37_2024_QD5948; ma_quy_tac=DRUG_INDIC_COMPOUND_NUTRITION_RENAL_ORAL"
 },
 "DRUG_INDIC_GINKGO_OUT_OF_SCOPE": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; ma_quy_tac=DRUG_INDIC_GINKGO_OUT_OF_SCOPE"
 },
 "DRUG_INDIC_GLUTATHIONE_OUT_OF_SCOPE": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; ma_quy_tac=DRUG_INDIC_GLUTATHIONE_OUT_OF_SCOPE"
 },
 "DRUG_INDIC_GALANTAMINE_INJ_OUT_OF_SCOPE": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; ma_quy_tac=DRUG_INDIC_GALANTAMINE_INJ_OUT_OF_SCOPE"
 },
 "DRUG_INDIC_GALANTAMINE_ORAL_NOT_ALZHEIMER": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; ma_quy_tac=DRUG_INDIC_GALANTAMINE_ORAL_NOT_ALZHEIMER"
 },
 "DRUG_INDIC_TACROLIMUS_OUT_OF_SCOPE": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; ma_quy_tac=DRUG_INDIC_TACROLIMUS_OUT_OF_SCOPE"
 },
 "DRUG_INDIC_RITUXIMAB_NOT_NHL": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; ma_quy_tac=DRUG_INDIC_RITUXIMAB_NOT_NHL"
 },
 "DRUG_INDIC_ZOLEDRONIC_OUT_OF_SCOPE": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; ma_quy_tac=DRUG_INDIC_ZOLEDRONIC_OUT_OF_SCOPE"
 },
 "DRUG_INDIC_IMMUNE_GLOBULIN_OUT_OF_SCOPE": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; ma_quy_tac=DRUG_INDIC_IMMUNE_GLOBULIN_OUT_OF_SCOPE"
 },
 "DRUG_INDIC_GLUCOSAMINE_NOT_KNEE_OA": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_TT37_2024_QD5948; ma_quy_tac=DRUG_INDIC_GLUCOSAMINE_NOT_KNEE_OA"
 },
 "DRUG_CONTRA_DIACEREIN_OUT_OF_SCOPE": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_TT37_2024_QD5948; ma_quy_tac=DRUG_CONTRA_DIACEREIN_OUT_OF_SCOPE"
 },
 "DRUG_INDIC_NIMODIPINE_NOT_SAH": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_TT37_2024_QD5948; ma_quy_tac=DRUG_INDIC_NIMODIPINE_NOT_SAH"
 },
 "DRUG_INDIC_PIRACETAM_INJ_NOT_MYOCLONUS": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_TT37_2024_QD5948; ma_quy_tac=DRUG_INDIC_PIRACETAM_INJ_NOT_MYOCLONUS"
 },
 "DRUG_INDIC_VINPOCETINE_NOT_VASCULAR_DEMENTIA": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_TT37_2024_QD5948; ma_quy_tac=DRUG_INDIC_VINPOCETINE_NOT_VASCULAR_DEMENTIA"
 },
 "DRUG_INDIC_THIOCTIC_NOT_DIABETIC_NEUROPATHY": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_TT37_2024_QD5948; ma_quy_tac=DRUG_INDIC_THIOCTIC_NOT_DIABETIC_NEUROPATHY"
 },
 "DRUG_INDIC_ALFUZOSIN_NOT_BPH": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_TT37_2024_QD5948; ma_quy_tac=DRUG_INDIC_ALFUZOSIN_NOT_BPH"
 },
 "DRUG_INDIC_ORNITHINE_ASPARTATE_NOT_HEPATIC_ENCEPHALOPATHY": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_TT37_2024_QD5948; ma_quy_tac=DRUG_INDIC_ORNITHINE_ASPARTATE_NOT_HEPATIC_ENCEPHALOPATHY"
 },
 "DRUG_INDIC_AMINOLEBAN_NOT_HEPATIC_ENCEPHALOPATHY": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_TT37_2024_QD5948; ma_quy_tac=DRUG_INDIC_AMINOLEBAN_NOT_HEPATIC_ENCEPHALOPATHY"
 },
 "DRUG_INDIC_SILYMARIN_NOT_LIVER": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_TT37_2024_QD5948; ma_quy_tac=DRUG_INDIC_SILYMARIN_NOT_LIVER"
 },
 "DRUG_INDIC_MECLOFENOXATE_OUT_OF_SCOPE": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_TT37_2024_QD5948; ma_quy_tac=DRUG_INDIC_MECLOFENOXATE_OUT_OF_SCOPE"
 },
 "DRUG_INDIC_PEPTIDE_NEURO_OUT_OF_SCOPE": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_TT37_2024_QD5948; ma_quy_tac=DRUG_INDIC_PEPTIDE_NEURO_OUT_OF_SCOPE"
 },
 "DRUG_INDIC_ACID_SUPPRESSION_NO_GI_DX": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_TT37_2024_QD5948; ma_quy_tac=DRUG_INDIC_ACID_SUPPRESSION_NO_GI_DX"
 },
 "DRUG_INDIC_GABAPENTIN_PREGABALIN_OUT_OF_SCOPE": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; ma_quy_tac=DRUG_INDIC_GABAPENTIN_PREGABALIN_OUT_OF_SCOPE"
 },
 "DRUG_INDIC_ITOPRIDE_NOT_GASTRITIS": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; ma_quy_tac=DRUG_INDIC_ITOPRIDE_NOT_GASTRITIS"
 },
 "DRUG_INDIC_OSELTAMIVIR_NOT_INFLUENZA": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; ma_quy_tac=DRUG_INDIC_OSELTAMIVIR_NOT_INFLUENZA"
 },
 "DRUG_INDIC_PROSTATE_HERBAL_NOT_BPH": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; ma_quy_tac=DRUG_INDIC_PROSTATE_HERBAL_NOT_BPH"
 },
 "DRUG_INDIC_SGLT2_NOT_DM_CKD_HF": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; ma_quy_tac=DRUG_INDIC_SGLT2_NOT_DM_CKD_HF"
 },
 "DRUG_INDIC_FLUNARIZINE_NOT_MIGRAINE": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; ma_quy_tac=DRUG_INDIC_FLUNARIZINE_NOT_MIGRAINE"
 },
 "DRUG_CONTRA_ETORICOXIB_CONTRAINDICATED": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; ma_quy_tac=DRUG_CONTRA_ETORICOXIB_CONTRAINDICATED"
 },
 "DRUG_CONTRA_FLUOROQUINOLONE_EPILEPSY_CONTRAINDICATED": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; ma_quy_tac=DRUG_CONTRA_FLUOROQUINOLONE_EPILEPSY_CONTRAINDICATED"
 },
 "DRUG_CONTRA_CODEINE_ASTHMA_CONTRAINDICATED": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; ma_quy_tac=DRUG_CONTRA_CODEINE_ASTHMA_CONTRAINDICATED"
 },
 "DRUG_CONTRA_MELANOV_RENAL_CONTRAINDICATED": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; ma_quy_tac=DRUG_CONTRA_MELANOV_RENAL_CONTRAINDICATED"
 },
 "DRUG_DOSE_OVER_LABEL_MAX": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; ma_quy_tac=DRUG_DOSE_OVER_LABEL_MAX"
 },
 "DRUG_CLAVULANIC_OVER_200MG": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; ma_quy_tac=DRUG_CLAVULANIC_OVER_200MG"
 },
 "DRUG_SR_XR_MR_SPLIT_DOSE": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; ma_quy_tac=DRUG_SR_XR_MR_SPLIT_DOSE"
 },
 "DRUG_CONTRA_CORYOL_CONTRAINDICATED": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_TT37_2024_QD5948; ma_quy_tac=DRUG_CONTRA_CORYOL_CONTRAINDICATED"
 },
 "DRUG_CONTRA_VITAMIN_3B_IN_MALIGNANCY": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_TT37_2024_QD5948; ma_quy_tac=DRUG_CONTRA_VITAMIN_3B_IN_MALIGNANCY"
 },
 "DRUG_CONTRA_URSODEOXYCHOLIC_CONTRAINDICATED": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_TT37_2024_QD5948; ma_quy_tac=DRUG_CONTRA_URSODEOXYCHOLIC_CONTRAINDICATED"
 },
 "DRUG_CONTRA_METFORMIN_CONTRAINDICATED": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_TT37_2024_QD5948; ma_quy_tac=DRUG_CONTRA_METFORMIN_CONTRAINDICATED"
 },
 "DRUG_CONTRA_TRIMETAZIDINE_CONTRAINDICATED": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_TT37_2024_QD5948; ma_quy_tac=DRUG_CONTRA_TRIMETAZIDINE_CONTRAINDICATED"
 },
 "DRUG_INDIC_TRIMETAZIDINE_NOT_ANGINA": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_TT37_2024_QD5948; ma_quy_tac=DRUG_INDIC_TRIMETAZIDINE_NOT_ANGINA"
 },
 "DRUG_INDIC_TOLPERISONE_NOT_POST_STROKE_SPASTICITY": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_TT37_2024_QD5948; ma_quy_tac=DRUG_INDIC_TOLPERISONE_NOT_POST_STROKE_SPASTICITY"
 },
 "DRUG_INDIC_ERLOTINIB_NOT_NSCLC": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_TT37_2024_QD5948; ma_quy_tac=DRUG_INDIC_ERLOTINIB_NOT_NSCLC"
 },
 "DRUG_INDIC_SILIBININ_NOT_MUSHROOM_POISONING": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=VBHN15_2024; ma_quy_tac=DRUG_INDIC_SILIBININ_NOT_MUSHROOM_POISONING"
 },
 "DRUG_INDIC_SUCCIMER_NOT_LEAD_POISONING": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=VBHN15_2024; ma_quy_tac=DRUG_INDIC_SUCCIMER_NOT_LEAD_POISONING"
 },
 "DRUG_INDIC_SUGAMMADEX_NO_QUALIFYING_DX": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=VBHN15_2024; ma_quy_tac=DRUG_INDIC_SUGAMMADEX_NO_QUALIFYING_DX"
 },
 "DRUG_INDIC_GEFITINIB_NOT_NSCLC": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=VBHN15_2024; ma_quy_tac=DRUG_INDIC_GEFITINIB_NOT_NSCLC"
 },
 "DRUG_INDIC_IMATINIB_NOT_CML_GIST": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=VBHN15_2024; ma_quy_tac=DRUG_INDIC_IMATINIB_NOT_CML_GIST"
 },
 "DRUG_INDIC_NILOTINIB_NOT_CML": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=VBHN15_2024; ma_quy_tac=DRUG_INDIC_NILOTINIB_NOT_CML"
 },
 "DRUG_INDIC_BENDAMUSTINE_OUT_OF_SCOPE": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=VBHN15_2024; ma_quy_tac=DRUG_INDIC_BENDAMUSTINE_OUT_OF_SCOPE"
 },
 "DRUG_INDIC_CETUXIMAB_OUT_OF_SCOPE": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=VBHN15_2024; ma_quy_tac=DRUG_INDIC_CETUXIMAB_OUT_OF_SCOPE"
 },
 "DRUG_INDIC_VALGANCICLOVIR_NOT_CMV_TRANSPLANT": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=VBHN15_2024; ma_quy_tac=DRUG_INDIC_VALGANCICLOVIR_NOT_CMV_TRANSPLANT"
 },
 "DRUG_INDIC_APIXABAN_NOT_COVID": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=VBHN15_2024; ma_quy_tac=DRUG_INDIC_APIXABAN_NOT_COVID"
 },
 "DRUG_INDIC_MOLNUPIRAVIR_NOT_COVID": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=VBHN15_2024; ma_quy_tac=DRUG_INDIC_MOLNUPIRAVIR_NOT_COVID"
 },
 "DRUG_INDIC_ELTROMBOPAG_NOT_ITP": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=VBHN15_2024; ma_quy_tac=DRUG_INDIC_ELTROMBOPAG_NOT_ITP"
 },
 "DRUG_INDIC_TRASTUZUMAB_NOT_HER2_CANCER": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_TT37_2024_QD5948; ma_quy_tac=DRUG_INDIC_TRASTUZUMAB_NOT_HER2_CANCER"
 },
 "DRUG_INDIC_SORAFENIB_NOT_HCC_THYROID": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_TT37_2024_QD5948; ma_quy_tac=DRUG_INDIC_SORAFENIB_NOT_HCC_THYROID"
 },
 "DRUG_CONTRA_IVABRADINE_CONTRAINDICATED": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_TT37_2024_QD5948; ma_quy_tac=DRUG_CONTRA_IVABRADINE_CONTRAINDICATED"
 },
 "DRUG_CONTRA_GLICLAZIDE_METFORMIN_CONTRAINDICATED": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_TT37_2024_QD5948; ma_quy_tac=DRUG_CONTRA_GLICLAZIDE_METFORMIN_CONTRAINDICATED"
 },
 "DRUG_CONTRA_DICLOFENAC_CONTRAINDICATED": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_TT37_2024_QD5948; ma_quy_tac=DRUG_CONTRA_DICLOFENAC_CONTRAINDICATED"
 },
 "DRUG_CONTRA_CALCIUM_VITAMIN_D_CONTRAINDICATED": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_TT37_2024_QD5948; ma_quy_tac=DRUG_CONTRA_CALCIUM_VITAMIN_D_CONTRAINDICATED"
 },
 "DRUG_SAFETY_ICD": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_TT37_2024_QD5948; ma_quy_tac=DRUG_SAFETY_ICD"
 },
 "DRUG_P0_SOURCE_REVIEW": {
  "topic": "TH_SC",
  "config": "nguon=noi_bo_chua_xac_minh; doi_chieu=so_dang_ky_ten_thuoc_ICD_tuoi_hoat_chat_duong_dung; xu_ly=can_doi_chieu_khong_tien"
 },
 "DRUG_SAFETY_AGE": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=TT20_2022_TT37_2024_QD5948; ma_quy_tac=DRUG_SAFETY_AGE"
 },
 "DRUG_SAFETY_PAIR": {
  "topic": "TH_CN",
  "config": "ma_chuyen_de=TH_CN; chi_phi=TH; sai_sot=CN; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu_chuyen_mon=QD5948_2021; pham_vi=cung_ngay_y_lenh_hoac_ngay_thuc_hien_hoac_khoang_ke_dung_giao_nhau; xu_ly=can_doi_chieu_khong_tu_dong_xuat_toan; ma_quy_tac=DRUG_SAFETY_PAIR"
 },
 "DRUG_AGE_MAX_METHYLPHENIDATE": {
  "topic": "TH_SQ",
  "config": "ma_chuyen_de=TH_SQ; chi_phi=TH; sai_sot=SQ; nhom=chi_dinh_chong_chi_dinh_thuoc; can_cu=VBHN15_2024; ma_quy_tac=DRUG_AGE_MAX_METHYLPHENIDATE"
 },
 "LAB_AFB_OVER_2_PER_DAY": {
  "topic": "XN_SQ",
  "config": "ma_chuyen_de=XN_SQ; chi_phi=XN; sai_sot=SQ; nhom=thong_bao_BHXH_BYT; ma_quy_tac=LAB_AFB_OVER_2_PER_DAY; xu_ly=can_doi_chieu_khong_tien"
 },
 "LAB_CROSSMATCH_OVER_UNITS": {
  "topic": "XN_SQ",
  "config": "ma_chuyen_de=XN_SQ; chi_phi=XN; sai_sot=SQ; nhom=thong_bao_BHXH_BYT; ma_quy_tac=LAB_CROSSMATCH_OVER_UNITS; xu_ly=can_doi_chieu_khong_tien"
 },
 "LAB_PROCALCITONIN_OVER_ONCE_PER_DAY": {
  "topic": "XN_KC",
  "config": "ma_chuyen_de=XN_KC; chi_phi=XN; sai_sot=KH; nhom=thong_bao_BHXH_BYT; ma_quy_tac=LAB_PROCALCITONIN_OVER_ONCE_PER_DAY; xu_ly=can_doi_chieu_khong_tien"
 },
 "VTYT_IV_CATHETER_OVER_DAYS": {
  "topic": "VT_SQ",
  "config": "ma_chuyen_de=VT_SQ; chi_phi=VT; sai_sot=SQ; nhom=thong_bao_BHXH_BYT; ma_quy_tac=VTYT_IV_CATHETER_OVER_DAYS"
 },
 "DVKT_PLEURAL_SUCTION_OVER_ONCE_PER_DAY": {
  "topic": "DV_SQ",
  "config": "ma_chuyen_de=DV_SQ; chi_phi=DV; sai_sot=SQ; nhom=thong_bao_BHXH_BYT; ma_quy_tac=DVKT_PLEURAL_SUCTION_OVER_ONCE_PER_DAY"
 },
 "DVKT_CLOSED_SUCTION_OVER_BED_DAYS": {
  "topic": "DV_SQ",
  "config": "ma_chuyen_de=DV_SQ; chi_phi=DV; sai_sot=SQ; nhom=thong_bao_BHXH_BYT; ma_quy_tac=DVKT_CLOSED_SUCTION_OVER_BED_DAYS"
 },
 "DVKT_CLOSED_SUCTION_NO_AIRWAY_DEVICE": {
  "topic": "DV_SQ",
  "config": "ma_chuyen_de=DV_SQ; chi_phi=DV; sai_sot=SQ; nhom=thong_bao_BHXH_BYT; ma_quy_tac=DVKT_CLOSED_SUCTION_NO_AIRWAY_DEVICE"
 },
 "DRUG_INDIC_ALBUMIN_NOT_SHOCK_ARDS": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; ma_quy_tac=DRUG_INDIC_ALBUMIN_NOT_SHOCK_ARDS"
 },
 "DRUG_PAY_RATIO_OVER_CAP": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=ty_le_thanh_toan_thuoc; ma_quy_tac=DRUG_PAY_RATIO_OVER_CAP"
 },
 "DRUG_MEGLUMIN_SUCCINATE_OVER_11_DAYS": {
  "topic": "TH_SQ",
  "config": "ma_chuyen_de=TH_SQ; chi_phi=TH; sai_sot=SQ; nhom=thong_bao_BHXH_BYT; ma_quy_tac=DRUG_MEGLUMIN_SUCCINATE_OVER_11_DAYS"
 },
 "LAB_NEED_PRO_BNP_NO_HEART_FAILURE": {
  "topic": "XN_SC",
  "config": "ma_chuyen_de=XN_SC; chi_phi=XN; sai_sot=SC; nhom=chi_dinh_xet_nghiem_thuoc; ma_quy_tac=LAB_NEED_PRO_BNP_NO_HEART_FAILURE"
 },
 "LAB_NEED_BNP_NO_HEART_FAILURE_RENAL": {
  "topic": "XN_SC",
  "config": "ma_chuyen_de=XN_SC; chi_phi=XN; sai_sot=SC; nhom=chi_dinh_xet_nghiem_thuoc; ma_quy_tac=LAB_NEED_BNP_NO_HEART_FAILURE_RENAL"
 },
 "LAB_NEED_CKMB_NO_MYOCARDIAL_INJURY": {
  "topic": "XN_SC",
  "config": "ma_chuyen_de=XN_SC; chi_phi=XN; sai_sot=SC; nhom=chi_dinh_xet_nghiem_thuoc; ma_quy_tac=LAB_NEED_CKMB_NO_MYOCARDIAL_INJURY"
 },
 "LAB_NEED_PIVKA_NO_LIVER_TUMOR": {
  "topic": "XN_SC",
  "config": "ma_chuyen_de=XN_SC; chi_phi=XN; sai_sot=SC; nhom=chi_dinh_xet_nghiem_thuoc; ma_quy_tac=LAB_NEED_PIVKA_NO_LIVER_TUMOR"
 },
 "LAB_NEED_COOMBS_NO_HEMOLYSIS": {
  "topic": "XN_SC",
  "config": "ma_chuyen_de=XN_SC; chi_phi=XN; sai_sot=SC; nhom=chi_dinh_xet_nghiem_thuoc; ma_quy_tac=LAB_NEED_COOMBS_NO_HEMOLYSIS"
 },
 "DRUG_AGE_COLISTIN_UNDER_2_MONTHS": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=chi_dinh_chong_chi_dinh_thuoc; ma_quy_tac=DRUG_AGE_COLISTIN_UNDER_2_MONTHS"
 },
 "LAB_LDL_WITH_LIPID_PANEL": {
  "topic": "XN_KH",
  "config": "ma_chuyen_de=XN_KH; chi_phi=XN; sai_sot=KH; nhom=thong_bao_BHXH_BYT; ma_quy_tac=LAB_LDL_WITH_LIPID_PANEL; xu_ly=can_doi_chieu_khong_tien"
 },
 "LAB_GLOBULIN_WITH_PROTEIN_ALBUMIN": {
  "topic": "XN_KH",
  "config": "ma_chuyen_de=XN_KH; chi_phi=XN; sai_sot=KH; nhom=thong_bao_BHXH_BYT; ma_quy_tac=LAB_GLOBULIN_WITH_PROTEIN_ALBUMIN; xu_ly=can_doi_chieu_khong_tien"
 },
 "LAB_BILIRUBIN_INDIRECT_WITH_TOTAL_DIRECT": {
  "topic": "XN_KH",
  "config": "ma_chuyen_de=XN_KH; chi_phi=XN; sai_sot=KH; nhom=thong_bao_BHXH_BYT; ma_quy_tac=LAB_BILIRUBIN_INDIRECT_WITH_TOTAL_DIRECT; xu_ly=can_doi_chieu_khong_tien"
 },
 "LAB_AG_RATIO_WITH_ALBUMIN_GLOBULIN": {
  "topic": "XN_ST",
  "config": "ma_chuyen_de=XN_ST; chi_phi=XN; sai_sot=ST; nhom=thong_bao_BHXH_BYT; ma_quy_tac=LAB_AG_RATIO_WITH_ALBUMIN_GLOBULIN; xu_ly=can_doi_chieu_khong_tien"
 },
 "LAB_CRP_WITH_PROCALCITONIN": {
  "topic": "XN_KH",
  "config": "ma_chuyen_de=XN_KH; chi_phi=XN; sai_sot=KH; nhom=thong_bao_BHXH_BYT; ma_quy_tac=LAB_CRP_WITH_PROCALCITONIN; xu_ly=can_doi_chieu_khong_tien"
 },
 "VTYT_IOL_OVER_EYES": {
  "topic": "VT_SQ",
  "config": "ma_chuyen_de=VT_SQ; chi_phi=VT; sai_sot=SQ; nhom=vtyt_tbyt_mau; can_cu=TT04_2017_TT24_2025_TT15_2023; ma_quy_tac=VTYT_IOL_OVER_EYES"
 },
 "BLOOD_PRICE_OVER_MAX": {
  "topic": "VT_AG",
  "config": "ma_chuyen_de=VT_AG; chi_phi=VT; sai_sot=AG; nhom=vtyt_tbyt_mau; can_cu=QD3833_2024_TT15_2023; ma_quy_tac=BLOOD_PRICE_OVER_MAX"
 },
 "VTYT_IOL_OVER_PRICE_CAP": {
  "topic": "VT_AG",
  "config": "ma_chuyen_de=VT_AG; chi_phi=VT; sai_sot=AG; nhom=vtyt_tbyt_mau; can_cu=TT04_2017_TT24_2025_TT15_2023; ma_quy_tac=VTYT_IOL_OVER_PRICE_CAP"
 },
 "VTYT_STENT_MULTI_PAYMENT": {
  "topic": "VT_ST",
  "config": "ma_chuyen_de=VT_ST; chi_phi=VT; sai_sot=ST; nhom=vtyt_tbyt_mau; can_cu=TT24_2025_Dieu1_khoan3b; pham_vi=tung_lan_dat_stent; xu_ly=can_doi_chieu_khong_tien; ma_quy_tac=VTYT_STENT_MULTI_PAYMENT"
 },
 "VTYT_PL01_OVER_PAY_CAP": {
  "topic": "VT_ST",
  "config": "ma_chuyen_de=VT_ST; chi_phi=VT; sai_sot=ST; nhom=vtyt_tbyt_mau; can_cu=VBHN14_PL01_cot5; pham_vi=tung_stent; xu_ly=chi_bao_khi_so_quy_thanh_toan_vuot_muc; ma_quy_tac=VTYT_PL01_OVER_PAY_CAP"
 },
 "VTYT_TOTAL_OVER_45_SALARY": {
  "topic": "VT_SQ",
  "config": "ma_chuyen_de=VT_SQ; chi_phi=VT; sai_sot=SQ; nhom=vtyt_tbyt_mau; can_cu=TT24_2025_Dieu1_khoan3a_ND161_2026; pham_vi=tung_lan_DVKT; xu_ly=sang_loc_theo_ngay_khong_tien; ma_quy_tac=VTYT_TOTAL_OVER_45_SALARY"
 },
 "PTTT_MULTI_PROCEDURE_RATIO": {
  "topic": "PT_ST",
  "config": "ma_chuyen_de=PT_ST; chi_phi=PT; sai_sot=ST; nhom=pttt_cdha; can_cu=TT39_2024_Dieu4d_khoan2; xu_ly=can_doi_chieu_khong_tien; ma_quy_tac=PTTT_MULTI_PROCEDURE_RATIO"
 },
 "PTTT_ENDODONTIC_NO_XRAY": {
  "topic": "PT_SC",
  "config": "ma_chuyen_de=PT_SC; chi_phi=PT; sai_sot=SC; nhom=pttt_cdha; can_cu=TT35_2016_TT39_2024_chuyen_de; ma_quy_tac=PTTT_ENDODONTIC_NO_XRAY"
 },
 "CDHA_US_AFTER_DELIVERY": {
  "topic": "CD_SC",
  "config": "ma_chuyen_de=CD_SC; chi_phi=CD; sai_sot=SC; nhom=pttt_cdha; can_cu=TT35_2016_TT39_2024_chuyen_de; ma_quy_tac=CDHA_US_AFTER_DELIVERY"
 },
 "CDHA_CT64_MULTI_PER_DAY": {
  "topic": "CD_TK",
  "config": "ma_chuyen_de=CD_TK; chi_phi=CD; sai_sot=TK; nhom=pttt_cdha; can_cu=TT35_2016_TT39_2024_chuyen_de; ma_quy_tac=CDHA_CT64_MULTI_PER_DAY"
 },
 "DVKT_CHEMO_INPATIENT_OUTPATIENT_PRICE": {
  "topic": "DV_AG",
  "config": "ma_chuyen_de=DV_AG; chi_phi=DV; sai_sot=AG; nhom=pttt_cdha; ma_quy_tac=DVKT_CHEMO_INPATIENT_OUTPATIENT_PRICE; can_cu=TT22_2023_PL3_STT1181_1182"
 },
 "CDHA_CT_CONTRAST_WITHOUT_DRUG": {
  "topic": "CD_TK",
  "config": "ma_chuyen_de=CD_TK; chi_phi=CD; sai_sot=TK; nhom=pttt_cdha; can_cu=TT35_2016_TT39_2024_chuyen_de; ma_quy_tac=CDHA_CT_CONTRAST_WITHOUT_DRUG"
 },
 "CDHA_INTERVAL_ULTRASOUND_ABDOMEN_90D": {
  "topic": "CD_KC",
  "config": "ma_chuyen_de=CD_KC; chi_phi=CD; sai_sot=KC; nhom=pttt_cdha; can_cu=TT35_2016_TT39_2024_chuyen_de; ma_quy_tac=CDHA_INTERVAL_ULTRASOUND_ABDOMEN_90D"
 },
 "CDHA_INTERVAL_ECG_90D_CHRONIC": {
  "topic": "CD_KC",
  "config": "ma_chuyen_de=CD_KC; chi_phi=CD; sai_sot=KC; nhom=pttt_cdha; can_cu=TT35_2016_TT39_2024_chuyen_de; ma_quy_tac=CDHA_INTERVAL_ECG_90D_CHRONIC"
 },
 "CDHA_INTERVAL_DEXA_2Y": {
  "topic": "CD_KC",
  "config": "ma_chuyen_de=CD_KC; chi_phi=CD; sai_sot=KC; nhom=pttt_cdha; can_cu=TT35_2016_TT39_2024_chuyen_de; ma_quy_tac=CDHA_INTERVAL_DEXA_2Y"
 },
 "CDHA_INTERVAL_PET_CT_1Y": {
  "topic": "CD_KC",
  "config": "ma_chuyen_de=CD_KC; chi_phi=CD; sai_sot=KC; nhom=pttt_cdha; can_cu=TT35_2016_TT39_2024_chuyen_de; ma_quy_tac=CDHA_INTERVAL_PET_CT_1Y"
 },
 "REF_DRUG_NOT_IN_CATALOG": {
  "topic": "TH_DM",
  "config": "ma_chuyen_de=TH_DM; chi_phi=TH; sai_sot=DM; nhom=doi_chieu_danh_muc_tham_chieu; ma_quy_tac=REF_DRUG_NOT_IN_CATALOG"
 },
 "REF_VTYT_NOT_IN_CATALOG": {
  "topic": "VT_DM",
  "config": "ma_chuyen_de=VT_DM; chi_phi=VT; sai_sot=DM; nhom=doi_chieu_danh_muc_tham_chieu; ma_quy_tac=REF_VTYT_NOT_IN_CATALOG"
 },
 "REF_VTYT_PAY_SEPARATELY": {
  "topic": "VT_CC",
  "config": "ma_chuyen_de=VT_CC; chi_phi=VT; sai_sot=CC; nhom=doi_chieu_danh_muc_tham_chieu; ma_quy_tac=REF_VTYT_PAY_SEPARATELY"
 },
 "REF_VTYT_NO_PROCEDURE": {
  "topic": "VT_CC",
  "config": "ma_chuyen_de=VT_CC; chi_phi=VT; sai_sot=CC; nhom=doi_chieu_danh_muc_tham_chieu; ma_quy_tac=REF_VTYT_NO_PROCEDURE"
 },
 "REF_VTYT_OVER_LIMIT": {
  "topic": "VT_SQ",
  "config": "ma_chuyen_de=VT_SQ; chi_phi=VT; sai_sot=SQ; nhom=doi_chieu_danh_muc_tham_chieu; ma_quy_tac=REF_VTYT_OVER_LIMIT"
 },
 "REF_EQUIP_UNKNOWN_DEVICE": {
  "topic": "DV_DM",
  "config": "ma_chuyen_de=DV_DM; chi_phi=DV; sai_sot=DM; nhom=doi_chieu_danh_muc_tham_chieu; ma_quy_tac=REF_EQUIP_UNKNOWN_DEVICE"
 },
 "REF_EQUIP_NO_DEVICE": {
  "topic": "DV_KH",
  "config": "ma_chuyen_de=DV_KH; chi_phi=DV; sai_sot=KH; nhom=doi_chieu_danh_muc_tham_chieu; ma_quy_tac=REF_EQUIP_NO_DEVICE"
 },
 "REF_EQUIP_INSPECTION_EXPIRED": {
  "topic": "DV_SQ",
  "config": "ma_chuyen_de=DV_SQ; chi_phi=DV; sai_sot=SQ; nhom=doi_chieu_danh_muc_tham_chieu; ma_quy_tac=REF_EQUIP_INSPECTION_EXPIRED"
 },
 "REF_EQUIP_OVER_CAPACITY": {
  "topic": "DV_ST",
  "config": "ma_chuyen_de=DV_ST; chi_phi=DV; sai_sot=ST; nhom=doi_chieu_danh_muc_tham_chieu; ma_quy_tac=REF_EQUIP_OVER_CAPACITY"
 },
 "REF_STAFF_UNKNOWN": {
  "topic": "DV_DM",
  "config": "ma_chuyen_de=DV_DM; chi_phi=DV; sai_sot=DM; nhom=doi_chieu_danh_muc_tham_chieu; ma_quy_tac=REF_STAFF_UNKNOWN"
 },
 "REF_STAFF_LICENSE_EXPIRED": {
  "topic": "DV_SQ",
  "config": "ma_chuyen_de=DV_SQ; chi_phi=DV; sai_sot=SQ; nhom=doi_chieu_danh_muc_tham_chieu; ma_quy_tac=REF_STAFF_LICENSE_EXPIRED"
 },
 "REF_STAFF_OTHER_SITE": {
  "topic": "DV_KH",
  "config": "ma_chuyen_de=DV_KH; chi_phi=DV; sai_sot=KH; nhom=doi_chieu_danh_muc_tham_chieu; ma_quy_tac=REF_STAFF_OTHER_SITE; can_cu=Luat15_2023_Dieu36; xu_ly=can_doi_chieu_khong_tien"
 },
 "REF_STAFF_OUT_OF_SCOPE": {
  "topic": "DV_SQ",
  "config": "ma_chuyen_de=DV_SQ; chi_phi=DV; sai_sot=SQ; nhom=doi_chieu_danh_muc_tham_chieu; ma_quy_tac=REF_STAFF_OUT_OF_SCOPE; can_cu=ND96_2023_Dieu10_khoan3_TT32_2023_TT25_2026; xu_ly=can_doi_chieu_khong_tien"
 },
 "REF_STAFF_NOT_BHYT_REGISTERED": {
  "topic": "DV_DM",
  "config": "ma_chuyen_de=DV_DM; chi_phi=DV; sai_sot=DM; nhom=doi_chieu_danh_muc_tham_chieu; danh_sach_day_du; doi_chieu_hieu_luc_ngay_thuc_hien; xu_ly=can_doi_chieu; phap_ly=chua_xac_minh_dieu_khoan; ma_quy_tac=REF_STAFF_NOT_BHYT_REGISTERED"
 },
 "REF_STAFF_REG_DEPT_MISMATCH": {
  "topic": "DV_KH",
  "config": "ma_chuyen_de=DV_KH; chi_phi=DV; sai_sot=KH; nhom=doi_chieu_danh_muc_tham_chieu; doi_chieu_khoa_ngay_thuc_hien; ngoai_le_phan_cong_da_khai; xu_ly=can_doi_chieu; phap_ly=chua_xac_minh_dieu_khoan; ma_quy_tac=REF_STAFF_REG_DEPT_MISMATCH"
 },
 "REF_STAFF_REG_TIME_OUTSIDE": {
  "topic": "DV_KH",
  "config": "ma_chuyen_de=DV_KH; chi_phi=DV; sai_sot=KH; nhom=doi_chieu_danh_muc_tham_chieu; doi_chieu_khung_gio_ngay_thuc_hien; ngoai_le_phan_cong_da_khai; xu_ly=can_doi_chieu; phap_ly=chua_xac_minh_dieu_khoan; ma_quy_tac=REF_STAFF_REG_TIME_OUTSIDE"
 },
 "REF_CARD_OUTSIDE_VALIDITY": {
  "topic": "DL_SQ",
  "config": "ma_chuyen_de=DL_SQ; chi_phi=DL; sai_sot=SQ; nhom=doi_chieu_danh_muc_tham_chieu; ma_quy_tac=REF_CARD_OUTSIDE_VALIDITY"
 },
 "REF_CARD_MULTI_PER_PATIENT": {
  "topic": "DL_SQ",
  "config": "ma_chuyen_de=DL_SQ; chi_phi=DL; sai_sot=SQ; nhom=doi_chieu_danh_muc_tham_chieu; ma_quy_tac=REF_CARD_MULTI_PER_PATIENT"
 },
 "REF_LAB_METFORMIN_LOW_EGFR": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=doi_chieu_danh_muc_tham_chieu; ma_quy_tac=REF_LAB_METFORMIN_LOW_EGFR"
 },
 "REF_PTTT_NO_ANESTHESIA_PRICE": {
  "topic": "PT_AG",
  "config": "ma_chuyen_de=PT_AG; chi_phi=PT; sai_sot=AG; nhom=doi_chieu_danh_muc_tham_chieu; ma_quy_tac=REF_PTTT_NO_ANESTHESIA_PRICE"
 },
 "REF_PTTT_GT_PRICE_AVAILABLE": {
  "topic": "PT_AG",
  "config": "ma_chuyen_de=PT_AG; chi_phi=PT; sai_sot=AG; nhom=doi_chieu_danh_muc_tham_chieu; ma_quy_tac=REF_PTTT_GT_PRICE_AVAILABLE"
 },
 "REF_DRUG_GRADE_CONDITION": {
  "topic": "TH_SH",
  "config": "ma_chuyen_de=TH_SH; chi_phi=TH; sai_sot=SH; nhom=doi_chieu_danh_muc_tham_chieu; ma_quy_tac=REF_DRUG_GRADE_CONDITION"
 },
 "ADMIN_OUTPATIENT_EXAM_ONLY": {
  "topic": "TK_TK",
  "config": "ma_chuyen_de=TK_TK; chi_phi=TK; sai_sot=TK; nhom=hanh_chinh_ke_don_thoi_gian; ma_quy_tac=ADMIN_OUTPATIENT_EXAM_ONLY"
 },
 "ADMIN_STAFF_SAME_TIME_MULTI_PATIENT": {
  "topic": "DV_SQ",
  "config": "ma_chuyen_de=DV_SQ; chi_phi=DV; sai_sot=SQ; nhom=hanh_chinh_ke_don_thoi_gian; ma_quy_tac=ADMIN_STAFF_SAME_TIME_MULTI_PATIENT"
 },
 "ADMIN_DRUG_DAYS_OVER_LIMIT": {
  "topic": "TH_SQ",
  "config": "ma_chuyen_de=TH_SQ; chi_phi=TH; sai_sot=SQ; nhom=hanh_chinh_ke_don_thoi_gian; ma_quy_tac=ADMIN_DRUG_DAYS_OVER_LIMIT; xu_ly=can_doi_chieu_khong_tien"
 },
 "DVKT_PAIR_US_ABDOMEN_WITH_URO_GYN": {
  "topic": "CD_CN",
  "config": "ma_chuyen_de=CD_CN; chi_phi=CD; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_US_ABDOMEN_WITH_URO_GYN"
 },
 "DVKT_PAIR_DOPPLER_HEART_WITH_CONTRAST_ECHO": {
  "topic": "CD_CN",
  "config": "ma_chuyen_de=CD_CN; chi_phi=CD; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_thoi_diem_chi_dinh; ma_quy_tac=DVKT_PAIR_DOPPLER_HEART_WITH_CONTRAST_ECHO"
 },
 "DVKT_PAIR_UPPER_ENDOSCOPY_BIOPSY_AND_PLAIN": {
  "topic": "DV_CN",
  "config": "ma_chuyen_de=DV_CN; chi_phi=DV; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_UPPER_ENDOSCOPY_BIOPSY_AND_PLAIN"
 },
 "DVKT_PAIR_UPPER_ENDOSCOPY_WITH_INTERVENTION": {
  "topic": "DV_CN",
  "config": "ma_chuyen_de=DV_CN; chi_phi=DV; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_UPPER_ENDOSCOPY_WITH_INTERVENTION"
 },
 "DVKT_PAIR_COLON_ENDOSCOPY_WITH_GENERAL_ANESTHESIA": {
  "topic": "DV_CN",
  "config": "ma_chuyen_de=DV_CN; chi_phi=DV; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_COLON_ENDOSCOPY_WITH_GENERAL_ANESTHESIA"
 },
 "DVKT_PAIR_FNA_WITH_MGG_STAIN": {
  "topic": "XN_CN",
  "config": "ma_chuyen_de=XN_CN; chi_phi=XN; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_FNA_WITH_MGG_STAIN"
 },
 "DVKT_PAIR_BACTERIAL_AUTO_ID_AND_RESISTANCE": {
  "topic": "XN_CN",
  "config": "ma_chuyen_de=XN_CN; chi_phi=XN; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_BACTERIAL_AUTO_ID_AND_RESISTANCE"
 },
 "DVKT_PAIR_EAR_MEDICATION_WITH_WAX_REMOVAL": {
  "topic": "DV_CN",
  "config": "ma_chuyen_de=DV_CN; chi_phi=DV; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_EAR_MEDICATION_WITH_WAX_REMOVAL"
 },
 "DVKT_PAIR_BLADDER_WASH_WITH_CATHETER": {
  "topic": "DV_CN",
  "config": "ma_chuyen_de=DV_CN; chi_phi=DV; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_BLADDER_WASH_WITH_CATHETER"
 },
 "DVKT_PAIR_MASTOID_WITH_TYMPANOPLASTY": {
  "topic": "PT_CN",
  "config": "ma_chuyen_de=PT_CN; chi_phi=PT; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_MASTOID_WITH_TYMPANOPLASTY"
 },
 "DVKT_PAIR_CHOLECYSTECTOMY_WITH_LIVER_SURGERY": {
  "topic": "PT_CN",
  "config": "ma_chuyen_de=PT_CN; chi_phi=PT; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_CHOLECYSTECTOMY_WITH_LIVER_SURGERY"
 },
 "DVKT_PAIR_DOUGLAS_DRAIN_WITH_ABDOMINAL_SURGERY": {
  "topic": "PT_CN",
  "config": "ma_chuyen_de=PT_CN; chi_phi=PT; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_DOUGLAS_DRAIN_WITH_ABDOMINAL_SURGERY"
 },
 "DVKT_PAIR_TRACHEOSTOMY_WITH_THYROID_CARTILAGE_SURGERY": {
  "topic": "PT_CN",
  "config": "ma_chuyen_de=PT_CN; chi_phi=PT; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_TRACHEOSTOMY_WITH_THYROID_CARTILAGE_SURGERY"
 },
 "DVKT_PAIR_LYMPH_DISSECTION_WITH_LIVER_RESECTION": {
  "topic": "PT_CN",
  "config": "ma_chuyen_de=PT_CN; chi_phi=PT; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_LYMPH_DISSECTION_WITH_LIVER_RESECTION"
 },
 "DVKT_PAIR_LYMPH_DISSECTION_WITH_GASTRIC_SURGERY": {
  "topic": "PT_CN",
  "config": "ma_chuyen_de=PT_CN; chi_phi=PT; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_LYMPH_DISSECTION_WITH_GASTRIC_SURGERY"
 },
 "DVKT_PAIR_INGUINAL_HERNIA_WITH_SPERMATIC_CYST": {
  "topic": "PT_CN",
  "config": "ma_chuyen_de=PT_CN; chi_phi=PT; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_INGUINAL_HERNIA_WITH_SPERMATIC_CYST"
 },
 "DVKT_PAIR_LAPAROTOMY_WITH_ULCER_REPAIR": {
  "topic": "PT_CN",
  "config": "ma_chuyen_de=PT_CN; chi_phi=PT; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_LAPAROTOMY_WITH_ULCER_REPAIR"
 },
 "DVKT_PAIR_DURAL_REPAIR_WITH_BRAIN_TUMOR": {
  "topic": "PT_CN",
  "config": "ma_chuyen_de=PT_CN; chi_phi=PT; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_DURAL_REPAIR_WITH_BRAIN_TUMOR"
 },
 "DVKT_PAIR_JOINT_ASPIRATION_INJECTION_GOI": {
  "topic": "DV_ST",
  "config": "ma_chuyen_de=DV_ST; chi_phi=DV; sai_sot=ST; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_JOINT_ASPIRATION_INJECTION_GOI"
 },
 "DVKT_PAIR_JOINT_ASPIRATION_INJECTION_CO_TAY": {
  "topic": "DV_ST",
  "config": "ma_chuyen_de=DV_ST; chi_phi=DV; sai_sot=ST; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_JOINT_ASPIRATION_INJECTION_CO_TAY"
 },
 "DVKT_PAIR_JOINT_ASPIRATION_INJECTION_HANG": {
  "topic": "DV_ST",
  "config": "ma_chuyen_de=DV_ST; chi_phi=DV; sai_sot=ST; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_JOINT_ASPIRATION_INJECTION_HANG"
 },
 "DVKT_PAIR_SPINE_FIXATION_WITH_LIGAMENTUM_FLAVUM": {
  "topic": "PT_CN",
  "config": "ma_chuyen_de=PT_CN; chi_phi=PT; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_SPINE_FIXATION_WITH_LIGAMENTUM_FLAVUM"
 },
 "DVKT_PAIR_URETEROSCOPIC_LITHOTRIPSY_WITH_JJ": {
  "topic": "PT_CN",
  "config": "ma_chuyen_de=PT_CN; chi_phi=PT; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_URETEROSCOPIC_LITHOTRIPSY_WITH_JJ"
 },
 "DVKT_PAIR_BONE_GRAFT_WITH_OSTEOSYNTHESIS": {
  "topic": "PT_CN",
  "config": "ma_chuyen_de=PT_CN; chi_phi=PT; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_BONE_GRAFT_WITH_OSTEOSYNTHESIS"
 },
 "DVKT_PAIR_VALVE_MITRAL_WITH_AORTIC": {
  "topic": "PT_CN",
  "config": "ma_chuyen_de=PT_CN; chi_phi=PT; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_VALVE_MITRAL_WITH_AORTIC"
 },
 "DVKT_PAIR_VALVE_TRICUSPID_WITH_OTHER_CARDIAC": {
  "topic": "PT_CN",
  "config": "ma_chuyen_de=PT_CN; chi_phi=PT; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_VALVE_TRICUSPID_WITH_OTHER_CARDIAC"
 },
 "DVKT_PAIR_CABG_WITH_OTHER_CARDIAC": {
  "topic": "PT_CN",
  "config": "ma_chuyen_de=PT_CN; chi_phi=PT; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_CABG_WITH_OTHER_CARDIAC"
 },
 "DVKT_PAIR_PANCREATIC_ANASTOMOSIS_WITH_DISTAL_PANCREATECTOMY": {
  "topic": "PT_CN",
  "config": "ma_chuyen_de=PT_CN; chi_phi=PT; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_PANCREATIC_ANASTOMOSIS_WITH_DISTAL_PANCREATECTOMY"
 },
 "DVKT_PAIR_ENTROPION_WITH_ANESTHESIA": {
  "topic": "PT_CN",
  "config": "ma_chuyen_de=PT_CN; chi_phi=PT; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; can_cu=TT39_2024_Dieu4d_khoan11; ngoai_le=chuyen_khoa_mat; xu_ly=can_doi_chieu_khong_tien; ma_quy_tac=DVKT_PAIR_ENTROPION_WITH_ANESTHESIA"
 },
 "DVKT_PAIR_EMERGENCY_DIALYSIS_WITH_VENOUS_CATHETER": {
  "topic": "DV_CN",
  "config": "ma_chuyen_de=DV_CN; chi_phi=DV; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_EMERGENCY_DIALYSIS_WITH_VENOUS_CATHETER"
 },
 "DVKT_PAIR_BRONCHIAL_LAVAGE_WITH_BRONCHOSCOPY": {
  "topic": "DV_CN",
  "config": "ma_chuyen_de=DV_CN; chi_phi=DV; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_BRONCHIAL_LAVAGE_WITH_BRONCHOSCOPY"
 },
 "DVKT_PAIR_PACEMAKER_PROGRAMMING_WITH_ECG": {
  "topic": "DV_CN",
  "config": "ma_chuyen_de=DV_CN; chi_phi=DV; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_PACEMAKER_PROGRAMMING_WITH_ECG"
 },
 "DVKT_PAIR_BURN_SURGERY_WITH_BURN_DRESSING": {
  "topic": "PT_CN",
  "config": "ma_chuyen_de=PT_CN; chi_phi=PT; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_BURN_SURGERY_WITH_BURN_DRESSING"
 },
 "DVKT_PAIR_PFT_WITH_BRONCHODILATOR_TEST": {
  "topic": "DV_CN",
  "config": "ma_chuyen_de=DV_CN; chi_phi=DV; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_PFT_WITH_BRONCHODILATOR_TEST"
 },
 "DVKT_PAIR_XRAY_CHEST_TWO_VIEWS": {
  "topic": "CD_CN",
  "config": "ma_chuyen_de=CD_CN; chi_phi=CD; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_XRAY_CHEST_TWO_VIEWS"
 },
 "DVKT_PAIR_XRAY_KNEE_TWO_VIEWS": {
  "topic": "CD_CN",
  "config": "ma_chuyen_de=CD_CN; chi_phi=CD; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_XRAY_KNEE_TWO_VIEWS"
 },
 "DVKT_PAIR_XRAY_SHOULDER_TWO_VIEWS": {
  "topic": "CD_CN",
  "config": "ma_chuyen_de=CD_CN; chi_phi=CD; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_XRAY_SHOULDER_TWO_VIEWS"
 },
 "DVKT_PAIR_DSA_ANGIOGRAPHY_WITH_CARDIAC_INTERVENTION": {
  "topic": "PT_CN",
  "config": "ma_chuyen_de=PT_CN; chi_phi=PT; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_DSA_ANGIOGRAPHY_WITH_CARDIAC_INTERVENTION"
 },
 "DVKT_PAIR_THROMBUS_ASPIRATION_WITH_STENTING": {
  "topic": "PT_ST",
  "config": "ma_chuyen_de=PT_ST; chi_phi=PT; sai_sot=ST; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_THROMBUS_ASPIRATION_WITH_STENTING"
 },
 "DVKT_PAIR_IRIDECTOMY_WITH_TRABECULECTOMY_OR_LENS_EXTRACTION": {
  "topic": "PT_CN",
  "config": "ma_chuyen_de=PT_CN; chi_phi=PT; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_IRIDECTOMY_WITH_TRABECULECTOMY_OR_LENS_EXTRACTION"
 },
 "DVKT_PAIR_KERATOMETRY_WITH_IOL_POWER_MEASUREMENT": {
  "topic": "DV_CN",
  "config": "ma_chuyen_de=DV_CN; chi_phi=DV; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_KERATOMETRY_WITH_IOL_POWER_MEASUREMENT"
 },
 "DVKT_PAIR_HYSTERECTOMY_WITH_ADNEXECTOMY": {
  "topic": "PT_CN",
  "config": "ma_chuyen_de=PT_CN; chi_phi=PT; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_HYSTERECTOMY_WITH_ADNEXECTOMY"
 },
 "DVKT_PAIR_ESOPHAGECTOMY_WITH_JEJUNOSTOMY": {
  "topic": "PT_CN",
  "config": "ma_chuyen_de=PT_CN; chi_phi=PT; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_ESOPHAGECTOMY_WITH_JEJUNOSTOMY"
 },
 "DVKT_PAIR_RETROBULBAR_INJECTION_WITH_EYE_SURGERY": {
  "topic": "PT_CN",
  "config": "ma_chuyen_de=PT_CN; chi_phi=PT; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_RETROBULBAR_INJECTION_WITH_EYE_SURGERY"
 },
 "DVKT_PAIR_DELIVERY_WITH_PERINEAL_REPAIR": {
  "topic": "PT_CN",
  "config": "ma_chuyen_de=PT_CN; chi_phi=PT; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_DELIVERY_WITH_PERINEAL_REPAIR"
 },
 "DVKT_PAIR_STREPTOKINASE_WITH_PLEURAL_TAP": {
  "topic": "DV_CN",
  "config": "ma_chuyen_de=DV_CN; chi_phi=DV; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_STREPTOKINASE_WITH_PLEURAL_TAP"
 },
 "DVKT_PAIR_SUCTION_WITH_AIRWAY_PROCEDURE": {
  "topic": "DV_CN",
  "config": "ma_chuyen_de=DV_CN; chi_phi=DV; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_SUCTION_WITH_AIRWAY_PROCEDURE"
 },
 "DVKT_PAIR_LYMPH_DISSECTION_WITH_OTHER_SURGERY": {
  "topic": "PT_CN",
  "config": "ma_chuyen_de=PT_CN; chi_phi=PT; sai_sot=CN; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_PAIR_LYMPH_DISSECTION_WITH_OTHER_SURGERY"
 },
 "DVKT_PAIR_VESSEL_HARVEST_WITH_BYPASS": {
  "topic": "PT_CN",
  "config": "ma_chuyen_de=PT_CN; chi_phi=PT; sai_sot=CN; cap_dvkt=noi_soi_lay_mach_vs_pt_cau_noi; can_cu=TT39_2024_Dieu4d_K2"
 },
 "DVKT_PAIR_NERVE_HARVEST_WITH_NERVE_GRAFT": {
  "topic": "PT_CN",
  "config": "ma_chuyen_de=PT_CN; chi_phi=PT; sai_sot=CN; cap_dvkt=noi_soi_lay_than_kinh_vs_pt_ghep_than_kinh; can_cu=TT39_2024_Dieu4d_K2"
 },
 "DVKT_SEX_MISMATCH": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_SEX_MISMATCH"
 },
 "DVKT_OBSTETRIC_MONITOR_REPEAT": {
  "topic": "DV_KH",
  "config": "ma_chuyen_de=DV_KH; chi_phi=DV; sai_sot=KH; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_OBSTETRIC_MONITOR_REPEAT"
 },
 "DVKT_RESP_BED_DAYS": { "topic": "DV_KC", "config": "ma_chuyen_de=DV_KC; nguon_1=3.18; pham_vi=ma_lk; chi_kiem_tra_du_lieu=true" },
 "DVKT_VENT_BOUNDARY_HOURS": { "topic": "DV_KC", "config": "ma_chuyen_de=DV_KC; nguon_1=3.43; pham_vi=ma_lk; chi_kiem_tra_du_lieu=true" },
 "DVKT_PARALLEL_STAFF": { "topic": "DV_DL", "config": "ma_chuyen_de=DV_DL; nguon_1=9.27; pham_vi=ma_lk; chi_kiem_tra_du_lieu=true" },
 "DVKT_BIOPSY_GUIDANCE": { "topic": "DV_DL", "config": "ma_chuyen_de=DV_DL; nguon_1=3.22,T78:25; pham_vi=ma_lk_ngay_th_yl; chi_kiem_tra_du_lieu=true" },
 "DVKT_ANA_DSDNA_PAIR": { "topic": "DV_DL", "config": "ma_chuyen_de=DV_DL; nguon_1=6.48; pham_vi=ma_lk_ngay_th_yl; chi_kiem_tra_du_lieu=true" },
 "DVKT_REHAB_HAND_VISIT_CAP": {
  "topic": "DV_SQ",
  "config": "DM2_muc_35_tham_chieu_noi_bo; doi_chieu=lan_ngay_va_ngay_luot; xu_ly=can_doi_chieu_khong_tien"
 },
 "PTTT_REPORT_MISMATCH": { "topic": "PT_KH", "config": "ma_chuyen_de=PT_KH; nguon=XML5.PHAU_THUAT + XML3.TEN_DICH_VU/PP_VO_CAM cung MA_LK; can_cu=QD 130/QD-BYT sua boi QD 4750, 3176, 3556 (chuan du lieu); pham_vi=dong PTTT; so=noi soi/mo mo, vo cam, tu chinh cua ten DVKT; xu_ly=canh_bao_khong_tien" },
 "DVKT_EYE_QTKT_SHORT_TIME": { "topic": "PT_KH", "config": "ma_chuyen_de=PT_KH; nguon_1=DVKT_64 tinh T7-8/2026; nguon_2=QD 3517,3518,3519/QD-BYT 12/11/2025; pham_vi=dong; so=NGAY_KQ-NGAY_TH_YL; nguong=phut_toi_thieu; xu_ly=canh_bao_khong_tien" },
 "DVKT_REHAB_DAILY": { "topic": "DV_KC", "config": "ma_chuyen_de=DV_KC; nguon_1=3.7,3.101; pham_vi=ma_lk_ngay_th_yl; don_vi=ma_khac_nhau; tong=6; vltl=4; khac=3" },
 "DVKT_SWALLOW_VISIT_COUNT": { "topic": "DV_KC", "config": "ma_chuyen_de=DV_KC; nguon_1=3.78; pham_vi=ma_lk; don_vi=lan; nguong_doi_chieu=5" },
 "DVKT_HDF_ONLINE_FREQUENCY": {
  "topic": "DV_KC",
  "config": "ma_chuyen_de=DV_KC; chi_phi=DV; sai_sot=KC; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=thang_lich_ngay_thuc_hien; ma_quy_tac=DVKT_HDF_ONLINE_FREQUENCY"
 },
 "DVKT_BIOPSY_WITHOUT_PATHOLOGY": {
  "topic": "XN_TK",
  "config": "ma_chuyen_de=XN_TK; chi_phi=XN; sai_sot=TK; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_BIOPSY_WITHOUT_PATHOLOGY"
 },
 "DVKT_CATHETER_IN_SURGERY": {
  "topic": "PT_CC",
  "config": "ma_chuyen_de=PT_CC; chi_phi=PT; sai_sot=CC; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_CATHETER_IN_SURGERY"
 },
 "DVKT_BURN_BATH_OVER_CASE_CAP": {
  "topic": "DV_SQ",
  "config": "ma_chuyen_de=DV_SQ; chi_phi=DV; sai_sot=SQ; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=ca; ma_quy_tac=DVKT_BURN_BATH_OVER_CASE_CAP"
 },
 "DVKT_WHIRLPOOL_OVER_CASE_CAP": {
  "topic": "DV_SQ",
  "config": "ma_chuyen_de=DV_SQ; chi_phi=DV; sai_sot=SQ; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=ca; ma_quy_tac=DVKT_WHIRLPOOL_OVER_CASE_CAP"
 },
 "DVKT_JOINT_INJECTION_OVER_CASE_CAP": {
  "topic": "DV_SQ",
  "config": "ma_chuyen_de=DV_SQ; chi_phi=DV; sai_sot=SQ; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=ca; ma_quy_tac=DVKT_JOINT_INJECTION_OVER_CASE_CAP"
 },
 "DVKT_WHEELCHAIR_TRAINING_OVER_CAP": {
  "topic": "DV_SQ",
  "config": "ma_chuyen_de=DV_SQ; chi_phi=DV; sai_sot=SQ; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=ca; ma_quy_tac=DVKT_WHEELCHAIR_TRAINING_OVER_CAP"
 },
 "DVKT_ORTHOSIS_MULTI_JOINT_OVER_CAP": {
  "topic": "DV_SQ",
  "config": "ma_chuyen_de=DV_SQ; chi_phi=DV; sai_sot=SQ; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=ca; ma_quy_tac=DVKT_ORTHOSIS_MULTI_JOINT_OVER_CAP"
 },
 "DVKT_ORTHOSIS_SINGLE_USE_OVER_CAP": {
  "topic": "DV_SQ",
  "config": "ma_chuyen_de=DV_SQ; chi_phi=DV; sai_sot=SQ; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=ca; ma_quy_tac=DVKT_ORTHOSIS_SINGLE_USE_OVER_CAP"
 },
 "DVKT_CESAREAN_DRESSING_OVER_3": {
  "topic": "PT_SQ",
  "config": "ma_chuyen_de=PT_SQ; chi_phi=PT; sai_sot=SQ; nhom=dvkt_khong_dong_thoi_hoac_dinh_muc; pham_vi=cung_ngay_hoac_dot; ma_quy_tac=DVKT_CESAREAN_DRESSING_OVER_3"
 },
 "SINUS_SURGERY_WITH_NASAL_POLYP": {
  "topic": "PT_CN",
  "config": "ma_chuyen_de=PT_CN; chi_phi=PT; sai_sot=CN; nhom=thong_bao_BHXH_BYT; ma_quy_tac=SINUS_SURGERY_WITH_NASAL_POLYP"
 },
 "ENT_ENDOSCOPY_WITH_EAR_WAX": {
  "topic": "DV_CN",
  "config": "ma_chuyen_de=DV_CN; chi_phi=DV; sai_sot=CN; nhom=thong_bao_BHXH_BYT; ma_quy_tac=ENT_ENDOSCOPY_WITH_EAR_WAX"
 },
 "THYROID_US_WITH_NECK_US": {
  "topic": "CD_CN",
  "config": "ma_chuyen_de=CD_CN; chi_phi=CD; sai_sot=CN; nhom=thong_bao_BHXH_BYT; ma_quy_tac=THYROID_US_WITH_NECK_US"
 },
 "HD_WITH_HDF_SAME_DAY": {
  "topic": "DV_CN",
  "config": "ma_chuyen_de=DV_CN; chi_phi=DV; sai_sot=CN; nhom=thong_bao_BHXH_BYT; ma_quy_tac=HD_WITH_HDF_SAME_DAY"
 },
 "HD_HDF_MONTH_OVER_12": {
  "topic": "DV_CN",
  "config": "ma_chuyen_de=DV_CN; chi_phi=DV; sai_sot=CN; nhom=thong_bao_BHXH_BYT; so_buoi_thang=12; dem_theo=ho_so; ho_so_toi_da_ngay=35; ma_quy_tac=HD_HDF_MONTH_OVER_12"
 },
 "HD_WITH_HDF_SAME_CASE": {
  "topic": "DV_CN",
  "config": "ma_chuyen_de=DV_CN; chi_phi=DV; sai_sot=CN; nhom=thong_bao_BHXH_BYT; dem_theo=ho_so; ma_quy_tac=HD_WITH_HDF_SAME_CASE"
 },
 "HD_DAILY_OVER_CAPACITY": {
  "topic": "DV_CN",
  "config": "ma_chuyen_de=DV_CN; chi_phi=DV; sai_sot=CN; nhom=thong_bao_BHXH_BYT; so_may=35; ca_ngay=3; cong_suat_ngay=105; dem_theo=ngay_thuc_hien; khong_dem=than_nhan_tao_cap_cuu,HDF; ma_quy_tac=HD_DAILY_OVER_CAPACITY"
 },
 "ICD_Z_PAID_BY_BHYT": {
  "topic": "DL_SC",
  "config": "ma_chuyen_de=DL_SC; chi_phi=DL; sai_sot=SC; nhom_icd=Z; truong_xml=MA_LOAI_KCB_15_16; can_cu=Luat51_2024_ND188_2025"
 },
 "VTYT_TENDER_EXPIRED_AT_ORDER": {
  "topic": "VT_DM",
  "config": "ma_chuyen_de=VT_DM; chi_phi=VT; sai_sot=DM; doi_chieu=NGAY_YL_vs_TU_NGAY_DEN_NGAY_VTYT; nguon_danh_muc=bhyt_vtyt_catalog"
 },
 "VTYT_OVER_DON_GIA_BH": {
  "topic": "VT_AG",
  "config": "ma_chuyen_de=VT_AG; chi_phi=VT; sai_sot=AG; so_sanh=DON_GIA_BV_vs_DON_GIA_BH_VTYT; dieu_kien=DON_GIA_BH>0; xu_ly=can_doi_chieu_khong_tien; nguon_danh_muc=bhyt_vtyt_catalog"
 },
 "VTYT_OVERLAP_TENDER_MULTI_PRICE": {
  "topic": "VT_AG",
  "config": "ma_chuyen_de=VT_AG; chi_phi=VT; sai_sot=AG; khoa_doi_chieu=MA_VAT_TU_MA_HIEU_NGAY_YL; xu_ly=canh_bao_nhieu_dot_thau_hieu_luc"
 },
 "VTYT_DVKT_LINK_MISMATCH": {
  "topic": "VT_CC",
  "config": "ma_chuyen_de=VT_CC; chi_phi=VT; sai_sot=CC; doi_chieu=MA_DICH_VU_vs_DVKT_CODES_VTYT; hien_thi_goi_y=quy_dinh_thanh_toan"
 },
 "DVKT_SUFFIX_CODE_CHECK": {
  "topic": "DV_DL",
  "config": "ma_chuyen_de=DV_DL; chi_phi=DV; sai_sot=DL; mau_ma=.*(_TB|0000)$; kiem_tra=DON_GIA_va_tach_thuoc_vtyt"
 },
 "REFERRAL_ONE_YEAR_CONDITION_CHECK": {
  "topic": "DL_DM",
  "config": "ma_chuyen_de=DL_DM; chi_phi=DL; sai_sot=DM; doi_chieu=MA_BENH_vs_PHU_LUC_III_TT01_2025; cot_nhap=ngay_cap_phieu_chuyen,loai_phieu_chuyen,ngay_vao"
 },
 "LAB_INTERVAL_DM_BNP_365D": {
  "topic": "XN_KC",
  "config": "ma_chuyen_de=XN_KC; chi_phi=XN; sai_sot=KC; nhom=tan_suat_xet_nghiem_thuoc; kiem_tra=khoang_cach_ngay_giua_2_lan; icd=E11_khong_suy_tim; nguong_ngay=365; can_cu=QD4031_2026_Bang2.1_tr18; tien=khong; ma_quy_tac=LAB_INTERVAL_DM_BNP_365D"
 },
 "LAB_INTERVAL_DM_UACR_365D": {
  "topic": "XN_KC",
  "config": "ma_chuyen_de=XN_KC; chi_phi=XN; sai_sot=KC; nhom=tan_suat_xet_nghiem_thuoc; kiem_tra=khoang_cach_ngay_giua_2_lan; icd=E11_khong_benh_than; nguong_ngay=365; can_cu=QD4031_2026_Bang2.1_tr18; tien=khong; ma_quy_tac=LAB_INTERVAL_DM_UACR_365D"
 },
 "LAB_INTERVAL_TRIGGER_FINGER_STEROID_90D": {
  "topic": "DV_KC",
  "config": "ma_chuyen_de=DV_KC; chi_phi=DV; sai_sot=KC; nhom=tan_suat_xet_nghiem_thuoc; kiem_tra=khoang_cach_ngay_giua_2_lan; icd=M65.3; nguong_ngay=90; can_cu=QD4035_2026_tap4_bai2_tr23; tien=khong; ma_quy_tac=LAB_INTERVAL_TRIGGER_FINGER_STEROID_90D"
 },
 "CDHA_INTERVAL_DM_ULTRASOUND_ABDOMEN_180D": {
  "topic": "CD_KC",
  "config": "ma_chuyen_de=CD_KC; chi_phi=CD; sai_sot=KC; nhom=pttt_cdha; icd=E11; khoang_ngay=90_179; can_cu=QD4031_2026_Bang2.1_tr19; tien=khong; ma_quy_tac=CDHA_INTERVAL_DM_ULTRASOUND_ABDOMEN_180D"
 },
 "CDHA_INTERVAL_DM_CHEST_XRAY_365D": {
  "topic": "CD_KC",
  "config": "ma_chuyen_de=CD_KC; chi_phi=CD; sai_sot=KC; nhom=pttt_cdha; icd=E11; nguong_ngay=365; can_cu=QD4031_2026_Bang2.1_tr18; tien=khong; ma_quy_tac=CDHA_INTERVAL_DM_CHEST_XRAY_365D"
 },
 "CDHA_INTERVAL_DM_ECHO_DOPPLER_365D": {
  "topic": "CD_KC",
  "config": "ma_chuyen_de=CD_KC; chi_phi=CD; sai_sot=KC; nhom=pttt_cdha; icd=E11; nguong_ngay=365; can_cu=QD4031_2026_Bang2.1_tr19; tien=khong; ma_quy_tac=CDHA_INTERVAL_DM_ECHO_DOPPLER_365D"
 },
 "CDHA_INTERVAL_DM_FUNDUS_365D": {
  "topic": "CD_KC",
  "config": "ma_chuyen_de=CD_KC; chi_phi=CD; sai_sot=KC; nhom=pttt_cdha; icd=E11_khong_benh_mat; nguong_ngay=365; can_cu=QD4031_2026_Bang2.1_tr19; tien=khong; ma_quy_tac=CDHA_INTERVAL_DM_FUNDUS_365D"
 },
 "DM_FRUCTOSAMINE_WITH_HBA1C": {
  "topic": "XN_CN",
  "config": "ma_chuyen_de=XN_CN; chi_phi=XN; sai_sot=CN; nhom=phac_do_BYT_2026; pham_vi=cung_ngay_thuc_hien; icd=E11; can_cu=QD4031_2026_Bang2.1_tr18; tien=khong; ma_quy_tac=DM_FRUCTOSAMINE_WITH_HBA1C"
 },
 "DM_INSULIN_WITH_C_PEPTIDE": {
  "topic": "XN_CN",
  "config": "ma_chuyen_de=XN_CN; chi_phi=XN; sai_sot=CN; nhom=phac_do_BYT_2026; pham_vi=cung_ngay_thuc_hien; icd=E11; can_cu=QD4031_2026_Bang2.1_tr18; tien=khong; ma_quy_tac=DM_INSULIN_WITH_C_PEPTIDE"
 },
 "DM_CAPILLARY_GLUCOSE_OVER_DAILY": {
  "topic": "XN_KC",
  "config": "ma_chuyen_de=XN_KC; chi_phi=XN; sai_sot=KC; nhom=phac_do_BYT_2026; pham_vi=noi_tru_moi_ngay; icd=E11; moc_lan_ngay=2_khong_insulin_3_insulin_tron_san_4_insulin_khac; can_cu=QD4031_2026_Bang11.1_tr82; tien=khong; ma_quy_tac=DM_CAPILLARY_GLUCOSE_OVER_DAILY"
 },
 "DM_ACEI_WITH_ARB": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=phac_do_BYT_2026; pham_vi=cung_ngay_yl; icd=E11; can_cu=QD4031_2026_tr40; tien=khong; ma_quy_tac=DM_ACEI_WITH_ARB"
 },
 "DENGUE_NSAID": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=phac_do_BYT_2026; icd=A97; can_cu=QD3848_2026_muc3.1.2_tr16; tien=khong; ma_quy_tac=DENGUE_NSAID"
 },
 "DENGUE_CORTICOID_UNCOMPLICATED": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=phac_do_BYT_2026; icd=A97.0; can_cu=QD3848_2026_muc3.1.2_tr16; tien=khong; ma_quy_tac=DENGUE_CORTICOID_UNCOMPLICATED"
 },
 "DENGUE_ADMISSION_NO_CRITERIA": {
  "topic": "TG_SC",
  "config": "ma_chuyen_de=TG_SC; chi_phi=TG; sai_sot=SC; nhom=phac_do_BYT_2026; icd=A97.0; loai_kcb=noi_tru; can_cu=QD3848_2026_muc3.1_tr15_16; tien=khong; ma_quy_tac=DENGUE_ADMISSION_NO_CRITERIA"
 },
 "DM_STATIN_WITH_FIBRATE": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=phac_do_BYT_2026; pham_vi=cung_ngay_yl; icd=E11; ngoai_le=E78.1_E78.2_E78.3_TG_tren_2.3; can_cu=QD4031_2026_tr43; tien=khong; ma_quy_tac=DM_STATIN_WITH_FIBRATE"
 },
 "DM_REFILL_BEFORE_SUPPLY_END": {
  "topic": "TH_KC",
  "config": "ma_chuyen_de=TH_KC; chi_phi=TH; sai_sot=KC; nhom=phac_do_BYT_2026; pham_vi=nhieu_ho_so_ngoai_tru; icd=E11; nguong_ngay_con=7; can_cu=QD4031_2026_Bang2_tr19_TT26_2025_Dieu6; tien=khong; ma_quy_tac=DM_REFILL_BEFORE_SUPPLY_END"
 },
 "DENGUE_NS1_LATE": {
  "topic": "XN_SC",
  "config": "ma_chuyen_de=XN_SC; chi_phi=XN; sai_sot=SC; nhom=phac_do_BYT_2026; icd=A97; moc=ngay_vao_vien_cong_7; can_cu=QD3848_2026_muc2.1.2.2_tr14; tien=khong; ma_quy_tac=DENGUE_NS1_LATE"
 },
 "DENGUE_PARACETAMOL_OVER_4G": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=phac_do_BYT_2026; icd=A97; nguong=60mg_kg_CAN_NANG_toi_da_4000mg_nguoi_lon; can_cu=QD3848_2026_muc3.1.2_tr16; tien=khong; ma_quy_tac=DENGUE_PARACETAMOL_OVER_4G"
 },
 "TRIGGER_FINGER_STEROID_OVER_3_PER_YEAR": {
  "topic": "DV_KC",
  "config": "ma_chuyen_de=DV_KC; chi_phi=DV; sai_sot=KC; nhom=phac_do_BYT_2026; pham_vi=nhieu_ho_so; icd=M65.3; nguong=3_dot_365_ngay; can_cu=QD4035_2026_tap4_bai2_tr23; tien=khong; ma_quy_tac=TRIGGER_FINGER_STEROID_OVER_3_PER_YEAR"
 },
 "TRIGGER_FINGER_STEROID_CONTRA": {
  "topic": "DV_SC",
  "config": "ma_chuyen_de=DV_SC; chi_phi=DV; sai_sot=SC; nhom=phac_do_BYT_2026; icd=M65.3; chong_chi_dinh=nhiem_khuan_tai_cho_thuoc_chong_dong; can_cu=QD4035_2026_tap4_bai2_tr23; tien=khong; ma_quy_tac=TRIGGER_FINGER_STEROID_CONTRA"
 },
 "LAB_INTERVAL_DM_DENTAL_EXAM_365D": {
  "topic": "TK_KC",
  "config": "ma_chuyen_de=TK_KC; chi_phi=TK; sai_sot=KC; nhom=tan_suat_xet_nghiem_thuoc; kiem_tra=khoang_cach_ngay_giua_2_lan; icd=E11; loai_tru=K00_K14_S00_S09_C00_C14; nguong_ngay=365; can_cu=QD4031_2026_Bang2.1_tr19; tien=khong; ma_quy_tac=LAB_INTERVAL_DM_DENTAL_EXAM_365D"
 },
 "DM_GESTATIONAL_ADMISSION_NO_CRITERIA": {
  "topic": "TG_SC",
  "config": "ma_chuyen_de=TG_SC; chi_phi=TG; sai_sot=SC; nhom=phac_do_BYT_2026; icd=O24.4; loai_kcb=noi_tru; nguong=glucose_6.9_HbA1c_6.5; can_cu=QD4031_2026_DTDTK_muc6.1_tr80; tien=khong; ma_quy_tac=DM_GESTATIONAL_ADMISSION_NO_CRITERIA"
 },
 "DENGUE_IV_FLUID_NO_WARNING": {
  "topic": "TH_SC",
  "config": "ma_chuyen_de=TH_SC; chi_phi=TH; sai_sot=SC; nhom=phac_do_BYT_2026; icd=A97.0; dich_truyen=Ringer_NaCl0.9_Glucose5_tu_250ml; can_cu=QD3848_2026_muc3.1.1_tr16_3.2.1.4_tr17_18_3.2.2.2_tr19; tien=khong; ma_quy_tac=DENGUE_IV_FLUID_NO_WARNING"
 },
 "EQUIP_INSPECTION_DEADLINE_2026": {
  "topic": "DV_SQ",
  "config": "ma_chuyen_de=DV_SQ; chi_phi=DV; sai_sot=SQ; doi_chieu=DANH_MUC_THIET_BI_06DM_vs_MOC_KIEM_DINH_TT59_2025"
 },
 "DVKT_NO_APPROVED_PRICE": {
  "topic": "DV_AG",
  "config": "ma_chuyen_de=DV_AG; chi_phi=DV; sai_sot=AG; can_cu=TT35_2016_Dieu3_kh1_c; doi_chieu=ma_tuong_duong_vs_NQ_PRICE; bo_duoi=_GT_TB_TT; xu_ly=canh_bao_khong_tien"
 },
 "DVKT_EQUIV_CODE_NOT_SHARED": {
  "topic": "DV_DM",
  "config": "ma_chuyen_de=DV_DM; chi_phi=DV; sai_sot=DM; doi_chieu=ma_tuong_duong_vs_danh_muc_ma_dung_chung; bo_duoi=_GT_TB_TT; xu_ly=canh_bao_khong_tien"
 },
 "DVKT_DM3_NOT_YET_COVERED": {
  "topic": "DV_DM",
  "config": "ma_chuyen_de=DV_DM; chi_phi=DV; sai_sot=DM; can_cu=TT35_2016_Dieu4_kh6_Danh_muc_3; nhan_dien=ten_dich_vu; xu_ly=canh_bao_khong_tien"
 },
 "DVKT_ROBOT_PAY_RATIO_OVER": {
  "topic": "PT_ST",
  "config": "ma_chuyen_de=PT_ST; chi_phi=PT; sai_sot=ST; can_cu=TT35_2016_Danh_muc_1_muc_15; truong_xml=TYLE_TT_DV; nguong=40_uu_tien_30_khac; xu_ly=canh_bao_khong_tien"
 },
};

/** Hướng dẫn xử lý/căn cứ bổ sung cho quy tắc chưa có hướng dẫn trong bảng giải thích ca (hoặc cập nhật căn cứ theo v5). */
export const RULE_GUIDE_OVERRIDES: Record<string, string> = {
 "REF_STAFF_NOT_BHYT_REGISTERED": "Chỉ cảnh báo khi danh sách đăng ký được xác nhận đầy đủ và không tìm thấy đăng ký còn hiệu lực tại ngày thực hiện; đối chiếu hồ sơ đã gửi BHXH và ngoại lệ phân công thực tế. Thiếu dữ liệu không đồng nghĩa vi phạm. Chưa xác minh điều khoản pháp lý trực tiếp; không tự động xuất toán.",
 "REF_STAFF_REG_DEPT_MISMATCH": "Đối chiếu khoa thực hiện với đăng ký còn hiệu lực, kiểm tra trực, tăng cường, luân chuyển và phân công hợp lệ; không suy diễn từ khoa chỉ định. Chưa xác minh điều khoản pháp lý trực tiếp; không tự động xuất toán.",
 "REF_STAFF_REG_TIME_OUTSIDE": "Đối chiếu ngày, giờ thực hiện và khung thời gian đăng ký; thiếu giờ hoặc lịch đăng ký không đủ thì chưa kết luận. Kiểm tra trực/tăng cường/luân chuyển. Chưa xác minh điều khoản pháp lý trực tiếp; không tự động xuất toán.",
 "PRICE_ABOVE_NQ": "Đối chiếu đơn giá đề nghị thanh toán với đơn giá trúng thầu/giá dịch vụ được cơ quan có thẩm quyền phê duyệt theo quy định thanh toán BHYT (Nghị định 188/2025/NĐ-CP Điều 39, Thông tư 37/2024/TT-BYT, Thông tư 39/2024/TT-BYT); phần vượt không được quỹ BHYT thanh toán, điều chỉnh về mức giá được duyệt.",
 "ICD_MISSING": "Kiểm tra thiếu mã bệnh chính (MA_BENH_CHINH) hoặc thiếu mã bệnh bắt buộc đi kèm theo chuẩn dữ liệu đầu ra (QĐ 130/QĐ-BYT, QĐ 4750/QĐ-BYT, QĐ 3176/QĐ-BYT, QĐ 3556/QĐ-BYT); bổ sung đầy đủ mã ICD-10/YHCT trước khi gửi giám định.",
 "ICD_MISMATCH": "Đối chiếu mã bệnh (ICD-10 / mã bệnh YHCT) với phạm vi chỉ định chuyên môn của DVKT, thuốc hoặc VTYT theo hướng dẫn chẩn đoán và điều trị của Bộ Y tế, tờ HDSD thuốc và chuyên đề giám định BHYT; lưu ý người bệnh quản lý bệnh mạn tính đã xác định không yêu cầu bổ sung thêm ICD ngoài bệnh mạn tính chính đối với xét nghiệm theo dõi thường quy đúng tần suất.",
 "ICD_CONTRAINDICATED": "Đối chiếu mã bệnh của người bệnh với danh mục/điều kiện chống chỉ định của DVKT, thuốc hoặc VTYT (như chống chỉ định chụp MRI khi đặt máy tạo nhịp tim, chống chỉ định thuốc theo tờ HDSD/QĐ 5948/QĐ-BYT); kiểm tra hồ sơ lâm sàng, nếu thuộc trường hợp chống chỉ định thì không thanh toán BHYT.",
 "NOT_CONCURRENT": "Rà soát các cặp DVKT/xét nghiệm/thủ thuật không thanh toán đồng thời trong cùng ngày/đợt điều trị theo quy định thanh toán DVKT (TT 35/2016/TT-BYT, TT 39/2024/TT-BYT) và các chuyên đề giám định DVKT; giữ dịch vụ hợp lệ/giá cao theo quy định, loại bỏ chi phí không được thanh toán đồng thời.",
 "LIMIT_EXCEEDED": "Kiểm tra số lượng (SO_LUONG_BV) hoặc tần suất thực hiện so với giới hạn/định mức của dịch vụ, thuốc, VTYT hoặc ngày giường theo quy định hiện hành (TT 35/2016/TT-BYT, TT 39/2024/TT-BYT, TT 24/2025/TT-BYT); điều chỉnh phần vượt định mức nếu không có căn cứ thanh toán.",
 "EXAM_REPEATED_SPECIALTY": "Đối chiếu quy định về công khám bệnh và khám thêm chuyên khoa trong cùng lần đến khám/đợt điều trị (TT 39/2024/TT-BYT Điều 4b); kiểm tra tính độc lập của lượt khám/chuyên khoa RHM, YHCT, PHCN trên HIS để áp dụng đúng mức giá/tỷ lệ thanh toán (từ lần khám chuyên khoa thứ 2 tính 30%, tổng tối đa 2 lần giá khám) hoặc loại bỏ công khám trùng lặp.",
 "XML_BED_CODE_FORMAT": "Kiểm tra định dạng và cấu trúc mã giường (MA_GIUONG) theo chuẩn dữ liệu đầu ra hiện hành (QĐ 130/QĐ-BYT, QĐ 4750/QĐ-BYT, QĐ 3176/QĐ-BYT, QĐ 3556/QĐ-BYT); chuẩn hóa lại mã giường trên HIS trước khi trích chuyển dữ liệu XML.",
 "XML_ICD_MAIN_MULTIPLE": "Kiểm tra trường mã bệnh chính (MA_BENH_CHINH): mỗi đợt KCB chỉ ghi 01 mã bệnh chính; nếu có nhiều mã thì chuyển các mã phụ sang mã bệnh kèm theo (MA_BENH_KT) theo chuẩn QĐ 130/QĐ-BYT, QĐ 4750/QĐ-BYT, QĐ 3176/QĐ-BYT, QĐ 3556/QĐ-BYT.",
 "XML_ICD_SECONDARY_OVER_12": "Kiểm tra số lượng mã bệnh kèm theo (MA_BENH_KT) theo quy định chuẩn dữ liệu đầu ra (tối đa 12 mã bệnh kèm theo); rà soát và chuẩn hóa danh sách mã bệnh kèm theo trên HIS trước khi gửi XML.",
 "XML_COPAY_OVER_6TLCS": "Đối chiếu số tiền cùng chi trả lũy kế trong năm tài chính (tính cả trường hợp thay đổi mức lương cơ sở trong năm theo điểm c khoản 2 Điều 18 Nghị định 188/2025/NĐ-CP) và các chỉ tiêu NGAY_MIEN_CCT, NAM_NAM_LIEN_TUC tại Bảng 1 (QĐ 3176/QĐ-BYT, QĐ 3556/QĐ-BYT); điều chỉnh tỷ lệ hưởng/cùng chi trả đúng thời điểm đủ điều kiện.",
 "XML_FIELD_TOO_LONG": "Kiểm tra độ dài ký tự của các trường dữ liệu XML so với kích thước tối đa quy định tại các bảng chỉ tiêu ban hành kèm QĐ 130/QĐ-BYT, QĐ 4750/QĐ-BYT, QĐ 3176/QĐ-BYT và QĐ 3556/QĐ-BYT; rút gọn/chuẩn hóa chuỗi dữ liệu trên HIS.",
 "XML_ICD_SEPARATOR": "Kiểm tra ký tự phân cách giữa các mã bệnh nhiều mã (như MA_BENH_KT, MA_BENH_YHCT trên Bảng 1, Bảng 7, Bảng 8, Bảng 13): phải sử dụng dấu chấm phẩy (;) theo quy định chuẩn dữ liệu QĐ 130/QĐ-BYT, QĐ 4750/QĐ-BYT, QĐ 3176/QĐ-BYT, QĐ 3556/QĐ-BYT.",
 "XML_ICD_OTHER_OVERLAP": "Kiểm tra các trường mã bệnh trên hồ sơ XML để tránh ghi trùng lặp giữa mã bệnh chính (MA_BENH_CHINH), mã bệnh kèm theo (MA_BENH_KT) và mã bệnh khác đã xác định; rà soát đối chiếu hồ sơ bệnh án và chuẩn hóa trên HIS.",
 "XML_TOTAL_DRUG_VTYT_NOT_NULL": "Theo QĐ 3556/QĐ-BYT (sửa Bảng 1 QĐ 130/4750/3176), hai trường tổng hợp T_THUOC và T_VTYT của XML1 phải để giá trị null; cảnh báo khi HIS vẫn xuất số hoặc 0. Chỉ cảnh báo, không tính tiền; sửa cấu hình xuất XML của HIS.",
 "XML_OUTPATIENT_TO_INPATIENT_RATE": "Theo QĐ 3556/QĐ-BYT (sửa MA_LOAI_KCB Bảng 1): một lần KBCB có nhiều loại hình (vd khám ngoại trú có cận lâm sàng rồi nhập viện nội trú) phải ghi đủ các mã loại hình, phân cách bằng dấu chấm phẩy (vd 01;03); dịch vụ phần ngoại trú và nội trú ở XML2/XML3 phải có MUC_HUONG tương ứng. Chỉ cảnh báo, cần đối chiếu hồ sơ.",
 "DVKT_TRANSFER_CLS_CODE_FORMAT": "Theo QĐ 3556/QĐ-BYT (sửa MA_DICH_VU Bảng 3): DVKT nhận chuyển giao kỹ thuật mã hoá XX.YYYY.ZZZZ.C.WWWWW (WWWWW là mã cơ sở chuyển giao); chuyển gửi cận lâm sàng mã hoá XX.YYYY.ZZZZ.K.WWWWW theo bộ quy tắc v2.1. Chỉ kiểm cấu trúc mã; danh sách cơ sở liên kết và văn bản thông báo gửi BHXH cần đối chiếu hồ sơ.",
 "XML_HUYEN_NOT_NULL": "Kiểm tra chỉ tiêu mã huyện/đơn vị hành chính cư trú trên dữ liệu XML theo chuẩn QĐ 3176/QĐ-BYT và sửa đổi bổ sung tại QĐ 3556/QĐ-BYT; đối chiếu cấu trúc trường địa chỉ cư trú hiện hành và để giá trị null/chuẩn hóa theo quy định.",
 "XML_DOITUONG_KCB_INVALID": "Đối chiếu mã đối tượng đến KCB (MA_DOITUONG_KCB) với Danh mục mã đối tượng đến khám bệnh, chữa bệnh theo QĐ 3276/QĐ-BYT và chuẩn dữ liệu QĐ 130/4750/3176/3556/QĐ-BYT; cập nhật đúng mã đối tượng trên HIS.",
 "XML_DOITUONG_KCB_REDUCED_BENEFIT": "Đối chiếu mã đối tượng KCB (MA_DOITUONG_KCB), mức hưởng (MUC_HUONG) và lộ trình/tỷ lệ hưởng khi KCB ngoại trú tại cơ sở cấp cơ bản/chuyên sâu không đúng tuyến (Luật BHYT số 51/2024/QH15 Điều 22, Nghị định 188/2025/NĐ-CP Điều 19, QĐ 3276/QĐ-BYT); kiểm tra tỷ lệ/mức hưởng trên HIS.",
 "XML_CHRONIC_VISIT_TYPE_01": "Kiểm tra mã loại KCB (MA_LOAI_KCB) và số lượt khám đối với bệnh mạn tính theo chuẩn dữ liệu QĐ 130/4750/3176/3556/QĐ-BYT (mã 01 khám bệnh vs mã 05/07 điều trị ngoại trú/bệnh mạn tính); xác minh lượt khám thực tế và sửa mã loại KCB nếu ghi sai.",
 "XML_TOTAL_BALANCE": "Kiểm tra công thức cân đối chi phí trên Bảng 1 theo chuẩn QĐ 3176/QĐ-BYT và QĐ 3556/QĐ-BYT: T_TONGCHI_BV = T_TONGCHI_BH + T_NGUONKHAC + T_BNTT và T_TONGCHI_BH = T_BHTT + T_BNCCT; rà soát làm tròn số và điều chỉnh chênh lệch trước khi gửi.",
 "XML_PP_DIEU_TRI_BLANK": "Kiểm tra trường phương pháp điều trị (PP_DIEU_TRI) theo chuẩn QĐ 130/QĐ-BYT, QĐ 4750/QĐ-BYT, QĐ 3176/QĐ-BYT, QĐ 1931/QĐ-BYT, QĐ 3556/QĐ-BYT và hướng dẫn tại Thông tư 25/2025/TT-BYT; bổ sung đầy đủ phương pháp điều trị trên HIS trước khi gửi hồ sơ.",
 "XML_TRANSFER_IN_INCOMPLETE": "Kiểm tra thông tin chuyển cơ sở KCB đến (MA_NOI_DI / MA_CSKCB_DI, phiếu chuyển theo Phụ lục VI Thông tư 01/2025/TT-BYT và Bảng 1/Bảng 13 theo QĐ 3176/QĐ-BYT, QĐ 3556/QĐ-BYT, lưu ý thời hạn sử dụng phiếu chuyển 10 ngày hoặc 01 năm đối với bệnh thuộc Phụ lục III) và mã đối tượng/quyền lợi tương ứng; bổ sung hoặc sửa dữ liệu trước khi gửi.",
 "XML_TRANSFER_OUT_MISMATCH": "Đối chiếu mã nơi chuyển đến (MA_NOI_DEN / MA_CSKCB_DEN) với mã loại ra viện (MA_LOAI_RV = 2 hoặc 5) và lý do chuyển cơ sở KCB (MA_LYDO_CT: 1, 2, 3) trên Bảng 1 và Bảng 13 theo QĐ 3176/QĐ-BYT, QĐ 3556/QĐ-BYT; chỉnh sửa thông tin không khớp.",
 "DQ_INVALID_GENDER": "Mã hóa lại giới tính: 1 nam, 2 nữ, 3 chưa xác định theo chuẩn dữ liệu đầu ra hiện hành (QĐ 130/QĐ-BYT, QĐ 4750/QĐ-BYT, QĐ 3176/QĐ-BYT, QĐ 1931/QĐ-BYT, QĐ 3556/QĐ-BYT).",
 "DQ_TREAT_DAYS_MISMATCH": "Đối chiếu SO_NGAY_DTRI theo MA_LOAI_KCB, phiên bản chuẩn được cổng giám định áp dụng và quy định chuyển tiếp QĐ 3176/1931/3556. Các phiên bản có cách ghi khác nhau đối với 01, 02, 07, 08; không áp dụng một công thức chung. Kiểm tra ngày vào/ra, số ngày dùng thuốc hoặc thực tế sử dụng DVKT theo trường hợp; chưa xác định tiền.",
 "BLOOD_PRICE_OVER_MAX": "Theo giá mua sắm vào nhưng không vượt quá mức giá tối đa theo QĐ 3833/2024/QĐ-BYT (thay thế mức giá tối đa tại TT 15/2023/TT-BYT); được cộng tối đa chi phí vận chuyển 17.000đ, kháng thể bất thường 17.000đ, NAT 210.000đ (theo từng loại đơn vị). Đối chiếu đơn giá, thể tích thực và các khoản cộng thêm; phần vượt không được quỹ BHYT thanh toán.",
 "ICD_Z_PAID_BY_BHYT": "Đối chiếu mã bệnh nhóm Z (chẩn đoán/khám sàng lọc, khám sức khỏe...) với phạm vi được hưởng của người tham gia BHYT theo Luật BHYT số 51/2024/QH15, Nghị định 188/2025/NĐ-CP và chuẩn mã loại KCB (MA_LOAI_KCB = 15 khám sức khỏe định kỳ, 16 khám sàng lọc chỉ áp dụng BHYT khi có quy định của cấp có thẩm quyền); loại trừ chi phí ngoài phạm vi thanh toán BHYT.",
 "VTYT_TENDER_EXPIRED_AT_ORDER": "Đối chiếu ngày y lệnh/chỉ định với khoảng hiệu lực thầu (tu_ngay – den_ngay) trên danh mục VTYT trúng thầu của cơ sở; cảnh báo nếu ngày chỉ định nằm ngoài thời hạn thầu hoặc thuộc dòng đã hết hạn thầu.",
 "VTYT_OVER_DON_GIA_BH": "Đối chiếu đơn giá đề nghị thanh toán với mức thanh toán BHYT thực tế (DON_GIA_BH) trên danh mục VTYT trúng thầu của cơ sở theo Thông tư 04/2017/TT-BYT, Thông tư 24/2025/TT-BYT và Nghị định 188/2025/NĐ-CP; xác định đúng lô, giá mua và giá đề nghị quỹ; không mặc định chênh lệch giá bệnh viện là số tiền giảm trừ.",
 "VTYT_OVERLAP_TENDER_MULTI_PRICE": "Khi mã vật tư hoặc mã hiệu xuất hiện ở nhiều giai đoạn thầu (G0, G1...) có khoảng hiệu lực chồng lấn hoặc khác đơn giá/nhà thầu, cảnh báo rà soát để đối chiếu đúng quyết định trúng thầu và mức giá áp dụng tại thời điểm sử dụng.",
 "VTYT_DVKT_LINK_MISMATCH": "Đối chiếu mã DVKT đi kèm (MA_DICH_VU trên Bảng 3 hoặc DVKT cùng đợt) với danh sách mã DVKT liên kết và cột Quy định thanh toán trên danh mục VTYT trúng thầu (Thông tư 04/2017/TT-BYT, Thông tư 24/2025/TT-BYT); lưu ý vật tư đã nằm trong cơ cấu giá dịch vụ hoặc áp trần thanh toán.",
 "DVKT_SUFFIX_CODE_CHECK": "Rà soát mã dịch vụ kỹ thuật có hậu tố _TB (ngừng thực hiện do diễn biến bệnh/thể trạng người bệnh) hoặc kết thúc 0000 (chưa có mức giá thanh toán BHYT); không chặn _GT (có giá gây tê riêng) và _TT; đối chiếu quy tắc DON_GIA_BV = 0, DON_GIA_BH = 0 và việc thống kê tách thuốc/VTYT đã dùng theo chuẩn XML (QĐ 130/4750/3176/3556 & Thông tư 12/2026/TT-BTC).",
 "REFERRAL_ONE_YEAR_CONDITION_CHECK": "Đối chiếu mã ICD-10 và tình trạng bệnh lý với danh mục bệnh được sử dụng phiếu chuyển cơ sở khám bệnh, chữa bệnh có giá trị sử dụng trong 01 năm theo Phụ lục III Thông tư 01/2025/TT-BYT (kèm Phụ lục II STT 01–105); đối chiếu ngày vào với ngày cấp phiếu (hiệu lực 12 tháng). Thiếu ngày cấp phiếu chỉ ghi nhận thiếu dữ liệu để rà soát.",
 "EQUIP_INSPECTION_DEADLINE_2026": "Đối chiếu thông tin thiết bị y tế (Mẫu số 06/DM) với mốc kiểm định an toàn và tính năng kỹ thuật theo Thông tư 59/2025/TT-BYT (đã được TT 24/2026/TT-BYT thay thế từ 01/7/2026; mốc kiểm định hiện hành xem hướng dẫn quy tắc) (thiết bị mua sắm sau 30/6/2026 kiểm định trước khi đưa vào sử dụng; thiết bị mua sắm trước 01/7/2026 hoàn thành kiểm định trước 31/12/2026).",
};

/** Quy ước mã chuyên đề: [phân loại, ký hiệu, diễn giải]. */
export const TOPIC_LEGEND: [string, string, string][] = [
 [
  "Loại chi phí / Chuyên đề",
  "CD",
  "Chẩn đoán hình ảnh (CĐHA)"
 ],
 [
  "Loại chi phí / Chuyên đề",
  "DL",
  "Dữ liệu XML / Chất lượng dữ liệu / Liên chuyên đề"
 ],
 [
  "Loại chi phí / Chuyên đề",
  "DV",
  "Dịch vụ kỹ thuật (DVKT)"
 ],
 [
  "Loại chi phí / Chuyên đề",
  "PT",
  "Phẫu thuật, thủ thuật (PTTT)"
 ],
 [
  "Loại chi phí / Chuyên đề",
  "TH",
  "Thuốc, hóa dược, sinh phẩm, YHCT"
 ],
 [
  "Loại chi phí / Chuyên đề",
  "TG",
  "Tiền giường bệnh"
 ],
 [
  "Loại chi phí / Chuyên đề",
  "TK",
  "Tiền khám bệnh"
 ],
 [
  "Loại chi phí / Chuyên đề",
  "VT",
  "Vật tư y tế (VTYT) / Thiết bị y tế / Máu"
 ],
 [
  "Loại chi phí / Chuyên đề",
  "XN",
  "Xét nghiệm"
 ],
 [
  "Loại sai sót",
  "AG",
  "Áp giá / Vượt giá trần"
 ],
 [
  "Loại sai sót",
  "CC",
  "Chi phí đã nằm trong cơ cấu giá"
 ],
 [
  "Loại sai sót",
  "CN",
  "Trùng lặp / Không thanh toán đồng thời cùng ngày, cùng đợt"
 ],
 [
  "Loại sai sót",
  "DM",
  "Ngoài danh mục / Sai danh mục"
 ],
 [
  "Loại sai sót",
  "KC",
  "Khoảng cách / Tần suất chỉ định"
 ],
 [
  "Loại sai sót",
  "KH",
  "Chỉ định / Thanh toán không hợp lý"
 ],
 [
  "Loại sai sót",
  "SC",
  "Sai chỉ định / Chống chỉ định"
 ],
 [
  "Loại sai sót",
  "SH",
  "Sai hạng bệnh viện"
 ],
 [
  "Loại sai sót",
  "SQ",
  "Sai quy định / Vượt định mức, điều kiện thanh toán"
 ],
 [
  "Loại sai sót",
  "ST",
  "Sai tỷ lệ thanh toán"
 ],
 [
  "Loại sai sót",
  "TK",
  "Thống kê sai mã / Sai số lượng / Sai thống kê"
 ],
 [
  "Loại sai sót",
  "DL",
  "Sai chuẩn dữ liệu / Thiếu trường dữ liệu XML"
 ]
];
