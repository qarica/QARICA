import { BYT_GUIDELINES as G, GUIDELINE_DOCS } from "./byt-guideline-updates";

/**
 * Căn cứ chuyên môn theo phác đồ Bộ Y tế hiện hành cho từng quy tắc rà soát BHYT (đối chiếu ngày 27/12/2026).
 * Chỉ thêm chữ vào hướng dẫn của quy tắc (màn hình Quy tắc, Excel, "Chi tiết" của phát hiện); không đổi ngưỡng, mức nguy cơ, tiền hay trạng thái căn cứ pháp lý.
 * Phác đồ là tài liệu chuyên môn, không phải điều kiện thanh toán. Không gắn vào danh mục kỹ thuật.
 */
export const RULE_GUIDELINE_REFS: Record<string, string> = {
  LAB_INTERVAL_AFP_90D_NO_LIVER_CA: `${G.QD1740}: đang điều trị siêu âm 12–24 tuần, AFP 24 tuần/lần; chưa điều trị sàng lọc ung thư gan 24–48 tuần theo nguy cơ (mục 4.3.1), mục 4.3.2b ghi 12–24 tuần. ${G.QD2855} (thay QĐ 2065/QĐ-BYT năm 2021): sau khỏi bệnh, xơ hóa F3 trở lên siêu âm kèm AFP mỗi 6 tháng. ${G.QD3129}: sàng lọc ung thư gan 6 tháng/lần nhóm nguy cơ cao, 3 tháng/lần xơ gan do vi rút B, C; sau điều trị AFP làm khi cần, không quy định mốc 30 ngày. Ngưỡng 90 ngày của quy tắc trùng mốc 3 tháng ở xơ gan do vi rút, ngắn hơn các mốc còn lại; ngưỡng giữ nguyên`,
  LAB_INTERVAL_HBV_VIRAL_LOAD_90D: `${G.QD1740} (thay QĐ 3310/QĐ-BYT năm 2019): HBV DNA tuần 12, 24, 48 rồi 24–48 tuần/lần hoặc khi ALT tăng, cùng mốc với VBHN 17`,
  LAB_INTERVAL_HCV_VIRAL_LOAD_140D: `${G.QD2855} (thay QĐ 2065/QĐ-BYT năm 2021) Phụ lục 2: HCV RNA trước điều trị và tuần 12 sau kết thúc điều trị (được làm tuần 12–24)`,
  LAB_NEED_HBSAG_HCV_RAPID_NO_LIVER_DISEASE: `${G.QD678}: mọi phụ nữ mang thai xét nghiệm HIV, viêm gan B, giang mai ở lần khám thai đầu; nhóm nguy cơ cao xét nghiệm lại vào 3 tháng cuối. Ca thai sản chưa có mã bệnh gan vẫn có căn cứ chuyên môn để giải trình`,
  LAB_NEED_PRO_BNP_NO_HEART_FAILURE: `${G.QD1857}: NT-proBNP dùng để chẩn đoán khi nghi suy tim (ngoại trú ≥ 125 pg/mL, nhập viện ≥ 300 pg/mL gợi ý suy tim), nên ca nghi suy tim chưa có mã I50 vẫn có căn cứ chuyên môn để giải trình`,
  LAB_NEED_BNP_NO_HEART_FAILURE_RENAL: `${G.QD1857}: BNP ngoại trú ≥ 35 pg/mL, nhập viện ≥ 100 pg/mL gợi ý suy tim`,
  LAB_NEED_TROPONIN_NO_CARDIAC: `${G.QD2248} mục 2.3.1: hs-Troponin để loại trừ hội chứng vành cấp ở người nghi hội chứng mạch vành mạn`,
  LAB_NEED_CORONARY_CT_NO_DX: `${G.QD2248}: CT mạch vành khi các trắc nghiệm không xâm lấn khác chưa kết luận; không dùng khi vôi hóa lan tỏa, loạn nhịp, béo phì; không chụp CT mạch vành thường quy khi theo dõi (mục 4.5)`,
  LAB_NEED_CORONARY_ANGIOGRAPHY_NO_ISCHEMIC_DX: `${G.QD2248}: chụp mạch vành xâm lấn dành cho người có khả năng bệnh cao kèm triệu chứng nặng`,
  LAB_INTERVAL_LIPID_PANEL_60D: `${G.QD2248} mục 4.5: người bệnh mạch vành mạn sau năm đầu làm sinh hóa gồm lipid ít nhất 6 tháng/lần`,
  LAB_INTERVAL_CREATININE_1Y_NO_KIDNEY: `${G.QD2388}: người có yếu tố nguy cơ bệnh thận đo eGFR và albumin niệu (uACR) ít nhất mỗi năm`,
  LAB_INTERVAL_DIALYSIS_CBC_30D: `${G.QD2388} Bảng 13 trang 39: người lọc máu đang thiếu máu chưa dùng EPO xét nghiệm công thức máu, sắt, ferritin ít nhất 1 lần/tháng; chưa thiếu máu ít nhất 3 tháng/lần`,
  LAB_INTERVAL_DIALYSIS_3M: `${G.QD2388} Bảng 13 trang 39: người lọc máu chưa thiếu máu xét nghiệm sắt, ferritin ít nhất 3 tháng/lần; lịch xét nghiệm định kỳ ở chương 6 (trang 88–89) chưa đọc được bản điện tử`,
  REF_LAB_METFORMIN_LOW_EGFR: `${G.QD2388} mục 4.5.3.3: metformin dùng khi eGFR trên 30, eGFR 30–45 giảm nửa liều, dưới 30 ngừng`,
  DRUG_CONTRA_METFORMIN_CONTRAINDICATED: `${G.QD2388} mục 4.5.3.3: metformin dùng khi eGFR trên 30, eGFR 30–45 giảm nửa liều, dưới 30 ngừng`,
  DRUG_CONTRA_GLICLAZIDE_METFORMIN_CONTRAINDICATED: `${G.QD2388} mục 4.5.3.3: metformin dùng khi eGFR trên 30, eGFR 30–45 giảm nửa liều, dưới 30 ngừng`,
  DRUG_CONTRA_MELANOV_RENAL_CONTRAINDICATED: `${G.QD2388} mục 4.5.3.3: metformin dùng khi eGFR trên 30, eGFR 30–45 giảm nửa liều, dưới 30 ngừng`,
  DRUG_INDIC_SGLT2_NOT_DM_CKD_HF: `${G.QD1857}: SGLT2i là một trong 4 nhóm thuốc nền của suy tim phân suất tống máu giảm, dùng cả khi không có đái tháo đường; ${G.QD2388}: SGLT2i khi eGFR từ 20, dùng đến khi lọc máu`,
  DRUG_INDIC_ELTROMBOPAG_NOT_ITP: `${G.QD1832}: xuất huyết giảm tiểu cầu miễn dịch, eltrombopag là thuốc hàng 2, 50 mg/ngày, tối đa 75 mg`,
  DRUG_INDIC_IMMUNE_GLOBULIN_OUT_OF_SCOPE: `${G.QD1832}: xuất huyết giảm tiểu cầu miễn dịch cấp cứu (tiểu cầu dưới 10 G/L hoặc chảy máu độ III–IV) dùng IVIG 1 g/kg/ngày trong 2 ngày; ${G.QD1019} mục 3.2.2.9: sởi có nhiễm trùng nặng, suy hô hấp tiến triển nhanh, viêm não, ARDS dùng IVIG 0,25 g/kg/ngày × 3 ngày; ${G.QD292}: tay chân miệng độ 2b nhóm 2, độ 3, độ 4 dùng IVIG 1 g/kg/ngày, độ 2b nhóm 1 không chỉ định`,
  DRUG_INDIC_NIMODIPINE_NOT_SAH: `${G.QD3312_2024} (thay QĐ 5331/QĐ-BYT năm 2020) mục 4.3.1 phình động mạch não vỡ: nimodipin dùng sớm sau chảy máu dưới nhện, 60 mg mỗi 4 giờ, duy trì đến ngày 21`,
  DRUG_INDIC_PEPTIDE_NEURO_OUT_OF_SCOPE: `${G.QD3312_2024} mục 4.3.10: nhồi máu não cấp có thể dùng thuốc bảo vệ thần kinh được cấp phép, phạm vi chỉ định phù hợp (citicolin, cerebrolysin, cholin alfoscerat, piracetam…), không ghi mức khuyến cáo`,
  DRUG_INDIC_TOLPERISONE_NOT_POST_STROKE_SPASTICITY: `${G.QD3312_2024}: co cứng cơ được nêu là biến chứng muộn của nhồi máu não; phác đồ không nhắc tolperison`,
  DRUG_INDIC_OSELTAMIVIR_NOT_INFLUENZA: `${G.QD1840} (thay QĐ 2078/QĐ-BYT năm 2011) mục 2.1: kháng vi rút càng sớm càng tốt cho ca nặng nghi ngờ hoặc xác định và ca nhẹ có yếu tố nguy cơ (trên 65 tuổi, suy giảm miễn dịch, bệnh nền, trẻ dưới 5 tuổi, thai phụ, sau sinh 2 tuần); oseltamivir người lớn 75 mg × 2 lần/ngày × 5 ngày. Ca nặng nghi cúm chưa có xét nghiệm vẫn có căn cứ chuyên môn`,
  DRUG_INDIC_GABAPENTIN_PREGABALIN_OUT_OF_SCOPE: `${G.QD3510}: đau thần kinh do đái tháo đường dùng pregabalin, gabapentin (300 mg tăng dần đến 1.200–3.600 mg/ngày), duloxetin, venlafaxin, amitriptylin là thuốc hàng 1`,
  DM_GESTATIONAL_ADMISSION_NO_CRITERIA: `${G.QD1470} (thay QĐ 6173/QĐ-BYT năm 2018): nhập viện khi sau 2 tuần ở tuyến cơ bản glucose mao mạch không đạt mục tiêu; insulin khi glucose đói trên 126 hoặc bất kỳ trên 200 mg/dL, hoặc không đạt mục tiêu sau 1–2 tuần dinh dưỡng, vận động`,
  CDHA_INTERVAL_DM_FUNDUS_365D: `${G.QD2558} Bảng 4, 5 ghi người chưa có bệnh võng mạc tái khám 3–6 tháng tùy tình trạng, có bệnh võng mạc dưới 3 tháng, tăng sinh dưới 1 tháng; QĐ 4031/QĐ-BYT năm 2026 (mới hơn, riêng ĐTĐ típ 2) ghi 1–2 năm/lần và tái khám theo bác sĩ Mắt khi có biến chứng. Quy tắc theo QĐ 4031; QĐ 2558 dùng để giải trình ca khám lại sớm`,
  LAB_PROCALCITONIN_OVER_ONCE_PER_DAY: `${G.QD2147} (thay QĐ 4815/QĐ-BYT năm 2020) mục 3.1.2: viêm phổi cộng đồng làm procalcitonin trong 24 giờ đầu, ngày 3 và ngày 5–7 của kháng sinh`,
  LAB_CRP_WITH_PROCALCITONIN: `${G.QD2147} mục 3.1.2: viêm phổi cộng đồng làm procalcitonin trong 24 giờ đầu, ngày 3 và ngày 5–7 của kháng sinh; CRP và bạch cầu dùng theo dõi đáp ứng`,
  LAB_NEED_CULTURE_BACTERIAL_NO_ANTIBIOTIC: `${G.QD2147} mục 2.2.2: cấy máu 2 vị trí, 2 chai trước kháng sinh ở người viêm phổi nhập viện; ngoại trú không xét nghiệm vi sinh thường quy`,
  LAB_NEED_RESIN_HEMOPERFUSION_NO_POISONING: `${G.QD3610} trang 7, 44: lọc máu hấp phụ bằng than hoạt hoặc resin cho độc chất phân tử lớn khi biện pháp lọc khác không đáp ứng; paraquat lọc hấp phụ khi paraquat còn dương tính, tốt nhất trước 8 giờ`,
  DRUG_INDIC_SORAFENIB_NOT_HCC_THYROID: `${G.QD3129} mục 5.2.8: sorafenib 400 mg × 2 lần/ngày điều trị toàn thân ung thư biểu mô tế bào gan`,
  LAB_NEED_THALASSEMIA_GENE_TEST: `${G.QD1832}: chẩn đoán thalassemia gồm điện di/HPLC huyết sắc tố và xét nghiệm gen globin`,
  DRUG_INDIC_MOLNUPIRAVIR_NOT_COVID: `${G.QD2671} (thay QĐ 250/QĐ-BYT và QĐ 437/QĐ-BYT năm 2022): molnupiravir cho người từ 18 tuổi, COVID-19 nhẹ đến trung bình có nguy cơ, trong 5 ngày đầu, 800 mg × 2 lần/ngày × 5 ngày, chống chỉ định khi có thai`,
  DRUG_INDIC_APIXABAN_NOT_COVID: `${G.QD2671} mục 6.7: sau ra viện chỉ nhóm nguy cơ cao dùng apixaban 5 mg/ngày (hoặc rivaroxaban, dabigatran) trong 2–6 tuần; ngoại trú nhẹ không dùng chống đông thường quy`,
  DRUG_CONTRA_CORYOL_CONTRAINDICATED: `${G.QD1857}: carvedilol là thuốc nền điều trị suy tim phân suất tống máu giảm (3,125 mg tăng dần đến 25 mg × 2 lần/ngày); chẹn beta chỉ chống chỉ định khi suy tim mất bù, nhịp chậm, hen`,
  DRUG_CONTRA_IVABRADINE_CONTRAINDICATED: `${G.QD1857}: ivabradin cho suy tim NYHA II–IV, phân suất tống máu dưới 35%, nhịp xoang, tần số trên 70 dù đã tối ưu chẹn beta; chống chỉ định nhịp chậm`,
  DRUG_INDIC_TRIMETAZIDINE_NOT_ANGINA: `${G.QD2248}: trimetazidin là thuốc chống đau thắt ngực hàng 2 (sau chẹn beta, chẹn kênh canxi)`,
  LAB_AFB_OVER_2_PER_DAY: `${G.QD162} mục 3.2.2: nhuộm soi đờm ngoại trú 02 mẫu cách nhau ít nhất 02 giờ, nội trú 02 mẫu sáng sớm 02 ngày liên tiếp; xét nghiệm sinh học phân tử là xét nghiệm ban đầu`,
  DVKT_PAIR_PFT_WITH_BRONCHODILATOR_TEST: `${G.QD2131} và ${G.QD3592}: chẩn đoán COPD, hen dựa trên đo chức năng hô hấp sau test giãn phế quản`,
  DRUG_CONTRA_CODEINE_ASTHMA_CONTRAINDICATED: `${G.QD3592}: bài hen không nhắc codein; hạn chế NSAID và chẹn beta không chọn lọc. Chống chỉ định codein vẫn theo hướng dẫn sử dụng thuốc`,
  DRUG_INDIC_ALBUMIN_NOT_SHOCK_ARDS: `${G.QD1493}: có bài sốc giảm thể tích, sốc tim, sốc nhiễm khuẩn và hội chứng suy hô hấp cấp tiến triển (ARDS)`,
  LAB_NEED_PICCO_NO_SHOCK: `${G.QD1493}: có bài sốc giảm thể tích, sốc tim, sốc nhiễm khuẩn, sốc nhiễm khuẩn kèm suy đa tạng`,
  DRUG_INDIC_ALFUZOSIN_NOT_BPH: `${G.QD1531} mục 5.2: điều trị nội khoa triệu chứng đường tiểu dưới do tăng sinh lành tính tuyến tiền liệt, đánh giá bằng thang IPSS và nhật ký đi tiểu`,
  DRUG_INDIC_PROSTATE_HERBAL_NOT_BPH: `${G.QD1531} mục 5.2: điều trị nội khoa triệu chứng đường tiểu dưới do tăng sinh lành tính tuyến tiền liệt, đánh giá bằng thang IPSS và nhật ký đi tiểu`,
  DRUG_INDIC_PEGINTERFERON_NOT_HCV: `${G.QD2855} (thay QĐ 2065/QĐ-BYT năm 2021) là hướng dẫn hiện hành cho viêm gan vi rút C`,
  LAB_NEED_EGD_WITH_HEART_FAILURE: `${G.QD1857}: chẹn beta chống chỉ định khi suy tim mất bù; NSAID, corticoid là yếu tố làm suy tim mất bù`,
  LAB_NEED_CULTURE_FUNGAL_NO_ANTIFUNGAL: `${G.QD3429} là hướng dẫn hiện hành cho nhiễm nấm xâm lấn`,
  LAB_NEED_PIVKA_NO_LIVER_TUMOR: `${G.QD3129}: sàng lọc ung thư gan bằng siêu âm kèm AFP, AFP-L3, PIVKA-II mỗi 6 tháng ở nhóm nguy cơ cao, mỗi 3 tháng ở xơ gan do vi rút B, C`,
  LAB_NEED_Y90_MICROSPHERE_NO_LIVER_CANCER: `${G.QD1514} phần 4 (điều trị bằng y học hạt nhân) có bài xạ trị chọn lọc ung thư gan bằng hạt vi cầu phóng xạ; ${G.QD3129} là hướng dẫn hiện hành cho ung thư biểu mô tế bào gan`,
  PTTT_ENDODONTIC_NO_XRAY: `${G.QD3108} trang 50: điều trị tủy răng viêm tủy không hồi phục có bước 7 chụp X-quang kiểm tra trước khi hàn kín hệ thống ống tủy; X-quang có trong cận lâm sàng chẩn đoán (trang 47, 49, 53)`,
  LAB_PAIR_DENGUE_NS1_WITH_IGM_IGG: `${GUIDELINE_DOCS.QD3848.split(" – ")[0]} (sốt xuất huyết Dengue) mục 2.1.2: NS1 ngày 1–7 (ưu tiên 5 ngày đầu); IgM, IgG từ ngày thứ 5 nếu NS1 âm tính`,
  // Đối chiếu 10 nhóm đọc toàn văn ngày 27/12/2026 (gút, loãng xương, tuyến giáp, tụy, nhược cơ/GBS, nhiễm khuẩn huyết, lipid, mắt, sỏi, phụ khoa).
  LAB_INTERVAL_URIC_ACID_90D: `${G.QD361} bài gút (trang 89–94): mục tiêu acid uric dưới 360 µmol/L (dưới 320 khi có hạt tô phi) khi dùng thuốc hạ acid uric; bài không ghi khoảng cách giữa hai lần xét nghiệm, nên giải trình lần làm lại bằng việc chỉnh liều allopurinol hoặc cơn gút mới`,
  CDHA_INTERVAL_DEXA_2Y: `${G.QD361} bài loãng xương (trang 169–174): theo dõi đo DXA mỗi 2 năm; điều trị 3–5 năm rồi đánh giá lại`,
  DRUG_INDIC_ALENDRONATE_NOT_OSTEOPOROSIS: `${G.QD361} bài loãng xương: chẩn đoán khi T-score ≤ −2,5 hoặc có gãy xương do loãng xương; phụ nữ mãn kinh, nam trên 60 tuổi gãy cổ xương đùi hay đốt sống có thể điều trị không cần đo trước; bisphosphonat là lựa chọn đầu tay, alendronat 70 mg mỗi tuần, chống chỉ định khi GFR dưới 35 mL/phút`,
  DRUG_INDIC_ZOLEDRONIC_OUT_OF_SCOPE: `${G.QD361} bài loãng xương: zoledronic acid 5 mg truyền mỗi năm một lần, chống chỉ định khi GFR dưới 35 mL/phút, có thai, cho con bú, dưới 18 tuổi; nên có creatinin/eGFR trước khi truyền`,
  DRUG_INDIC_CALCIUM_SUPPLEMENT_NO_DEFICIENCY_DX: `${G.QD361} bài loãng xương: calci 500–1.500 mg và vitamin D 800–1.000 UI hằng ngày là nền của điều trị loãng xương; người dùng corticoid trên 1 tháng cũng cần bổ sung`,
  THYROID_US_WITH_NECK_US: `${G.QD3879} chương bệnh tuyến giáp: siêu âm tuyến giáp có trong chẩn đoán Basedow; bài không nêu siêu âm hạch cổ, phần mềm vùng cổ làm kèm`,
  DM_STATIN_WITH_FIBRATE: `${G.QD3879} bài rối loạn lipid máu (trang 255–263): statin khi tăng LDL-C, cholesterol toàn phần; fibrat khi tăng triglycerid (fenofibrat 145 mg, gemfibrozil 600 mg/ngày), không dùng khi suy gan, suy thận; dùng cả hai cần ghi rõ cả LDL-C và triglycerid cùng tăng`,
  LAB_NEED_LIPID_PANEL_NO_DISORDER: `${G.QD3879} bài rối loạn lipid máu: xét nghiệm lipid định kỳ ở người có yếu tố nguy cơ như đái tháo đường, béo phì; bài không ghi khoảng thời gian xét nghiệm lại`,
  LAB_PAIR_CHLAMYDIA_RAPID_WITH_VAGINAL_SMEAR: `${G.QD315} chương phụ khoa bài 4 viêm phần phụ: viêm phần phụ cấp xét nghiệm dịch cổ tử cung tìm lậu và Chlamydia; viêm âm đạo chẩn đoán bằng soi tươi, nhuộm Gram dịch âm đạo`,
  DRUG_INDIC_GALANTAMINE_INJ_OUT_OF_SCOPE: `${G.QD1493} bài 18 cơn nhược cơ nặng: thuốc kháng cholinesterase dùng pyridostigmin 60 mg × 4–6 lần/ngày, neostigmin 0,5 mg tiêm khi cấp cứu; bài không nêu galantamin`,
  DRUG_INDIC_AMPICILLIN_SULBACTAM_NO_INFECTION: `${G.QD1493} bài 15 viêm tụy cấp nặng: không dùng kháng sinh dự phòng thường quy, chỉ dùng khi có bằng chứng nhiễm khuẩn hoặc nguy cơ cao (hoại tử nhiều, nghi áp xe)`,
  DRUG_INDIC_CEFOTAXIME_GOLDCEFO_NO_INFECTION: `${G.QD1493} bài 15 viêm tụy cấp nặng: không dùng kháng sinh dự phòng thường quy, chỉ dùng khi có bằng chứng nhiễm khuẩn hoặc nguy cơ cao (hoại tử nhiều, nghi áp xe), nhóm cephalosporin thế hệ 3, carbapenem, quinolon, metronidazol`,
};

/** Nối căn cứ phác đồ vào hướng dẫn của quy tắc; quy tắc không có thì giữ nguyên. */
export function withGuidelineRef(code: string, text: string): string {
  const ref = RULE_GUIDELINE_REFS[code];
  if (!ref || text.includes(ref)) return text;
  return `${text.trim()}${text.trim() ? " " : ""}Phác đồ Bộ Y tế hiện hành: ${ref}.`;
}
