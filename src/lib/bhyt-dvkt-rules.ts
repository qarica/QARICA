import { sameDoneDay, sameOrderDay } from "./bhyt-same-day";
import { isSurgeryGroup, maNhomKind } from "./bhyt-ma-nhom";
import { EvidenceRecorder } from "./bhyt-rule-evidence";
import { EXCESS_NOTE, excessByLine, qtyKnown, qtyOf } from "./bhyt-excess";
import { normHeader, minutesBetween } from "./technique-sources";
import type { FindingDraft, ReviewLine } from "./bhyt-review-engine";
import { EYE_QTKT_TIMES } from "./bhyt-eye-qtkt-time.generated";
import { PTTT_REPORT_CODE, runPtttReportChecks } from "./bhyt-pttt-report-check";
import { PTTT_CDHA_PAIRS, PTTT_CDHA_RULE_CODES, PTTT_CDHA_RULE_GUIDE, runPtttCdhaChecks } from "./bhyt-pttt-cdha-rules";
import { REFERENCE_RULE_CODES, REFERENCE_RULE_GUIDE } from "./bhyt-reference-rules";
import { ADMIN_RULE_CODES, ADMIN_RULE_GUIDE, runAdminChecks } from "./bhyt-admin-rules";
import { LAB_DRUG_RULE_CODES, LAB_DRUG_RULE_GUIDE, lineAge, runLabDrugChecks, type InteractionCatalogItem } from "./bhyt-lab-drug-rules";
import { TENDER_RULE_CODES, TENDER_RULE_GUIDE } from "./bhyt-vtyt-tender-rules";
import { REFERRAL_RULE_CODES, REFERRAL_RULE_GUIDE } from "./bhyt-referral-one-year";
import { PAYMENT_CONDITION_RULE_CODES, PAYMENT_CONDITION_RULE_GUIDE } from "./bhyt-payment-condition-rules";

// Chuyên đề giám định BHYT về DỊCH VỤ KỸ THUẬT (Phụ lục 3): nhận diện theo TÊN dịch vụ, không phụ thuộc mã nội bộ của bệnh viện.
// Căn cứ: VBHN 17/VBHN-BYT Điều 4 khoản 4 điểm a (không thanh toán DVKT thuộc quy trình của DVKT khác); TT 39/2024/TT-BYT;
// QĐ 3805/QĐ-BYT (quy trình kỹ thuật), QĐ 4068/QĐ-BYT; các chuyên đề DVKT của Tổ giám định BHXH.
// Bảng cặp dịch vụ bên dưới là dữ liệu quy phạm dùng chung (không theo bệnh viện/năm); khi cần bổ sung thì thêm một dòng.
// Là cảnh báo "cần đối chiếu hồ sơ" (có thể có chỉ định/thời điểm/vị trí riêng), không tự kết luận xuất toán.
type NameTest = (k: string) => boolean;
const re = (r: RegExp): NameTest => (k) => r.test(k);
/** Dòng nạo vét hạch thuần (bắt đầu bằng "nạo vét hạch" / "phẫu thuật [nội soi] nạo vét hạch"); không tính dòng gây mê/hồi sức đi kèm hay dịch vụ gộp "cắt … + nạo vét hạch" (chính nó là phẫu thuật chính). */
/** Dòng đi kèm của một phẫu thuật/thủ thuật trong danh mục kỹ thuật ("Gây mê phẫu thuật …", "Hồi sức phẫu thuật …", "Gây tê …", "An thần …", "Vật lý trị liệu sau mổ …"): không phải bản thân phẫu thuật nên không được khớp như phẫu thuật chính, trừ rule cố ý nói về gây mê/gây tê/hồi sức. */
const COMPANION_LINE = /^(gay me|gay te|hoi suc|an than|vat ly tri lieu)\b/;
const companionWanted = (r: { a: NameTest; b: NameTest }) => ["gay me", "gay te", "hoi suc"].some((p) => r.a(p) || r.b(p));
type Drop = "a" | "b" | "cheaper";
export type PairRule = { id: string; label: string; todo: string; a: NameTest; b: NameTest; drop: Drop; basis: string; /** Điều kiện thêm giữa tên hai dòng (vd cùng cơ quan nội soi). */ same?: (ka: string, kb: string) => boolean; /** Điều kiện thêm trên dòng A ngoài tên (vd MA_NHOM). */ aLine?: (l: ReviewLine) => boolean; /** Cho phép dòng B làm trước dòng A tối đa số ngày này (cùng hồ sơ), ngoài trường hợp cùng ngày. */ dayBefore?: number };

/** Cặp có điều kiện "cùng thời điểm chỉ định" (VBHN 17 DM2 mục 109 và 104): đối chiếu theo phút/giây y lệnh, không theo ngày. Giá trị = mẫu mô tả. */
const SAME_TIME_PAIRS: Record<string, string> = {
  DOPPLER_HEART_WITH_CONTRAST_ECHO: "Siêu âm Doppler tim và siêu âm tim cản âm trùng thời điểm chỉ định {t}; đối chiếu DM2 mục 109 TT39/2024 và hồ sơ, chưa xác định tiền.",
  PACEMAKER_PROGRAMMING_WITH_ECG: "Lập trình máy tạo nhịp và điện tâm đồ trùng thời điểm chỉ định {t}; đối chiếu DM2 mục 104 VBHN 17 (TT39/2024) và hồ sơ, chưa xác định tiền.",
};
/** Cặp dịch vụ đã đối chiếu văn bản gốc (VBHN 17 DM2 mục 46, 103, 105–108): được tính tiền nguy cơ. Cặp khác chỉ cảnh báo, không tiền, vì căn cứ là chuyên đề/quy trình chưa đọc bản gốc. */
const PAIR_PRIMARY_BASIS = new Set(["ACUPUNCTURE_ANESTHESIA_WITH_SURGERY", "BRONCHIAL_LAVAGE_WITH_BRONCHOSCOPY", "DELIVERY_WITH_PERINEAL_REPAIR", "BURN_SURGERY_WITH_BURN_DRESSING"]);
/** Tên danh mục ghi rõ "có sinh thiết" / "không sinh thiết" (TT23): "không sinh thiết" cũng chứa cụm "sinh thiết", nên phải tách riêng hai vế. */
const BIOPSY_NO = (k: string) => /khong (can )?sinh thiet/.test(k);
const BIOPSY_YES = (k: string) => /sinh thiet/.test(k) && !BIOPSY_NO(k);
/** Khóa cơ quan/kỹ thuật của một dịch vụ nội soi: tên bỏ cụm có/không sinh thiết (để ghép đúng cặp cùng cơ quan). */
/** Cơ quan nội soi trích từ tên (bộ quy tắc v2.1): hai dòng phải có chung ít nhất một cơ quan, tránh báo nhầm nội soi dạ dày sinh thiết với nội soi đại tràng thường. */
const ORGANS_BIOPSY = ["thuc quan", "da day", "ta trang", "dai trang"];
const ORGANS_INTERVENTION = ["thuc quan", "da day", "ta trang", "dai truc trang"];
/** KT01_19 (bộ chuyên đề v4): "nội soi đại tràng" và "nội soi đại trực tràng" cùng là đại tràng, quy về một khóa để ghép cặp can thiệp với nội soi thường. */
/** Nội soi tiêu hóa: tên có "nội soi" và một cơ quan tiêu hóa, cụm can thiệp đứng trước hay sau tên cơ quan đều nhận (vd "Nội soi cắt polyp ống tiêu hóa (thực quản, dạ dày, tá tràng, đại trực tràng)"). */
const GI_ENDOSCOPY = /noi soi.*(thuc quan|da day|ta trang|dai (?:truc )?trang)/;
const GI_INTERVENTION = /noi soi.*(can thiep|cat polyp|cam mau)/;
const organKey = (k: string) => k.replace(/dai trang/g, "dai truc trang");
const dayIndex = (d: string) => Math.round(Date.parse(`${d.slice(0, 10)}T00:00:00Z`) / 86_400_000);
const sameOrgan = (ka: string, kb: string, organs: string[]) => organs.some((o) => ka.includes(o) && kb.includes(o));
/**
 * 16 cặp đã sửa theo bộ quy tắc v2.1 (kỳ 2027): so "cùng ngày" theo ngày y lệnh NGAY_YL như đặc tả (người dùng chọn ngày 18/12/2026).
 * Các cặp khác vẫn so theo ngày thực hiện NGAY_TH_YL.
 */
export const V21_ORDER_DAY_PAIRS = new Set(["BRONCHIAL_LAVAGE_WITH_BRONCHOSCOPY", "DELIVERY_WITH_PERINEAL_REPAIR", "EMERGENCY_DIALYSIS_WITH_VENOUS_CATHETER", "PFT_WITH_BRONCHODILATOR_TEST", "SUCTION_WITH_AIRWAY_PROCEDURE", "UPPER_ENDOSCOPY_BIOPSY_AND_PLAIN", "UPPER_ENDOSCOPY_WITH_INTERVENTION", "CHOLECYSTECTOMY_WITH_LIVER_SURGERY", "HYSTERECTOMY_WITH_ADNEXECTOMY", "LYMPH_DISSECTION_WITH_GASTRIC_SURGERY", "LYMPH_DISSECTION_WITH_LIVER_RESECTION", "LYMPH_DISSECTION_WITH_OTHER_SURGERY", "NERVE_HARVEST_WITH_NERVE_GRAFT", "VESSEL_HARVEST_WITH_BYPASS"]);
/** Nhóm B (phẫu thuật/thủ thuật kèm theo): không tự gắn tiền vì Điều 4đ khoản 2 TT 39/2024/TT-BYT vẫn cho thanh toán 50%/80% khi phát sinh ngoài quy trình. */
const TT39_COMPANION_PAIRS = new Set(["CHOLECYSTECTOMY_WITH_LIVER_SURGERY", "HYSTERECTOMY_WITH_ADNEXECTOMY", "LYMPH_DISSECTION_WITH_GASTRIC_SURGERY", "LYMPH_DISSECTION_WITH_LIVER_RESECTION", "LYMPH_DISSECTION_WITH_OTHER_SURGERY", "NERVE_HARVEST_WITH_NERVE_GRAFT", "VESSEL_HARVEST_WITH_BYPASS"]);
const TT39_COMPANION_NOTE = " Theo Điều 4đ khoản 2 TT 39/2024/TT-BYT: kỹ thuật đi kèm chỉ không thanh toán nếu nằm trong quy trình của phẫu thuật chính; nếu phát sinh ngoài quy trình vẫn được thanh toán 50% (cùng kíp mổ) hoặc 80% (khác kíp mổ). Đối chiếu tường trình phẫu thuật.";
const JOINT = (j: string): PairRule => ({
  id: `JOINT_ASPIRATION_INJECTION_${j.toUpperCase().replace(/ /g, "_")}`, label: `Hút dịch khớp ${j} tính cùng tiêm khớp ${j}`, todo: `Chỉ tính hút dịch khớp ${j}, bỏ tiêm khớp ${j} cùng ngày.`,
  a: re(new RegExp(`hut dich khop ${j}`)), b: re(new RegExp(`tiem khop ${j}`)), drop: "b", basis: "Chuyên đề DVKT: hút dịch khớp không thanh toán thêm tiêm khớp.",
});

export const PAIR_RULES: PairRule[] = [
  { id: "US_ABDOMEN_WITH_URO_GYN", label: "Siêu âm ổ bụng cùng siêu âm tiết niệu/tử cung phần phụ", todo: "Cùng ngày y lệnh chỉ giữ 01 chi phí siêu âm (giữ dòng giá cao, bỏ dòng thấp) theo quy trình số 73 QĐ 3805/QĐ-BYT.", a: re(/sieu am o bung/), b: re(/sieu am (he tiet nieu|tiet nieu|tu cung phan phu|tu cung buong trung)/), drop: "cheaper", basis: "QĐ 3805/QĐ-BYT quy trình 73" },
  { id: "DOPPLER_HEART_WITH_CONTRAST_ECHO", label: "Siêu âm Doppler tim cùng siêu âm tim cản âm", todo: "Không thanh toán Doppler tim khi chỉ định cùng thời điểm với siêu âm tim cản âm.", a: re(/sieu am tim can am/), b: re(/sieu am doppler tim/), drop: "b", basis: "TT 39/2024/TT-BYT" },
  { id: "UPPER_ENDOSCOPY_BIOPSY_AND_PLAIN", label: "Nội soi có sinh thiết cùng nội soi không sinh thiết (cùng cơ quan)", todo: "Chỉ tính nội soi có sinh thiết; bỏ dòng nội soi không sinh thiết cùng ngày.", a: (k) => /noi soi.*(thuc quan|da day|ta trang|dai trang).*sinh thiet/.test(k) && BIOPSY_YES(k), b: (k) => /noi soi.*(thuc quan|da day|ta trang|dai trang)/.test(k) && !BIOPSY_YES(k), same: (ka, kb) => sameOrgan(ka, kb, ORGANS_BIOPSY), drop: "b", basis: "QĐ 3805/QĐ-BYT" },
  { id: "UPPER_ENDOSCOPY_WITH_INTERVENTION", label: "Nội soi tiêu hóa (TQ-DD-TT, đại tràng) cùng nội soi can thiệp cùng cơ quan", todo: "Nội soi chẩn đoán nằm trong nội soi can thiệp cùng đợt (kể cả nội soi đại tràng cắt polyp cùng nội soi đại tràng không sinh thiết, chuyên đề KT01_19); bỏ dòng nội soi chẩn đoán trừ khi có chỉ định riêng.", a: (k) => GI_ENDOSCOPY.test(k) && GI_INTERVENTION.test(k), b: (k) => GI_ENDOSCOPY.test(k) && !GI_INTERVENTION.test(k), same: (ka, kb) => sameOrgan(organKey(ka), organKey(kb), ORGANS_INTERVENTION), drop: "b", basis: "VBHN 17/VBHN-BYT Điều 4", dayBefore: 1 },
  { id: "COLON_ENDOSCOPY_WITH_GENERAL_ANESTHESIA", label: "Gây mê khác tính cùng nội soi đại trực tràng", todo: "Quy về 01 dịch vụ nội soi đại trực tràng có gây mê; bỏ dòng gây mê riêng.", a: re(/noi soi (dai|truc|dai truc|sigma)/), b: re(/^gay me/), drop: "b", basis: "Chuyên đề DVKT gây mê khác" },
  { id: "FNA_WITH_MGG_STAIN", label: "Chọc hút kim nhỏ cùng nhuộm May-Grünwald-Giemsa", todo: "Giảm trừ chọc hút kim nhỏ khi làm cùng nhuộm May trong cùng đợt.", a: re(/nhuom may|may grunwald/), b: re(/choc hut kim nho/), drop: "b", basis: "Chuyên đề DVKT" },
  { id: "BACTERIAL_AUTO_ID_AND_RESISTANCE", label: "Nuôi cấy/định danh/kháng thuốc tự động cùng kháng thuốc tự động", todo: "Cùng tác dụng trong ngày y lệnh: giữ dịch vụ giá cao, bỏ dịch vụ giá thấp.", a: re(/vi khuan nuoi cay.*dinh danh.*he thong tu dong/), b: re(/vi khuan khang thuoc he thong tu dong/), drop: "cheaper", basis: "Chuyên đề DVKT" },
  { id: "EAR_MEDICATION_WITH_WAX_REMOVAL", label: "Làm thuốc tai cùng lấy nút biểu bì ống tai", todo: "Chỉ tính lấy nút biểu bì; bỏ làm thuốc tai cùng ngày.", a: re(/lay nut bieu bi/), b: re(/lam thuoc tai/), drop: "b", basis: "Chuyên đề DVKT" },
  { id: "BLADDER_WASH_WITH_CATHETER", label: "Rửa bàng quang cùng đặt sonde bàng quang", todo: "Bỏ rửa bàng quang khi đã tính đặt sonde bàng quang.", a: re(/dat (ong )?(thong|sonde) bang quang/), b: re(/rua bang quang/), drop: "b", basis: "Chuyên đề DVKT" },
  { id: "MASTOID_WITH_TYMPANOPLASTY", label: "Mở sào bào cùng tạo hình tai giữa", todo: "Không thanh toán thêm mở sào bào khi đã thanh toán phẫu thuật tạo hình tai giữa.", a: re(/tao hinh tai giua/), b: re(/mo sao bao/), drop: "b", basis: "Chuyên đề PTTT" },
  { id: "CHOLECYSTECTOMY_WITH_LIVER_SURGERY", label: "Cắt túi mật cùng phẫu thuật gan", todo: "Không thanh toán thêm cắt túi mật khi đã thanh toán phẫu thuật gan.", a: re(/phau thuat.*(cat gan|cat thuy gan)/), b: re(/cat tui mat/), drop: "b", basis: "Chuyên đề PTTT" },
  { id: "DOUGLAS_DRAIN_WITH_ABDOMINAL_SURGERY", label: "Dẫn lưu Douglas cùng phẫu thuật ổ bụng", todo: "Không thanh toán thêm dẫn lưu cùng đồ Douglas khi đã thanh toán cắt ruột thừa, chửa ngoài tử cung vỡ hoặc lấy thai.", a: re(/(cat ruot thua|chua ngoai tu cung|lay thai)/), b: re(/dan luu (cung do )?douglas/), drop: "b", basis: "Chuyên đề DVKT" },
  { id: "TRACHEOSTOMY_WITH_THYROID_CARTILAGE_SURGERY", label: "Mở khí quản cùng mở sụn giáp dây thanh", todo: "Không thanh toán thêm mở khí quản khi đã thanh toán phẫu thuật mở sụn giáp dây thanh.", a: re(/mo sun giap day thanh/), b: re(/mo khi quan/), drop: "b", basis: "Chuyên đề DVKT" },
  { id: "LYMPH_DISSECTION_WITH_LIVER_RESECTION", label: "Nạo vét hạch cùng cắt gan nội soi", todo: "Không thanh toán thêm nạo vét hạch khi đã thanh toán cắt gan/cắt thùy gan trái.", a: re(/cat.*(gan|thuy gan).*noi soi/), b: re(/nao vet hach/), drop: "b", basis: "Chuyên đề DVKT" },
  { id: "LYMPH_DISSECTION_WITH_GASTRIC_SURGERY", label: "Nạo vét hạch cùng phẫu thuật dạ dày", todo: "Không thanh toán thêm nạo vét hạch khi đã thanh toán phẫu thuật dạ dày các loại.", a: re(/(phau thuat|cat).*da day/), b: re(/nao vet hach/), drop: "b", basis: "Chuyên đề DVKT" },
  { id: "INGUINAL_HERNIA_WITH_SPERMATIC_CYST", label: "Thoát vị bẹn cùng cắt nang thừng tinh", todo: "Không thanh toán thêm phẫu thuật thoát vị bẹn khi đã thanh toán cắt nang thừng tinh một bên.", a: re(/cat nang thung tinh/), b: re(/thoat vi ben/), drop: "b", basis: "Chuyên đề DVKT" },
  { id: "LAPAROTOMY_WITH_ULCER_REPAIR", label: "Mở bụng thăm dò cùng khâu lỗ thủng dạ dày tá tràng", todo: "Không thanh toán thêm mở bụng thăm dò, lau rửa, dẫn lưu khi đã khâu lỗ thủng.", a: re(/khau (lo )?thung (da day|ta trang)/), b: re(/mo bung tham do/), drop: "b", basis: "Chuyên đề DVKT" },
  { id: "DURAL_REPAIR_WITH_BRAIN_TUMOR", label: "Vá/tạo hình màng cứng cùng phẫu thuật u não", todo: "Cùng ngày y lệnh giữ dịch vụ giá cao, bỏ dịch vụ giá thấp.", a: re(/(cat|lay|phau thuat) u (nao|so nao)|u nao/), b: re(/(va|tao hinh) mang cung/), drop: "cheaper", basis: "Chuyên đề PTTT" },
  { id: "ACUPUNCTURE_ANESTHESIA_WITH_SURGERY", label: "Châm tê cùng phẫu thuật/thủ thuật", todo: "Khi thực hiện phẫu thuật, thủ thuật không thanh toán thêm DVKT châm tê; bỏ dòng châm tê cùng ngày.", a: re(/^(phau thuat|thu thuat)\b/), b: re(/^cham te\b/), drop: "b", basis: "TT 35/2016/TT-BYT (DVKT có điều kiện: các DVKT châm tê)" },
  JOINT("goi"), JOINT("co tay"), JOINT("hang"),
  ...PTTT_CDHA_PAIRS,
  { id: "DSA_ANGIOGRAPHY_WITH_CARDIAC_INTERVENTION", label: "Chụp động mạch DSA cùng can thiệp tim mạch", todo: "Chụp mạch nằm trong can thiệp; bỏ dịch vụ chụp động mạch DSA riêng.", a: re(/(dat|nong).*(stent|dong mach vanh)|can thiep tim mach/), b: re(/chup (dong )?mach.*(dsa|xoa nen)|chup dong mach vanh/), drop: "b", basis: "Chuyên đề DVKT" },
  { id: "THROMBUS_ASPIRATION_WITH_STENTING", label: "Hút huyết khối ĐMV cùng chụp, nong, đặt stent ĐMV", todo: "Từ chối hút huyết khối ĐMV khi thực hiện đồng thời trong chụp, nong và đặt stent.", a: re(/(nong|dat).*stent.*dong mach vanh|stent dong mach vanh/), b: re(/hut huyet khoi/), drop: "b", basis: "Chuyên đề DVKT (S054.1)" },
  // Bảng "Các DVKT không thanh toán đồng thời" của Tổ giám định (file chuyên đề DVKT): chỉ nạp các cặp có văn bản nêu rõ dịch vụ B là một bước trong quy trình kỹ thuật của dịch vụ A.
  { id: "IRIDECTOMY_WITH_TRABECULECTOMY_OR_LENS_EXTRACTION", label: "Cắt mống mắt chu biên cùng cắt bè củng giác mạc hoặc lấy thể thủy tinh trong bao", todo: "Cắt mống mắt chu biên là một bước trong quy trình cắt bè củng giác mạc và lấy thể thủy tinh trong bao; kiểm tra phiếu phẫu thuật, từ chối dòng cắt mống mắt chu biên thực hiện đồng thời.", a: re(/(cat be cung giac mac|lay (the )?thuy tinh (the )?trong bao|lay the thuy tinh trong bao)/), b: re(/cat mong mat chu bien/), drop: "b", basis: "QĐ 3906/QĐ-BYT quy trình số 8 và số 69" },
  { id: "KERATOMETRY_WITH_IOL_POWER_MEASUREMENT", label: "Đo khúc xạ giác mạc Javal cùng đo công suất thể thủy tinh nhân tạo bằng siêu âm", todo: "Đo khúc xạ giác mạc là một bước trong quy trình đo công suất thể thủy tinh nhân tạo bằng siêu âm; bỏ dòng đo khúc xạ giác mạc Javal cùng ngày.", a: re(/do cong suat the thuy tinh nhan tao/), b: re(/do khuc xa giac mac javal/), drop: "b", basis: "QĐ 3906/QĐ-BYT quy trình số 88" },
  { id: "HYSTERECTOMY_WITH_ADNEXECTOMY", label: "Cắt tử cung hoàn toàn và hai phần phụ cùng cắt u buồng trứng hoặc cắt phần phụ", todo: "Phẫu thuật cắt tử cung hoàn toàn đã bao gồm cắt buồng trứng, vòi tử cung; không thanh toán thêm phẫu thuật cắt u buồng trứng hoặc cắt phần phụ.", a: re(/cat tu cung hoan toan.*hai phan phu/), b: re(/cat.*(u buong trung|phan phu)/), drop: "b", basis: "QĐ 1377/QĐ-BYT quy trình số 30" },
  { id: "ESOPHAGECTOMY_WITH_JEJUNOSTOMY", label: "Cắt thực quản tạo hình bằng dạ dày cùng mở thông hỗng tràng/hồi tràng", todo: "Không thanh toán thêm mở thông hỗng tràng hoặc mở thông hồi tràng khi đã thanh toán cắt thực quản, tạo hình thực quản bằng dạ dày không mở ngực.", a: re(/cat thuc quan.*tao hinh thuc quan bang da day/), b: re(/mo thong (hong trang|hoi trang)/), drop: "b", basis: "QĐ 4491/QĐ-BYT (STT 10)" },
  { id: "RETROBULBAR_INJECTION_WITH_EYE_SURGERY", label: "Tiêm hậu nhãn cầu/cạnh nhãn cầu cùng phẫu thuật nhãn khoa", todo: "Tiêm hậu nhãn cầu, cạnh nhãn cầu là một bước trong quy trình phaco, cắt bè củng giác mạc, lấy hoặc đặt thể thủy tinh, phẫu thuật mộng; bỏ dòng tiêm cùng ngày.", a: re(/(phaco|tan nhuyen the thuy tinh|cat be cung giac mac|lay (the )?thuy tinh|dat (the )?thuy tinh nhan tao|phau thuat mong|dieu tri mong)/), b: re(/tiem (hau|canh) nhan cau/), drop: "b", basis: "QĐ 3906/QĐ-BYT và QĐ 4068/QĐ-BYT (quy trình số 8, 18, 23, 68, 69, 70)" },
  { id: "DELIVERY_WITH_PERINEAL_REPAIR", label: "Đẻ thường/đẻ khó cùng làm lại thành âm đạo, tầng sinh môn", todo: "Khâu tầng sinh môn, thành âm đạo trong cuộc đẻ đã nằm trong dịch vụ đẻ; không thanh toán thêm dịch vụ làm lại thành âm đạo, tầng sinh môn (kiểm tra có phải phẫu thuật làm lại riêng sau đẻ hay không).", a: (k) => /do de.*(thuong|kho)/.test(k) && !/mo lay thai/.test(k), b: re(/(lam lai thanh am dao|khau tang sinh mon)/), drop: "b", basis: "TT 35/2016/TT-BYT Danh mục 2 STT 108; chuyên đề KT189_5" },
  { id: "STREPTOKINASE_WITH_PLEURAL_TAP", label: "Bơm streptokinase vào khoang màng phổi cùng chọc dò/chọc tháo dịch màng phổi", todo: "Không thanh toán đồng thời bơm streptokinase vào khoang màng phổi với chọc dò màng phổi, chọc tháo dịch màng phổi (không đúng quy trình kỹ thuật); bỏ dòng chọc dò/chọc tháo cùng ngày.", a: re(/bom streptokinase.*mang phoi/), b: re(/(choc do|choc thao dich) mang phoi/), drop: "b", basis: "CV 4262/BHXH-CSYT (chuyên đề TINH.DV.74)" },
  { id: "SUCTION_WITH_AIRWAY_PROCEDURE", label: "Hút đờm cùng đặt nội khí quản, mở khí quản, cấp cứu ngừng tuần hoàn, nội soi hoặc phẫu thuật", todo: "Hút đờm nằm trong quy trình của đặt nội khí quản, mở khí quản, cấp cứu ngừng tuần hoàn, nội soi tai mũi họng/phế quản/thực quản/dạ dày và các phẫu thuật; giảm trừ hút đờm cùng ngày y lệnh với các dịch vụ này.", a: re(/(dat noi khi quan|mo khi quan|cap cuu ngung tuan hoan|noi soi|phau thuat)/), b: (k) => /hut dom/.test(k) && !/ong thong kin/.test(k), drop: "b", basis: "CV 4262/BHXH-CSYT (chuyên đề cd_HUT_DOM)" },
  { id: "LYMPH_DISSECTION_WITH_OTHER_SURGERY", label: "Nạo vét hạch cùng phẫu thuật khác", todo: "Giá phẫu thuật đã tính bình quân trường hợp có và không nạo vét hạch; nạo vét hạch chỉ thanh toán khi làm độc lập, giảm trừ khi làm cùng ngày với phẫu thuật khác.", a: (k) => /phau thuat/.test(k) && !/nao vet hach/.test(k) && !/cat.*(gan|thuy gan)|(phau thuat|cat).*da day/.test(k), b: re(/nao vet hach/), aLine: (l) => isSurgeryGroup(l.group_code), drop: "b", basis: "Chuyên đề giám định DVKT, Phụ lục 4 STT 11 (nạo vét hạch)" },
  { id: "VESSEL_HARVEST_WITH_BYPASS", label: "Nội soi lấy mạch làm cầu nối cùng phẫu thuật cầu nối/tạo thông động-tĩnh mạch", todo: "Nội soi lấy mạch máu (tĩnh mạch hiển, động mạch ngực trong, động mạch quay) là công đoạn lấy mảnh ghép của phẫu thuật cầu nối, không thanh toán riêng; cảnh báo cần đối chiếu tường trình phẫu thuật (nếu là kỹ thuật phát sinh ngoài quy trình thì xem khoản 2 Điều 4đ TT 39/2024).", a: re(/(bac cau|cau noi|tao thong dong tinh mach)/), b: re(/noi soi lay.*(tinh mach hien|dong mach nguc trong|dong mach quay)/), drop: "b", basis: "Điểm a khoản 4 Điều 4 TT 35/2016/TT-BYT; khoản 1 Điều 4đ TT 39/2024/TT-BYT" },
  { id: "NERVE_HARVEST_WITH_NERVE_GRAFT", label: "Nội soi lấy thần kinh cùng phẫu thuật nối/ghép thần kinh", todo: "Nội soi lấy thần kinh trong phẫu thuật ghép thần kinh là công đoạn lấy mảnh ghép, không thanh toán riêng; cảnh báo cần đối chiếu tường trình phẫu thuật (nếu là kỹ thuật phát sinh ngoài quy trình thì xem khoản 2 Điều 4đ TT 39/2024).", a: re(/(noi|ghep).*than kinh/), b: re(/noi soi lay.*than kinh/), drop: "b", basis: "Điểm a khoản 4 Điều 4 TT 35/2016/TT-BYT; khoản 1 Điều 4đ TT 39/2024/TT-BYT" },
];

/**
 * Giới hạn số lần/vị trí theo CA (đợt/lượt KCB), nhận diện theo tên dịch vụ. Ngưỡng lấy từ nội dung chuyên đề giám định (3.74, 3.79, 3.91);
 * dữ liệu nguồn KHÔNG ghi số văn bản nên quy tắc giữ trạng thái "cần đối chiếu" và KHÔNG tính tiền (amount_at_risk = null).
 * Thêm chuyên đề cùng dạng = thêm một dòng vào bảng này.
 */

// Sổ tay chuyên đề DVKT 18/43: chỉ sàng lọc chênh lệch, không định giá.

const billingPairs = [
  { code: "DVKT_BIOPSY_GUIDANCE", a: /^(?:choc )?sinh thiet (?:u|hach)\b.*\bhuong dan (?:cua )?sieu am\b/,
    b: /^sieu am (?:u|hach)\b/, exclude: /sinh thiet|can thiep/, note: "Kiểm tra cùng vị trí, chỉ định riêng, quy trình và cấu phần giá trước khi kết luận." },
  { code: "DVKT_ANA_DSDNA_PAIR", a: /\b(?:dsdna|ds dna|chuoi kep)\b/, b: /\b(?:ana|khang nhan)\b/,
    exclude: /dinh luong khang the khang nhan va/, note: "Đối chiếu mẫu, phương pháp, mã gộp và bảng giá được duyệt. Không tự thay mã." },
] as const;
function reviewBillingPairs(g: ReviewLine[], R: EvidenceRecorder, out: FindingDraft[]) {
  for (const pair of billingPairs) {
    const groups = new Map<string, ReviewLine[]>();
    for (const l of g) {
      const name = norm(l);
      if ((pair.b.test(name) && pair.exclude.test(name)) || pair.a.test(name) === pair.b.test(name)) continue;
      if (pair.code === "DVKT_ANA_DSDNA_PAIR" && (!/\belisa\b/.test(name) || maNhomKind(l.group_code) !== "LAB")) continue;
      if (["SUPPLY","DRUG","BED"].includes(maNhomKind(l.group_code))) continue;
      if (!l.visit_id || l.visit_id !== l.case_ref || !l.item_code?.trim() || !l.exec_at ||
          !/T(?:[01]\d|2[0-3]):[0-5]\d$/.test(l.exec_at) || !validDay(l.exec_at.slice(0,10))) {
        R.noData(pair.code, "Thiếu mã lượt, mã dịch vụ hoặc phút thực hiện"); continue;
      }
      const group = groups.get(l.exec_at) ?? []; group.push(l); groups.set(l.exec_at, group);
    }
    for (const group of groups.values()) {
      if (new Set(group.map(l => l.patient_code?.trim()).filter(Boolean)).size > 1) {
        R.noData(pair.code, "Dữ liệu nhiều người bệnh", group.length); continue;
      }
      const anchors = group.filter(l => pair.a.test(norm(l)));
      for (const l of group) {
        R.ok(pair.code);
        if (pair.b.test(norm(l)) && anchors.some(a => a.item_code.trim().toUpperCase() !== l.item_code.trim().toUpperCase()))
          out.push(mk(l, pair.code, "LOW", DVKT_RULE_CODES[pair.code] + ". " + pair.note, null));
      }
    }
  }
}
const timeChecks = ["DVKT_PARALLEL_STAFF"] as const;
function reviewServiceTimes(g: ReviewLine[], R: EvidenceRecorder, out: FindingDraft[]) {
  const [parallel] = timeChecks;
  const minutes = new Map<string, ReviewLine[]>();
  const mixed = new Set(g.map(l => l.patient_code?.trim()).filter(Boolean)).size > 1;
  for (const l of g) {
    const kind = maNhomKind(l.group_code);
    if (!["IMAGING","FUNCTIONAL","PROCEDURE"].includes(kind)) continue; // Không suy diễn trùng thao tác từ thời gian chạy máy xét nghiệm.
    const service = l.item_code?.trim().toUpperCase();
    if (!service || mixed || !l.visit_id || l.visit_id !== l.case_ref) { R.noData(parallel, "Thiếu mã lượt, mã dịch vụ hoặc ca lẫn người bệnh"); continue; }
    if (!l.patient_code?.trim() || !l.performing_staff?.trim() || /[;,|]/.test(l.performing_staff) ||
      !l.exec_at || !/T(?:[01]\d|2[0-3]):[0-5]\d$/.test(l.exec_at) || !validDay(l.exec_at.slice(0,10))) {
      R.noData(parallel, "Thiếu mã người bệnh, một người thực hiện hoặc phút thực hiện"); continue;
    }
    const list = minutes.get(l.exec_at) ?? []; list.push(l); minutes.set(l.exec_at, list);
  }
  for (const [minute, ls] of minutes) {
    const services = new Set(ls.map(l => l.item_code.trim().toUpperCase()));
    const staff = new Set(ls.map(l => l.performing_staff!.trim().toUpperCase()));
    const overlap = services.size > 1 && staff.size > 1;
    for (const l of ls) {
      R.ok(parallel);
      if (overlap) out.push(mk(l, parallel, "LOW", "Nhiều mã dịch vụ và nhân sự cùng phút " + minute +
        ". Đối chiếu dấu thời gian và khả năng thực hiện đồng thời. Có thể là phối hợp hợp lệ.", null));
    }
  }
}

const respiratoryCodes = ["DVKT_RESP_BED_DAYS", "DVKT_VENT_BOUNDARY_HOURS"] as const;
const capNotes = {
  "3.74": "VBHN 17 Danh mục 2 mục 16 (tr.34): mốc một lần/đợt dành cho vết bỏng ô nhiễm. Bỏng nhiễm khuẩn nặng đủ điều kiện có thể đến hai lần/tuần. Cần kiểm tra tuổi, diện tích, số vùng và tuần điều trị.",
  "3.79": "Danh mục 2 mục 40: xác minh đúng lượt, hội chứng Sudeck hoặc mỏm cụt đau trước khi đối chiếu giới hạn năm lần.",
  "DM2.25": "Danh mục 2 mục 25: áp dụng cho người bệnh liệt tủy sống hoặc liệt nửa người, tối đa 03 lần cho lần đầu sử dụng. Số lần được đếm trong một ca; cần đối chiếu lần đầu hay lần sau theo hồ sơ.",
  "DM2.28-29": "Danh mục 2 mục 28 và 29: tối đa 03 lần cho lần đầu sử dụng. Số lần được đếm trong một ca; cần đối chiếu lần đầu hay lần sau theo hồ sơ.",
  "DM2.30-34": "Danh mục 2 mục 30 đến 34: 01 lần cho lần đầu sử dụng. Số lần được đếm trong một ca; cần đối chiếu lần đầu hay lần sau theo hồ sơ.",
  "DM2.20-24": "Danh mục 2 mục 20 đến 24 (TLSO, LSO, giày/nẹp dị tật bàn chân, nẹp cổ bàn tay WHO, nẹp dạng khớp háng SWASH): 01 lần cho một đợt điều trị; khoảng cách giữa các đợt (10 ngày, 3 hoặc 6 tháng tùy dịch vụ và tuổi) cần đối chiếu hồ sơ. Số lần được đếm trong một ca.",
  "DM2.26": "Danh mục 2 mục 26 (tập tri giác và nhận thức): tối đa 10 lần/lượt KCB với người từ đủ 6 tuổi, 15 lần/lượt với trẻ dưới 6 tuổi. Quy tắc dùng mốc cao nhất 15 vì không tách theo tuổi; người từ 6 tuổi trở lên vượt 10 cần đối chiếu tuổi.",
  "DM2.27": "Danh mục 2 mục 27 (tập ADL với dụng cụ trợ giúp thích nghi): tối đa 10 lần/đợt điều trị và không quá 02 DVKT/ngày. Quy tắc này chỉ đếm số lần trong ca; giới hạn 02 DVKT/ngày cần đối chiếu riêng.",
  "3.91": "Danh mục 2 mục 13: kiểm tra vị trí, số mũi từng vị trí và số đợt trong 12 tháng. Số lượng kê khai không xác định được số vị trí.",
} as const;

function reviewRespiratory(g: ReviewLine[], R: EvidenceRecorder, out: FindingDraft[]) {
  const [daysCode, hoursCode] = respiratoryCodes;
  const target = g.filter(l => /^(?:tho may|tho oxy|tho oxi|tho o2)\b/.test(norm(l)) &&
    !["BED", "SUPPLY", "BLOOD", "EXAM", "TRANSPORT"].includes(maNhomKind(l.group_code)));
  if (!target.length) return;
  const vents = target.filter(l => /^tho may\b/.test(norm(l)));
  const beds = g.filter(l => maNhomKind(l.group_code) === "BED");
  const shared = !!g[0].case_ref.trim() && g.every(l => l.visit_id === l.case_ref && l.case_ref === g[0].case_ref) &&
    new Set(g.map(l => l.patient_code?.trim()).filter(Boolean)).size <= 1;
  const hours = (l: ReviewLine) => {
    const unit = normHeader(l.unit_name ?? "");
    return !l.quantity || !Number.isFinite(l.quantity) || l.quantity < 0 ? NaN :
      unit === "ngay" ? 24 * l.quantity : unit === "gio" ? l.quantity : NaN;
  };
  const unique = (lines: ReviewLine[], key: "admit_at" | "discharge_at" | "line_id") => {
    const vals = new Set(lines.map(l => l[key]).filter(Boolean));
    return vals.size === 1 ? [...vals][0] : null;
  };
  const distinct = (lines: ReviewLine[]) => {
    const ids = lines.map(l => l.line_id).filter(Boolean);
    return new Set(ids).size === ids.length;
  };
  const weighted = target.reduce((sum, l) => sum + (l.pay_ratio != null && l.pay_ratio >= 0 && l.pay_ratio <= 100
    ? hours(l) * l.pay_ratio / 100 : NaN), 0);
  const bedDays = beds.reduce((n,l) => n + (normHeader(l.unit_name ?? "") === "ngay" && (l.quantity ?? 0) > 0 ? l.quantity! : NaN), 0);
  const anchor = (ls: ReviewLine[]) => [...ls].sort((a,b) => JSON.stringify([a.order_date,a.item_code,a.line_id]).localeCompare(JSON.stringify([b.order_date,b.item_code,b.line_id])))[0];
  if (!shared || !distinct([...target, ...beds]) || !beds.length || !Number.isFinite(bedDays) || !Number.isFinite(weighted)) {
    R.noData(daysCode, "Thiếu lượt thống nhất, ngày giường, tỷ lệ hoặc đơn vị giờ/ngày. Không quy đổi lít bằng lưu lượng giả định.");
  } else {
    R.ok(daysCode);
    if (weighted > Math.max(1, bedDays) * 24 + 1e-6)
      out.push(mk(anchor(target), daysCode, "LOW", "3.18: tổng giờ thở máy/oxy sau tỷ lệ là " + weighted.toFixed(2) +
        ", vượt mốc đối chiếu " + Math.max(1, bedDays) * 24 + " giờ theo ngày giường. Xác minh lô đủ dữ liệu và thời gian sử dụng thực tế.", null));
  }
  if (!vents.length) return;
  const start = unique(g, "admit_at"), end = unique(g, "discharge_at");
  const clock = (s?: string | null): s is string => !!s && /^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d$/.test(s) && validDay(s.slice(0,10));
  if (!shared || !distinct(vents) || !clock(start) || !clock(end) || end <= start || start.slice(0,10) === end.slice(0,10)) {
    R.noData(hoursCode, "Cần giờ vào và ra thống nhất trên hai ngày khác nhau. Không cộng hai công thức cho ca cùng ngày.");
    return;
  }
  if (vents.some(l => !validDay(l.order_date) || l.order_date < start.slice(0,10) || l.order_date > end.slice(0,10))) {
    R.noData(hoursCode, "Thiếu ngày y lệnh hoặc ngày ngoài lượt."); return;
  }
  for (const stamp of [start, end]) {
    const day = stamp.slice(0,10), block = vents.filter(l => l.order_date === day);
    if (!block.length) continue;
    const total = block.reduce((n,l) => n + hours(l), 0);
    if (!Number.isFinite(total)) { R.noData(hoursCode, "Thiếu thời lượng giờ/ngày hợp lệ"); continue; }
    const h = Number(stamp.slice(11,13)) + Number(stamp.slice(14,16))/60;
    const limit = Math.min(24, (stamp === start ? 24-h : h) + 1);
    R.ok(hoursCode);
    if (total > limit + 1e-6) out.push(mk(anchor(block), hoursCode, "LOW",
      "3.43: ngày " + day + " có " + total.toFixed(2) + " giờ thở máy, vượt mốc sàng lọc " + limit.toFixed(2) +
      " giờ (đã cộng dung sai nội bộ 1 giờ). Xác minh thời điểm thực hiện theo hồ sơ.", null));
  }
}

/**
 * Vị trí giải phẫu của dòng tiêm khớp/gân, rút từ TÊN dịch vụ (không đồng nhất với mã dịch vụ: cùng một vị trí có thể có nhiều mã — vd có/không hướng dẫn siêu âm — và một mã có thể phục vụ cả hai bên).
 * Trả { site, side }: site = phần tên sau "tiêm khớp/gân/điểm bám gân", đã bỏ cụm "dưới hướng dẫn…"/ghi chú trong ngoặc; side = "p"|"t"|null (phải/trái, chỉ khi tên ghi rõ). site rỗng → không xác định vị trí.
 */
export function jointSiteOf(normName: string): { site: string; side: "p" | "t" | null } {
  let t = normName.replace(/\(.*?\)/g, " ").replace(/duoi huong dan.*$/, " ").replace(/^tiem (khop|gan|diem bam gan)\s*/, "");
  const side = /\b(ben )?phai\b/.test(t) ? "p" : /\b(ben )?trai\b/.test(t) ? "t" : null;
  t = t.replace(/\b(ben )?(phai|trai)\b/g, " ").replace(/\s+/g, " ").trim();
  return { site: t, side };
}

/** Dòng có thể thuộc quy tắc tiêm khớp (DM2 mục 13): dùng lập khóa phân vùng theo người bệnh (3 đợt/12 tháng cần mọi hồ sơ của người bệnh). */
export const jointInjectionMayApply = (l: ReviewLine): boolean => /^tiem (khop|gan|diem bam gan)\b/.test(norm(l));
export const CASE_CAP_RULES = [
  { code: "DVKT_BURN_BATH_OVER_CASE_CAP", label: "Tắm điều trị bỏng nhiều lần — kiểm tra phân loại vết bỏng", cap: 1, name: /^tam dieu tri (benh nhan )?bong\b/, topic: "3.74" },
  { code: "DVKT_WHIRLPOOL_OVER_CASE_CAP", label: "Điều trị bằng bồn xoáy/bể sục quá 05 lần/lượt KCB", cap: 5, name: /^dieu tri bang (bon xoay|be suc)\b|^(bon xoay|be suc)\b/, topic: "3.79" },
  { code: "DVKT_JOINT_INJECTION_OVER_CASE_CAP", label: "Tiêm khớp/gân — xác minh số vị trí và số đợt", cap: 3, name: /^tiem (khop|gan|diem bam gan)\b/, topic: "3.91" },
  { code: "DVKT_WHEELCHAIR_TRAINING_OVER_CAP", label: "Tập sử dụng và điều khiển xe lăn — vượt 03 lần/lần đầu sử dụng", cap: 3, name: /^ky thuat tap su dung va dieu khien xe lan\b|^tap su dung va dieu khien xe lan\b/, topic: "DM2.25" },
  { code: "DVKT_ORTHOSIS_MULTI_JOINT_OVER_CAP", label: "Nẹp HKAFO/KAPHO — vượt 03 lần/lần đầu sử dụng", cap: 3, name: /^(?:ky thuat )?su dung nep (?:tren goi co khop hanh|goi co ban chan)\b|\b(?:hkafo|kapho)\b/, topic: "DM2.28-29" },
  { code: "DVKT_ORTHOSIS_SINGLE_USE_OVER_CAP", label: "Nẹp AFO/FO/giày chỉnh hình đái tháo đường/nẹp sau bỏng — vượt 01 lần/lần đầu sử dụng", cap: 1, name: /^(?:ky thuat )?su dung (?:nep co ban chan|nep ban chan|giay,? nep chinh hinh dieu tri benh ly ban chan cua nguoi benh dai thao duong|nep chinh hinh tu the (?:co|chan,? tay) cho benh nhan sau bong)\b/, topic: "DM2.30-34" },
  { code: "DVKT_ORTHOSIS_PER_COURSE_OVER_CAP", label: "Áo nẹp/giày nẹp/nẹp WHO/SWASH — vượt 01 lần/đợt điều trị", cap: 1, name: /^(?:ky thuat )?su dung (?:ao nep chinh hinh cot song|giay,? nep chinh hinh dieu tri cac di tat ban chan|nep co ban tay who|nep dang khop hang)/, topic: "DM2.20-24" },
  { code: "DVKT_ADL_TRAINING_OVER_CAP", label: "Tập ADL với dụng cụ trợ giúp — vượt 10 lần/đợt điều trị", cap: 10, name: /^tap cac chuc nang sinh hoat hang ngay adl/, topic: "DM2.27" },
  { code: "DVKT_COGNITIVE_TRAINING_OVER_CAP", label: "Tập tri giác và nhận thức — vượt 10 lần/lượt KCB (từ đủ 6 tuổi) hoặc 15 lần (dưới 6 tuổi)", cap: 15, name: /^tap tri giac va nhan thuc\b/, topic: "DM2.26" },
] as const;

export const DVKT_RULE_CODES = { ...Object.fromEntries(PAIR_RULES.map((r) => [`DVKT_PAIR_${r.id}`, r.label])),
  DVKT_PARALLEL_STAFF: "Cùng lượt có nhiều dịch vụ khác nhân sự trùng phút thực hiện",
  DVKT_BIOPSY_GUIDANCE: "Siêu âm u/hạch cùng phút với sinh thiết dưới hướng dẫn siêu âm",
  DVKT_ANA_DSDNA_PAIR: "ANA và anti-dsDNA ELISA tách dòng cùng phút",
  DVKT_RESP_BED_DAYS: "Thở máy và oxy — đối chiếu thời lượng với ngày giường",
  DVKT_VENT_BOUNDARY_HOURS: "Thở máy — đối chiếu giờ ngày vào và ra viện",
  DVKT_REHAB_DAILY: "Phục hồi chức năng — đối chiếu số kỹ thuật khác nhau trong ngày",
  DVKT_EYE_QTKT_SHORT_TIME: "Kỹ thuật Mắt có thời gian thực hiện ngắn hơn mức tối thiểu của quy trình kỹ thuật",
  PTTT_REPORT_MISMATCH: "Tường trình phẫu thuật (XML5) chưa khớp DVKT tính tiền hoặc phương pháp vô cảm",
  DVKT_REHAB_HAND_VISIT_CAP: "Tập tay và bàn tay — đối chiếu số lần/ngày và số ngày/lượt",
  DVKT_SWALLOW_VISIT_COUNT: "Tập nuốt — đối chiếu số lần trong lượt khám chữa bệnh",
  DVKT_SEX_MISMATCH: "DVKT không phù hợp giới tính",
  DVKT_OBSTETRIC_MONITOR_REPEAT: "Monitoring sản khoa nhiều hơn 1 lần/ngày",
  DVKT_HDF_ONLINE_FREQUENCY: "HDF Online nhiều ngày thực hiện trong tháng — cần đối chiếu chỉ định",
  DVKT_BIOPSY_WITHOUT_PATHOLOGY: "Nội soi sinh thiết không có giải phẫu bệnh",
  DVKT_TRANSFER_CLS_CODE_FORMAT: "Mã dịch vụ chuyển gửi cận lâm sàng/nhận chuyển giao kỹ thuật sai cấu trúc",
  DVKT_CATHETER_IN_SURGERY: "Đặt sonde bàng quang trong cơ cấu phẫu thuật",
  DVKT_CESAREAN_DRESSING_OVER_3: "Thay băng vết mổ lấy thai từ lần thứ 4",
  DVKT_BURN_BATH_OVER_CASE_CAP: "Tắm điều trị bỏng nhiều lần — kiểm tra phân loại vết bỏng",
  DVKT_WHIRLPOOL_OVER_CASE_CAP: "Điều trị bằng bồn xoáy/bể sục quá 05 lần/lượt KCB",
  DVKT_JOINT_INJECTION_OVER_CASE_CAP: "Tiêm khớp/gân — xác minh số vị trí và số đợt",
  DVKT_ORTHOSIS_PER_COURSE_OVER_CAP: "Áo nẹp/giày nẹp/nẹp WHO/SWASH — vượt 01 lần/đợt điều trị",
  DVKT_ADL_TRAINING_OVER_CAP: "Tập ADL với dụng cụ trợ giúp — vượt 10 lần/đợt điều trị",
  DVKT_COGNITIVE_TRAINING_OVER_CAP: "Tập tri giác và nhận thức — vượt 10 lần/lượt KCB (từ đủ 6 tuổi) hoặc 15 lần (dưới 6 tuổi)",
  DVKT_WHEELCHAIR_TRAINING_OVER_CAP: "Tập sử dụng và điều khiển xe lăn — vượt 03 lần/lần đầu sử dụng",
  DVKT_ORTHOSIS_MULTI_JOINT_OVER_CAP: "Nẹp HKAFO/KAPHO — vượt 03 lần/lần đầu sử dụng",
  DVKT_ORTHOSIS_SINGLE_USE_OVER_CAP: "Nẹp AFO/FO/giày chỉnh hình đái tháo đường/nẹp sau bỏng — vượt 01 lần/lần đầu sử dụng",
  ...PTTT_CDHA_RULE_CODES,
  ...LAB_DRUG_RULE_CODES,
  ...ADMIN_RULE_CODES,
  ...REFERENCE_RULE_CODES,
  ...TENDER_RULE_CODES,
  ...REFERRAL_RULE_CODES,
  ...PAYMENT_CONDITION_RULE_CODES,
} as Record<string, string>;
export const DVKT_RULE_GUIDE: Record<string, { title: string; todo: string }> = { ...Object.fromEntries(PAIR_RULES.map((r) => [`DVKT_PAIR_${r.id}`, { title: r.label, todo: r.todo }])), ...PTTT_CDHA_RULE_GUIDE, ...LAB_DRUG_RULE_GUIDE, ...ADMIN_RULE_GUIDE, ...REFERENCE_RULE_GUIDE, ...TENDER_RULE_GUIDE, ...REFERRAL_RULE_GUIDE, ...PAYMENT_CONDITION_RULE_GUIDE,
  DVKT_RESP_BED_DAYS: { title: DVKT_RULE_CODES.DVKT_RESP_BED_DAYS, todo: "Đối chiếu giờ và ngày, tỷ lệ thanh toán và tổng ngày giường. Không quy đổi lít hoặc tính tiền." },
  DVKT_VENT_BOUNDARY_HOURS: { title: DVKT_RULE_CODES.DVKT_VENT_BOUNDARY_HOURS, todo: "Đối chiếu giờ nhận và ra viện với ngày y lệnh. Dung sai một giờ là tham số nội bộ." },
  DVKT_PARALLEL_STAFF: { title: DVKT_RULE_CODES.DVKT_PARALLEL_STAFF, todo: "9.27 — Cùng lượt có nhiều dịch vụ khác nhân sự trùng phút thực hiện. Chỉ sàng lọc nội bộ, không xác định tiền." },
  ...Object.fromEntries(billingPairs.map(r => [r.code, { title: DVKT_RULE_CODES[r.code], todo: r.note }])),
  PTTT_REPORT_MISMATCH: { title: DVKT_RULE_CODES.PTTT_REPORT_MISMATCH, todo: "Mở tường trình phẫu thuật, thủ thuật của ca: đối chiếu cách làm (nội soi hay mổ mở), phương pháp vô cảm và tên phương pháp với DVKT đã tính tiền. Chọn lại đúng DVKT TT23 (dùng Tra cứu, gõ tên vắn tắt như tường trình để thấy các DVKT dễ nhầm) và sửa PP_VO_CAM nếu ghi sai. Chỉ cảnh báo, không tự tính tiền." },
  DVKT_EYE_QTKT_SHORT_TIME: { title: DVKT_RULE_CODES.DVKT_EYE_QTKT_SHORT_TIME, todo: "Đối chiếu giờ bắt đầu (NGAY_TH_YL) và giờ kết thúc (NGAY_KQ) với phiếu thủ thuật/phẫu thuật. Ghi đúng giờ thực tế nếu HIS ghi sai; nếu đúng là làm quá nhanh thì giải trình chuyên môn. Chỉ cảnh báo, không tự tính tiền." },
  DVKT_REHAB_HAND_VISIT_CAP: { title: DVKT_RULE_CODES.DVKT_REHAB_HAND_VISIT_CAP, todo: "DM2 mục 35 theo bảng đối chiếu nội bộ: một lần/ngày, 30 ngày/lượt KCB. Kiểm tra hồ sơ, hiệu lực và dữ liệu đủ; không tự tính tiền." },
  DVKT_REHAB_DAILY: { title: DVKT_RULE_CODES.DVKT_REHAB_DAILY, todo: "Kiểm tra ngày thực hiện và phân nhóm theo Chương XVII. Đối chiếu mục 18 Danh mục 2 và hồ sơ gốc. Không tự tính tiền từ số kỹ thuật." },
  DVKT_SWALLOW_VISIT_COUNT: { title: DVKT_RULE_CODES.DVKT_SWALLOW_VISIT_COUNT, todo: "Đối chiếu số lần tập nuốt, hồ sơ rối loạn nuốt và phạm vi lượt khám chữa bệnh với mục 39 Danh mục 2. Chưa xác định số tiền." },
  DVKT_SEX_MISMATCH: { title: DVKT_RULE_CODES.DVKT_SEX_MISMATCH, todo: "Kiểm tra giới tính mã hóa hoặc dịch vụ chỉ định nhầm người bệnh; sửa trên HIS." },
  DVKT_OBSTETRIC_MONITOR_REPEAT: { title: DVKT_RULE_CODES.DVKT_OBSTETRIC_MONITOR_REPEAT, todo: "Chỉ thanh toán 01 lần monitoring sản khoa mỗi ngày y lệnh; bỏ các lần thừa." },
  DVKT_TRANSFER_CLS_CODE_FORMAT: { title: DVKT_RULE_CODES.DVKT_TRANSFER_CLS_CODE_FORMAT, todo: "Theo QĐ 3556 (sửa Bảng 3 STT 3 QĐ 130): dịch vụ chuyển gửi cận lâm sàng ghi MA_DICH_VU dạng XX.YYYY.ZZZZ.K.WWWWW, nhận chuyển giao kỹ thuật dạng XX.YYYY.ZZZZ.C.WWWWW, WWWWW là mã cơ sở KBCB đủ 5 ký tự. Sửa mã trên HIS và đối chiếu WWWWW có trong danh sách cơ sở liên kết đã gửi BHXH." },
  DVKT_BIOPSY_WITHOUT_PATHOLOGY: { title: DVKT_RULE_CODES.DVKT_BIOPSY_WITHOUT_PATHOLOGY, todo: "Chuyên đề KT64 (bộ chuyên đề v4): nội soi có sinh thiết nhưng ca không có xét nghiệm giải phẫu bệnh/mô bệnh học. Kiểm tra mẫu sinh thiết có gửi giải phẫu bệnh (kể cả ở lượt khác) không; nếu không thì điều chỉnh về giá nội soi không sinh thiết. Không xét phẫu thuật ruột thừa: VBHN 17/VBHN-BYT Danh mục 2 không thanh toán giải phẫu bệnh bệnh phẩm ruột thừa, trừ u ruột thừa. Chỉ cảnh báo tham khảo, không tính tiền." },
  DVKT_HDF_ONLINE_FREQUENCY: { title: DVKT_RULE_CODES.DVKT_HDF_ONLINE_FREQUENCY, todo: "TT39/2024 DM2 mục 4: lọc máu chu kỳ tối đa 1 lần/tháng; kiểm tra các nhánh chỉ định khác, ngày vào viện, ngày thực hiện và hồ sơ. Chỉ sàng lọc, không tính tiền." },
  DVKT_CATHETER_IN_SURGERY: { title: DVKT_RULE_CODES.DVKT_CATHETER_IN_SURGERY, todo: "Đặt sonde bàng quang trong vòng 1 giờ trước/sau phẫu thuật đã nằm trong cơ cấu giá; bỏ dòng riêng." },
  ...Object.fromEntries(CASE_CAP_RULES.map((r) => [r.code, { title: r.label, todo: capNotes[r.topic] }])),
  DVKT_CESAREAN_DRESSING_OVER_3: { title: DVKT_RULE_CODES.DVKT_CESAREAN_DRESSING_OVER_3, todo: "Thay băng vết mổ lấy thai dài 15–30 cm không thanh toán từ lần thứ 4 (TT 39/2024 Điều 4đ khoản 4 điểm d)." },
};

// Giới hạn ranh giới từ (\b) để "búi trĩ" (bỏ dấu: bui) không bị nhầm với "bìu" (biu), "gam hoa" không khớp "am ho"...
const FEMALE_ONLY = /\b(tu cung|buong trung|am dao|am ho|co tu cung|phan phu|sieu am thai|do de|lay thai|nao hut thai|san khoa|vong tranh thai|khung chau)\b/;
const MALE_ONLY = /\b(tuyen tien liet|tinh hoan|tinh hoang|biu|duong vat|bao quy dau|tinh dich|tinh duc|thung tinh|ong dan tinh)\b/;

const norm = (l: ReviewLine) => normHeader(l.item_name ?? "");
const EYE_TIME = new Map(EYE_QTKT_TIMES.map((t) => [t[0], t] as const));
const hm = (v: string | null | undefined) => (v ? v.trim().replace(" ", "T").slice(0, 16) : null);
import { lineAmount as amountOf } from "./bhyt-excess";
const genderOf = (g: string | null | undefined): "M" | "F" | null => { const t = normHeader(g ?? ""); return t === "1" || t === "nam" ? "M" : t === "2" || t === "nu" ? "F" : null; };
const validDay = (day?: string | null): day is string => !!day && /^\d{4}-\d{2}-\d{2}$/.test(day) &&
  Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day;
const mk = (l: ReviewLine, rule_code: string, risk: FindingDraft["risk_level"], description: string, amount: number | null = amountOf(l)): FindingDraft => ({
  line_id: l.line_id ?? null, case_ref: l.case_ref, patient_code: l.patient_code ?? null, department: l.department, rule_code, issue_type: "CAN_LAM_SANG_LAP", risk_level: risk, item_code: l.item_code, item_name: l.item_name,
  order_date: l.order_date, ordering_staff: l.ordering_staff, performing_staff: l.performing_staff, amount_at_risk: amount, description,
});

// Chuyên đề 3.7 / 3.101. Chỉ đối chiếu mã thuộc danh mục đã rà, trong một lượt.
// Không cộng số lần vào số kỹ thuật khác nhau. Dòng lặp cần xem hồ sơ.
function reviewRehabDay(group: ReviewLine[], recorder: EvidenceRecorder, out: FindingDraft[]) {
  const code = "DVKT_REHAB_DAILY";
  const byDay = new Map<string, { items: Map<number, ReviewLine>; uncertain: boolean }>();
  let invalid = false;
  for (const l of group) {
    if (!l.service_code_column || !/^(BS_)?17\./i.test(l.item_code)) continue;
    if (["DRUG", "SUPPLY", "BLOOD", "BED", "TRANSPORT", "EXAM"].includes(maNhomKind(l.group_code))) continue;
    const day = l.exec_date;
    if (!validDay(day) || day < "2025-01-01" || day > "2027-12-31" ||
        !l.visit_id || l.visit_id !== l.case_ref || !validDay(l.admit_date) ||
        l.admit_date < "2025-01-01" || day < l.admit_date ||
        (l.discharge_date && (!validDay(l.discharge_date) || day > l.discharge_date))) {
      invalid = true;
      continue;
    }
    const bucket = byDay.get(day) ?? { items: new Map<number, ReviewLine>(), uncertain: false };
    byDay.set(day, bucket);
    const match = /^17\.(\d{1,4})(?:\.\d{4})?$/.exec(l.item_code);
    const id = Number(match?.[1]);
    if (!match || id < 1 || id > 252 || !Number.isSafeInteger(l.quantity) || (l.quantity ?? 0) <= 0 ||
        normHeader(l.unit_name ?? "") !== "lan") {
      bucket.uncertain = true;
      continue;
    }
    if (l.quantity !== 1 || bucket.items.has(id)) bucket.uncertain = true;
    if (!bucket.items.has(id)) bucket.items.set(id, l);
  }
  if (!invalid && !byDay.size) return;
  if (invalid) recorder.noData(code, "Thiếu mã lượt hoặc ngày thực hiện hợp lệ trong giai đoạn đối chiếu");
  const mixed = new Set(group.map(l => l.patient_code?.trim()).filter(Boolean)).size > 1 ||
    new Set(group.map(l => l.admit_date).filter(Boolean)).size > 1;
  for (const [day, { items, uncertain }] of byDay) {
    if (mixed) {
      recorder.noData(code, "Nhiều mã người bệnh hoặc ngày vào trong cùng lượt");
      continue;
    }
    const ids = [...items.keys()].sort((a, b) => a - b);
    // Chương XVII, phần A và G. Không gộp vận động trị liệu vào vật lý trị liệu.
    const physical = ids.filter(id => id <= 30 || (id >= 157 && id <= 166)).length;
    const other = ids.length - physical;
    const reasons = [];
    if (ids.length > 6) reasons.push(`tổng ${ids.length}/6`);
    if (physical > 4) reasons.push(`vật lý trị liệu ${physical}/4`);
    if (other > 3) reasons.push(`kỹ thuật khác ${other}/3`);
    if (!reasons.length && uncertain) {
      recorder.noData(code, "Cần kiểm tra mã bổ sung, đơn vị, số lượng hoặc kỹ thuật lặp");
      continue;
    }
    recorder.ok(code);
    if (reasons.length) out.push({ review_day: day, ...mk(items.get(ids[0])!, code, "LOW",
      `Ngày thực hiện ${day}, số mã kỹ thuật PHCN khác nhau cần đối chiếu: ${reasons.join(", ")}. Kiểm tra hồ sơ và phạm vi thanh toán.`, null) });
  }
}

export function runDvktChecks(lines: ReviewLine[], rec?: EvidenceRecorder, interactionItems: readonly InteractionCatalogItem[] = []): FindingDraft[] {
  const out: FindingDraft[] = [];
  const R = rec ?? new EvidenceRecorder();
  R.ran(...billingPairs.map(r => r.code), ...timeChecks, ...respiratoryCodes);
  R.ran("DVKT_REHAB_HAND_VISIT_CAP", "DVKT_REHAB_DAILY", "DVKT_SWALLOW_VISIT_COUNT", "DVKT_EYE_QTKT_SHORT_TIME", PTTT_REPORT_CODE);
  R.ran(...PAIR_RULES.map((p) => `DVKT_PAIR_${p.id}`), "DVKT_SEX_MISMATCH", "DVKT_OBSTETRIC_MONITOR_REPEAT", "DVKT_CATHETER_IN_SURGERY", "DVKT_CESAREAN_DRESSING_OVER_3", "DVKT_HDF_ONLINE_FREQUENCY", "DVKT_TRANSFER_CLS_CODE_FORMAT", "DVKT_BIOPSY_WITHOUT_PATHOLOGY", ...CASE_CAP_RULES.map((r) => r.code));
  const rehab: FindingDraft[] = [];
  const byCase = new Map<string, ReviewLine[]>();
  for (const l of lines) { const k = l.case_ref.toLowerCase(); byCase.set(k, [...(byCase.get(k) ?? []), l]); }
  const hasName = (g: ReviewLine[], r: RegExp) => g.some((l) => r.test(norm(l)));

  for (const g of byCase.values()) {
    reviewRehabDay(g, R, rehab);
    // DM2 item 35: internal mapping, manual review only until source and effective dates are verified.
    const handCode = "DVKT_REHAB_HAND_VISIT_CAP";
    const hands = g.filter(l => /^(?:ky thuat )?tap tay va ban tay cho nguoi benh liet nua nguoi va liet tuy$/.test(norm(l)) &&
      !["DRUG", "SUPPLY", "BLOOD", "BED", "EXAM", "TRANSPORT"].includes(maNhomKind(l.group_code)));
    if (hands.length) {
      const first = hands[0];
      const patients = new Set(g.map(l => l.patient_code?.trim()).filter(Boolean));
      const ids = hands.map(l => l.line_id);
      if (!first.case_ref.trim() || !first.visit_id || first.visit_id !== first.case_ref ||
          !g.every(l => l.visit_id === first.visit_id && l.case_ref === first.case_ref) || patients.size > 1 ||
          !ids.every(Boolean) || new Set(ids).size !== ids.length ||
          !validDay(first.admit_date) || first.admit_date < "2025-01-01" ||
          !hands.every(l => l.admit_date === first.admit_date && validDay(l.exec_date) &&
            l.exec_date >= first.admit_date! && (!l.discharge_date || (validDay(l.discharge_date) && l.exec_date <= l.discharge_date)) &&
            normHeader(l.unit_name ?? "") === "lan" && Number.isSafeInteger(l.quantity) && (l.quantity ?? 0) > 0)) {
        R.noData(handCode, "Cần lượt KCB thống nhất, định danh dòng không trùng, ngày thực hiện và số lần nguyên dương. Không suy từ ngày y lệnh.");
      } else {
        R.ok(handCode);
        const days = new Map<string, ReviewLine[]>();
        for (const l of hands) days.set(l.exec_date!, [...(days.get(l.exec_date!) ?? []), l]);
        for (const [day, block] of days) {
          const n = block.reduce((a,l) => a + l.quantity!, 0);
          if (n > 1) out.push(mk(block[0], handCode, "LOW", `DM2 mục 35 (VBHN 17 tr.37, đã đọc bản gốc): ${n} lần tập tay và bàn tay ngày ${day}, vượt mốc đối chiếu 1 lần/ngày. Kiểm tra hồ sơ; không xác định tiền.`, null));
        }
        if (days.size > 30) out.push(mk(first, handCode, "LOW", `DM2 mục 35 (VBHN 17 tr.37, đã đọc bản gốc): ${days.size} ngày thực hiện trong lượt KCB, vượt mốc đối chiếu 30 ngày. Không xác định tiền.`, null));
      }
    }
    reviewRespiratory(g, R, out);
    reviewServiceTimes(g, R, out);
    reviewBillingPairs(g, R, out);
    const keyed = g.map((l) => ({ l, k: norm(l) })).filter((x) => x.k);
    // Nguồn 1, 3.78. Kiểm tra số lần kê khai, không suy ra số tiền hay chẩn đoán.
    const swallow = keyed.filter(({ k }) => k === "tap nuot").map(({ l }) => l);
    if (swallow.length) {
      const code = "DVKT_SWALLOW_VISIT_COUNT";
      const first = swallow[0];
      const admission = first.admit_date;
      const quantity = swallow.reduce((sum, l) => sum + (l.quantity ?? 0), 0);
      const consistent = !!first.visit_id && first.visit_id === first.case_ref &&
        g.every(l => l.visit_id === first.visit_id && l.case_ref === first.case_ref) &&
        new Set(g.map(l => l.patient_code?.trim()).filter(Boolean)).size <= 1;
      if (!consistent) R.noData(code, "Chưa xác định duy nhất một lượt khám chữa bệnh");
      else if (!validDay(admission) || admission < "2025-01-01" ||
        !swallow.every(l => l.admit_date === admission && validDay(l.exec_date) && l.exec_date >= admission &&
          (!l.discharge_date || (validDay(l.discharge_date) && l.exec_date <= l.discharge_date)))) {
        R.noData(code, "Cần ngày vào và ngày thực hiện hợp lệ trong giai đoạn đối chiếu từ 01/01/2025");
      } else if (!Number.isSafeInteger(quantity) || !swallow.every(l =>
        normHeader(l.unit_name ?? "") === "lan" && Number.isSafeInteger(l.quantity) && (l.quantity ?? 0) > 0)) {
        R.noData(code, "Cần số lượng nguyên dương và đơn vị lần cho mọi dòng tập nuốt");
      } else {
        R.ok(code);
        if (quantity > 5) out.push(mk(first, code, "LOW",
          `Ghi nhận ${quantity} lần tập nuốt trong một lượt, vượt mốc 5 lần cần đối chiếu. Kiểm tra hồ sơ và các dòng trùng trước khi kết luận.`, null));
      }
    }
    for (const rule of PAIR_RULES) {
      const skipCompanion = !companionWanted(rule);
      const A = keyed.filter((x) => rule.a(x.k) && (rule.aLine?.(x.l) ?? true) && !(skipCompanion && COMPANION_LINE.test(x.k))); const B = keyed.filter((x) => rule.b(x.k) && !(skipCompanion && COMPANION_LINE.test(x.k)));
      if (!A.length || !B.length) continue;
      for (const y of B) {
        const candidates = A.filter((c) => c.l !== y.l && (rule.same?.(c.k, y.k) ?? true));
        if (!candidates.length) continue;
        if (SAME_TIME_PAIRS[rule.id]) {
          const code = "DVKT_PAIR_" + rule.id;
          // TT39 DM2 mục 109 (Doppler tim) và mục 104 (điện tâm đồ khi lập trình máy tạo nhịp): cùng thời điểm chỉ định, không phải chỉ cùng ngày.
          const stamp = (l: ReviewLine) => {
            const s = l.order_at;
            return s && validDay(l.order_date) && s.slice(0, 10) === l.order_date && /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2})?$/.test(s) &&
              Number.isFinite(Date.parse(s.replace(" ", "T") + "Z")) ? (s.length === 16 ? s.replace(" ", "T") + ":00" : s.replace(" ", "T")) : null;
          };
          const current = (l: ReviewLine) => validDay(l.admit_date) && l.admit_date >= "2025-01-01" && validDay(l.order_date) && l.order_date >= l.admit_date;
          const yTime = stamp(y.l);
          if (!current(y.l) || !yTime) { R.noData(code, "Thiếu ngày vào viện hoặc thời điểm chỉ định hợp lệ theo TT39"); continue; }
          const x = candidates.find(c => current(c.l) && stamp(c.l) === yTime);
          if (!x && candidates.some(c => !current(c.l) || !stamp(c.l))) { R.noData(code, "Thiếu thời điểm chỉ định dịch vụ đối chiếu"); continue; }
          R.ok(code);
          if (x) out.push(mk(y.l, code, "LOW", SAME_TIME_PAIRS[rule.id].replace("{t}", yTime), null));
          continue;
        }
        if (!validDay(y.l.order_date)) { R.noData(`DVKT_PAIR_${rule.id}`, "Thiếu ngày y lệnh hợp lệ để xét cùng ngày"); continue; }
        const sameDay = V21_ORDER_DAY_PAIRS.has(rule.id) ? sameOrderDay : sameDoneDay; // cặp v2.1: theo NGAY_YL; cặp khác: theo NGAY_TH_YL, thiếu mới dùng ngày y lệnh
        const before = (c: { l: ReviewLine }) => { if (!rule.dayBefore || !validDay(c.l.order_date) || !validDay(y.l.order_date)) return false; const gap = dayIndex(c.l.order_date!) - dayIndex(y.l.order_date!); return gap >= 1 && gap <= rule.dayBefore; };
        const x = candidates.find((c) => sameDay(c.l, y.l)) ?? candidates.find(before);
        if (!x && candidates.some((c) => !validDay(c.l.order_date))) { R.noData(`DVKT_PAIR_${rule.id}`, "Thiếu ngày y lệnh của dịch vụ đối chiếu"); continue; }
        R.ok(`DVKT_PAIR_${rule.id}`);
        if (!x) continue;
        const dropB = rule.drop === "b" || (rule.drop === "cheaper" && (amountOf(y.l) ?? 0) <= (amountOf(x.l) ?? 0));
        const [keep, drop] = dropB ? [x.l, y.l] : [y.l, x.l];
        if (rule.id === "ENTROPION_WITH_ANESTHESIA") {
          R.noData(`DVKT_PAIR_${rule.id}`, "Cần xác nhận hồ sơ gây mê và giá được duyệt; ngoại lệ chuyên khoa Mắt");
          out.push(mk(drop, `DVKT_PAIR_${rule.id}`, "LOW", `${rule.label}: gây mê riêng có thể được thanh toán theo Điều 4đ khoản 11 TT 39/2024; đối chiếu hồ sơ, không mặc định giảm trừ.`, null));
          continue;
        }
        const when = !drop.order_date ? "cùng ca" : keep.order_date && keep.order_date !== drop.order_date ? `cùng hồ sơ, ${drop.item_code} ngày ${drop.order_date} làm trước ${keep.item_code} ngày ${keep.order_date}` : `cùng ngày ${drop.order_date}`;
        const where = `${rule.label}: có ${keep.item_code}${keep.item_name ? ` (${keep.item_name})` : ""} ${when}. Cơ sở: ${rule.basis}.`;
        if (PAIR_PRIMARY_BASIS.has(rule.id)) out.push(mk(drop, `DVKT_PAIR_${rule.id}`, "MEDIUM", where));
        else if (TT39_COMPANION_PAIRS.has(rule.id)) out.push(mk(drop, `DVKT_PAIR_${rule.id}`, "LOW", `${where}${TT39_COMPANION_NOTE} Chỉ cảnh báo, không tính tiền.`, null));
        else out.push(mk(drop, `DVKT_PAIR_${rule.id}`, "LOW", `${where} Căn cứ cặp dịch vụ này CHƯA đối chiếu được văn bản gốc (chuyên đề/quy trình kỹ thuật): chỉ cảnh báo cần đối chiếu quy trình và hồ sơ, không xác định tiền.${rule.id === "COLON_ENDOSCOPY_WITH_GENERAL_ANESTHESIA" ? " Lưu ý Điều 4đ khoản 11 VBHN 17: giá thủ thuật chưa gồm gây mê (trừ khi tên dịch vụ ghi đã gồm gây mê) nên gây mê của thủ thuật có thể được thanh toán riêng." : ""}`, null));
      }
    }
    // Giới tính: dịch vụ chỉ dành cho một giới nhưng người bệnh mã hóa giới kia.
    const gender = genderOf(g.find((l) => l.gender)?.gender);
    for (const { k } of keyed) if (FEMALE_ONLY.test(k) || MALE_ONLY.test(k)) { if (gender) R.ok("DVKT_SEX_MISMATCH"); else R.noData("DVKT_SEX_MISMATCH", "Thiếu hoặc không nhận diện được giới tính"); }
    if (gender) for (const { l, k } of keyed) {
      if ((gender === "M" && FEMALE_ONLY.test(k)) || (gender === "F" && MALE_ONLY.test(k))) out.push(mk(l, "DVKT_SEX_MISMATCH", "HIGH", `Dịch vụ "${l.item_name}" dành cho ${gender === "M" ? "nữ" : "nam"} nhưng người bệnh mã hóa giới tính ${gender === "M" ? "nam" : "nữ"}.`));
    }
    // Số lần/ngày.
    const repeat = (test: RegExp, rule: string, label: string) => {
      const perDay = new Map<string, ReviewLine[]>();
      for (const { l, k } of keyed) if (test.test(k)) { if (!validDay(l.order_date)) R.noData(rule, "Thiếu ngày y lệnh hợp lệ"); else if (qtyOf(l) === null) R.noData(rule, "Thiếu số lượng"); else R.ok(rule); }
      for (const { l, k } of keyed) if (validDay(l.order_date) && qtyOf(l) !== null && test.test(k)) perDay.set(l.order_date ?? "", [...(perDay.get(l.order_date ?? "") ?? []), l]);
      for (const [day, ls] of perDay) {
        const qty = qtyKnown(ls).sum;
        if (qty > 1 + 1e-9) for (const e of excessByLine(ls, 1)) out.push(mk(e.l, rule, "MEDIUM", `${label}: ${qty} lần${day ? ` trong ngày ${day}` : ""}, vượt mốc 01 lần/ngày. Mốc này CHƯA đối chiếu được văn bản gốc (VBHN 17 không quy định): chỉ cảnh báo cần đối chiếu quy trình/bảng giá được duyệt, không xác định tiền.`, null));
      }
    };
    repeat(/monitoring san khoa|theo doi tim thai.*monitor/, "DVKT_OBSTETRIC_MONITOR_REPEAT", "Monitoring sản khoa");
    // KT64 (bộ chuyên đề v4, 18/12/2026): nội soi sinh thiết phải có giải phẫu bệnh/mô bệnh học trong ca. PT ruột thừa KHÔNG là điều kiện kích hoạt:
    // VBHN 17/VBHN-BYT Danh mục 2 (mục giải phẫu bệnh) không thanh toán giải phẫu bệnh bệnh phẩm ruột thừa, trừ u ruột thừa.
    const hasPatho = hasName(g, /(giai phau benh|mo benh hoc|te bao hoc|patholog)/);
    for (const { k } of keyed) if (/noi soi/.test(k) && BIOPSY_YES(k)) R.ok("DVKT_BIOPSY_WITHOUT_PATHOLOGY");
    if (!hasPatho) for (const { l, k } of keyed) {
      if (/noi soi/.test(k) && BIOPSY_YES(k)) out.push(mk(l, "DVKT_BIOPSY_WITHOUT_PATHOLOGY", "LOW", `"${l.item_name}" nhưng trong ca không có xét nghiệm giải phẫu bệnh/mô bệnh học (chuyên đề KT64). Có thể mẫu gửi giải phẫu bệnh ở lượt khác: đối chiếu hồ sơ bệnh án. Chỉ cảnh báo tham khảo, không xác định tiền.`, null));
    }
    // Sonde bàng quang trong vòng 1 giờ quanh phẫu thuật.
    const surgeries = keyed.filter((x) => /^phau thuat/.test(x.k) && (x.l.order_at ?? "").length > 10);
    for (const { l } of keyed.filter((x) => /dat (ong )?(thong|sonde) bang quang|thong tieu/.test(x.k))) {
      if ((l.order_at ?? "").length <= 10) R.noData("DVKT_CATHETER_IN_SURGERY", "Thiếu giờ y lệnh (chỉ có ngày) nên không xét được khoảng ±1 giờ quanh phẫu thuật"); else R.ok("DVKT_CATHETER_IN_SURGERY");
      const near = surgeries.find((s) => { const m = minutesBetween(l.order_at, s.l.order_at); return m !== null && Math.abs(m) <= 60; });
      if (near) out.push(mk(l, "DVKT_CATHETER_IN_SURGERY", "MEDIUM", `Đặt sonde bàng quang lúc ${l.order_at} cách phẫu thuật ${near.l.item_code} (${near.l.order_at}) ≤ 1 giờ; có thể đã nằm trong cơ cấu giá phẫu thuật. Căn cứ chưa đối chiếu văn bản gốc: chỉ cảnh báo, không xác định tiền.`, null));
    }
    // Giới hạn số lần/vị trí theo ca (3.74, 3.79, 3.91): đếm số lượng hợp lệ; dòng thiếu số lượng → thiếu dữ liệu; vượt ngưỡng → cảnh báo, tiền null.
    for (const r of CASE_CAP_RULES) {
      const hit = keyed.filter((x) => r.name.test(x.k));
      const { sum, known } = qtyKnown(hit.map((x) => x.l));
      const cogAmbiguous = r.code === "DVKT_COGNITIVE_TRAINING_OVER_CAP" && hit.length > 0 && hit.every((x) => lineAge(x.l) === null) && sum > 10 + 1e-9 && sum <= r.cap + 1e-9;
      // Tiêm khớp (DM2 mục 13): điều kiện "1 mũi/vị trí" cần vị trí (và bên) xác định từ tên dịch vụ; không xác định được → chưa đánh giá được điều kiện này (không coi là đạt).
      const jointSites = r.code === "DVKT_JOINT_INJECTION_OVER_CASE_CAP" ? new Map<ReviewLine, { key: string | null; certain: boolean }>() : null;
      if (jointSites) {
        const per = new Map<string, number>();
        for (const x of hit) { const js = jointSiteOf(x.k); const key = js.site ? `${js.site}|${js.side ?? ""}` : null; (key ? per.set(key, (per.get(key) ?? 0) + 1) : 0); jointSites.set(x.l, { key, certain: !!js.site && (js.side !== null) }); }
      }
      for (const x of hit) { if (qtyOf(x.l) === null) R.noData(r.code, "Thiếu số lượng"); else if (jointSites && (!x.l.patient_code || !validDay(x.l.order_date))) R.noData(r.code, "Thiếu mã người bệnh hoặc ngày y lệnh: chưa đánh giá được điều kiện không quá 3 đợt/12 tháng (mục 13)"); else if (jointSites && (() => { const j = jointSites.get(x.l)!; return !j.key || (!j.certain && (qtyOf(x.l)! > 1 || hit.filter((y) => jointSites.get(y.l)!.key === j.key).length > 1)); })()) R.noData(r.code, "Không xác định được vị trí/bên của tiêm khớp từ tên dịch vụ nên chưa đánh giá được điều kiện 1 mũi/vị trí/đợt (mục 13)"); else if (cogAmbiguous) R.noData(r.code, "Thiếu ngày sinh/tuổi: ngưỡng 10 lần (từ đủ 6 tuổi) hay 15 lần (dưới 6 tuổi) chưa xác định"); else R.ok(r.code); }
      // DM2 mục 26 (VBHN 17 tr.35): từ đủ 6 tuổi tối đa 10 lần/lượt; dưới 6 tuổi tối đa 15 lần/lượt. Có tuổi → dùng đúng ngưỡng; thiếu tuổi → chỉ kết luận khi > 15, vùng 10–15 là chưa đánh giá được.
      if (r.code === "DVKT_COGNITIVE_TRAINING_OVER_CAP" && hit.length) {
        const ages = hit.map((x) => lineAge(x.l)).filter((a): a is number => a !== null);
        const age = ages.length ? Math.min(...ages) : null;
        if (age !== null && age >= 6 && sum > 10 + 1e-9) { for (const l of known) out.push(mk(l, r.code, "LOW", `Tập tri giác và nhận thức: ghi nhận ${sum} lần trong lượt, người bệnh từ đủ 6 tuổi tối đa 10 lần/lượt (DM2 mục 26, VBHN 17 tr.35). Cần đối chiếu hồ sơ, chưa xác định tiền.`, null)); continue; }
      }
      // DM2 mục 27: tối đa không quá 02 DVKT ADL/ngày.
      if (r.code === "DVKT_ADL_TRAINING_OVER_CAP") {
        const byDay = new Map<string, Set<string>>();
        for (const x of hit) { const d = (x.l.exec_date ?? x.l.order_date ?? "").slice(0, 10); if (!d) continue; (byDay.get(d) ?? byDay.set(d, new Set()).get(d)!).add(x.l.item_code.toLowerCase()); }
        for (const [d, codes] of byDay) if (codes.size > 2) for (const x of hit) if ((x.l.exec_date ?? x.l.order_date ?? "").slice(0, 10) === d) out.push(mk(x.l, r.code, "LOW", `Tập ADL: ${codes.size} dịch vụ kỹ thuật ADL trong ngày ${d}, tối đa không quá 02 DVKT/ngày (DM2 mục 27, VBHN 17 tr.35). Cần đối chiếu hồ sơ, chưa xác định tiền.`, null));
      }
      // DM2 mục 13 (VBHN 17 tr.34): mỗi đợt tối đa 3 vị trí VÀ mỗi vị trí tối đa 1 mũi. Vị trí lấy từ TÊN dịch vụ (không từ mã). Chỉ kết luận khi vị trí và bên xác định; "đợt điều trị" được xem là một hồ sơ (MA_LK) — cần xác minh. Khi tổng đã vượt 3 thì phát hiện trần bên dưới đã bao phủ.
      if (jointSites && sum <= r.cap + 1e-9) {
        const by = new Map<string, ReviewLine[]>();
        for (const l of known) { const j = jointSites.get(l)!; if (j.key && j.certain) (by.get(j.key) ?? by.set(j.key, []).get(j.key)!).push(l); }
        for (const [, ls] of by) { const q = ls.reduce((n, l) => n + (l.quantity as number), 0); if (q > 1 + 1e-9) for (const l of ls) out.push(mk(l, r.code, "LOW", `Tiêm khớp/gân: cùng một vị trí và bên (theo tên dịch vụ) ghi nhận ${q} mũi trong hồ sơ; VBHN 17 DM2 mục 13 quy định mỗi vị trí tối đa 1 mũi/đợt điều trị. Cần xác minh các mũi thuộc cùng một đợt hay khác đợt (hệ thống xem một hồ sơ là một đợt); chưa xác định tiền.`, null)); }
      }
      if (sum > r.cap + 1e-9) for (const l of known) out.push(mk(l, r.code, "LOW", `${r.label}: ghi nhận ${sum} trong ca (chuyên đề ${r.topic}). ${capNotes[r.topic]} Chỉ cần đối chiếu hồ sơ, chưa xác định tiền.`, null));
    }
    // Thay băng vết mổ 15–30 cm trong mổ lấy thai: từ lần thứ 4 trở đi không thanh toán.
    if (hasName(g, /lay thai/)) {
      const dr = keyed.filter((x) => /thay bang vet mo/.test(x.k) && /(tren 15|15 ?cm? den 30)/.test(x.k) && !/(<|≤|duoi|khong qua) ?=? ?15/.test(x.k));
      for (const x of dr) { if (qtyOf(x.l) === null) R.noData("DVKT_CESAREAN_DRESSING_OVER_3", "Thiếu số lượng"); else R.ok("DVKT_CESAREAN_DRESSING_OVER_3"); }
      const qty = qtyKnown(dr.map((x) => x.l)).sum;
      if (qty > 3 + 1e-9) for (const e of excessByLine(dr.map((x) => x.l), 3)) out.push(mk(e.l, "DVKT_CESAREAN_DRESSING_OVER_3", "MEDIUM", `Thay băng vết mổ lấy thai dài 15–30 cm: ${qty} lần, không thanh toán từ lần thứ 4. ${EXCESS_NOTE}`, e.amount));
    }
  }

  // DM2 mục 13 (VBHN 17 tr.34): không quá 03 đợt điều trị tiêm khớp/gân trong 12 tháng. Xét THEO NGƯỜI BỆNH qua mọi hồ sơ; "đợt" = một hồ sơ (MA_LK) có tiêm khớp (cần xác minh). Cửa sổ 12 tháng lịch tính lùi từ ngày y lệnh đầu của đợt. Thiếu mã người bệnh/ngày y lệnh → không đưa vào (đã ghi "chưa đánh giá được" ở bằng chứng).
  {
    const JOINT_CODE = "DVKT_JOINT_INJECTION_OVER_CASE_CAP";
    const rule = CASE_CAP_RULES.find((c) => c.code === JOINT_CODE)!;
    const byPatient = new Map<string, Map<string, ReviewLine[]>>();
    for (const l of lines) {
      if (!rule.name.test(norm(l)) || qtyOf(l) === null || (qtyOf(l) as number) <= 0 || !l.patient_code || !validDay(l.order_date)) continue;
      const p = l.patient_code.trim().toLowerCase(); const cs = byPatient.get(p) ?? byPatient.set(p, new Map()).get(p)!;
      (cs.get(l.case_ref.toLowerCase()) ?? cs.set(l.case_ref.toLowerCase(), []).get(l.case_ref.toLowerCase())!).push(l);
    }
    const dnum = (d: string) => Math.floor(Date.parse(`${d.slice(0, 10)}T00:00:00Z`) / 86_400_000);
    const minus12m = (d: string) => { const [y, m, dd] = d.slice(0, 10).split("-").map(Number); const last = new Date(Date.UTC(y - 1, m, 0)).getUTCDate(); return Math.floor(Date.UTC(y - 1, m - 1, Math.min(dd, last)) / 86_400_000); };
    for (const cs of byPatient.values()) {
      const eps = [...cs.values()].map((ls) => ({ ls, d: ls.map((l) => l.order_date!.slice(0, 10)).sort()[0] })).sort((a, b) => a.d.localeCompare(b.d));
      for (let i = 0; i < eps.length; i++) {
        const from = minus12m(eps[i].d);
        const n = eps.filter((e, j) => j <= i && dnum(e.d) > from).length;
        if (n > 3) for (const l of eps[i].ls) out.push(mk(l, JOINT_CODE, "LOW", `Tiêm khớp/gân: đây là đợt thứ ${n} (theo hồ sơ) của người bệnh trong 12 tháng gần nhất; VBHN 17 DM2 mục 13 quy định không quá 03 đợt điều trị/12 tháng. Cần xác minh các hồ sơ có phải các đợt điều trị riêng biệt; chưa xác định tiền.`, null));
      }
    }
  }

  // TT39 DM2 mục 4: lọc máu chu kỳ tối đa 1 lần/tháng; các nhánh khác cần hồ sơ lâm sàng.
  // Chỉ sàng lọc ngày thực hiện khác nhau trong cùng tháng lịch; không suy ra chu kỳ/ngoại lệ hoặc tiền.
  const hdf = new Map<string, ReviewLine[]>();
  // Bộ quy tắc v2.1 (mới): mã chuyển gửi CLS (.K.) / nhận chuyển giao kỹ thuật (.C.) phải đúng XX.YYYY.ZZZZ.K|C.WWWWW (WWWWW = mã cơ sở 5 ký tự).
  // Chưa có danh sách cơ sở liên kết đã gửi BHXH nên chỉ kiểm cấu trúc; đối chiếu danh sách nêu trong hướng dẫn.
  const TRANSFER_CODE_RE = /^[0-9A-Z]{2}\.[0-9A-Z]{4}\.[0-9A-Z]{4}\.(K|C)\.[0-9A-Z]{5}$/;
  for (const l of lines) {
    const kind = maNhomKind(l.group_code);
    if (kind === "DRUG" || kind === "SUPPLY" || kind === "BLOOD") continue;
    const code = (l.item_code ?? "").trim();
    if (!/\.(K|C)\./.test(code)) continue;
    R.ok("DVKT_TRANSFER_CLS_CODE_FORMAT");
    if (!TRANSFER_CODE_RE.test(code)) out.push(mk(l, "DVKT_TRANSFER_CLS_CODE_FORMAT", "LOW", `MA_DICH_VU "${code}" có hậu tố chuyển gửi/chuyển giao nhưng không đúng cấu trúc XX.YYYY.ZZZZ.K.WWWWW (chuyển gửi cận lâm sàng) hoặc XX.YYYY.ZZZZ.C.WWWWW (nhận chuyển giao kỹ thuật), WWWWW là mã cơ sở KBCB đủ 5 ký tự (QĐ 3556). Đối chiếu hồ sơ; chỉ cảnh báo, không tính tiền.`, null));
  }
  const hdfCode = "DVKT_HDF_ONLINE_FREQUENCY";
  // Ca có ICD (bất kỳ dòng nào) cường cận giáp thứ phát E21.1 hoặc Amyloidosis E85.
  const hdfExcluded = new Set(lines.filter((l) => /(^|[^A-Z0-9])(E21\.?1|E85)/i.test(l.icd ?? "")).map((l) => l.case_ref.toLowerCase()));
  for (const l of lines) {
    if (!/hdf on ?line|hemodiafiltration.*on ?line/.test(norm(l))) continue;
    const patient = l.patient_code?.trim().toLowerCase();
    const day = l.exec_date;
    if (!patient || !validDay(day) || !validDay(l.admit_date) || l.admit_date < "2025-01-01" || day < l.admit_date) {
      R.noData(hdfCode, "Thiếu mã người bệnh/ngày thực hiện/ngày vào viện theo TT39; không áp hồi tố"); continue;
    }
    R.ok(hdfCode);
    // Bộ quy tắc v2.1: loại trừ cường cận giáp thứ phát (E21.1) và Amyloidosis (E85) — nhánh chỉ định khác của DM2 mục 4.
    if (hdfExcluded.has(l.case_ref.toLowerCase())) continue;
    const key = JSON.stringify([patient, day.slice(0, 7)]);
    hdf.set(key, [...(hdf.get(key) ?? []), l]);
  }
  for (const ls of hdf.values()) {
    const sorted = [...ls].sort((a,b) => a.exec_date!.localeCompare(b.exec_date!) || (a.line_id ?? a.case_ref).localeCompare(b.line_id ?? b.case_ref));
    const days = [...new Map(sorted.map(l => [l.exec_date!, l])).values()];
    for (const l of days.slice(1)) out.push(mk(l, hdfCode, "LOW", "HDF Online có nhiều ngày thực hiện trong tháng " + l.exec_date!.slice(0,7) + "; DM2 mục 4 TT39/2024 giới hạn 1 lần/tháng cho lọc máu chu kỳ. Cần xác minh chỉ định khác, xét nghiệm và biến chứng; không xác định tiền.", null));
  }

  // Chuyên đề DVKT_64 (BHXH tỉnh T7-8/2026: DVKT không đủ thời gian theo quy định). Chỉ kỹ thuật Mắt có bảng thời gian theo QĐ 3517/3518/3519
  // (12/11/2025). Khớp đúng tên quy trình sau chuẩn hóa; cần đủ giờ bắt đầu và giờ kết thúc. Mức đề xuất mới chưa ban hành chỉ ghi để tham khảo.
  const eyeCode = "DVKT_EYE_QTKT_SHORT_TIME";
  for (const l of lines) {
    if (!/^(BS_)?14\./i.test((l.item_code ?? "").trim())) continue;
    const t = EYE_TIME.get(norm(l));
    if (!t) continue;
    const mins = minutesBetween(hm(l.exec_at), hm(l.result_at));
    if (mins === null || mins < 0) { R.noData(eyeCode, "Thiếu giờ bắt đầu (NGAY_TH_YL) hoặc giờ kết thúc (NGAY_KQ)"); continue; }
    R.ok(eyeCode);
    if (mins >= t[4]) continue;
    const prop = t[6] ? ` Mức BYT đề xuất sau họp (chưa ban hành, không dùng kết luận): ${t[6].replace(/^Khoảng\s*/i, "")}.` : "";
    out.push(mk(l, eyeCode, "LOW", `Thực hiện ${mins} phút (${l.exec_at} → ${l.result_at}), ngắn hơn mức tối thiểu ${t[4]} phút của quy trình "${t[3]}" (QĐ ${t[1]}/QĐ-BYT ngày 12/11/2025, STT ${t[2]}: ${t[4]}–${t[5]} phút).${prop} Đối chiếu phiếu thủ thuật/phẫu thuật.`, null));
  }

  // Tường trình (XML5.PHAU_THUAT) so với DVKT phẫu thuật, thủ thuật tính tiền và PP_VO_CAM (chuẩn dữ liệu QĐ 130 sửa đổi). Chỉ cảnh báo.
  out.push(...runPtttReportChecks(lines, R, mk));

  const uniq = new Map<string, FindingDraft>();
  for (const f of out) { const perLine = f.rule_code === "DVKT_OBSTETRIC_MONITOR_REPEAT" || f.rule_code === "DVKT_EYE_QTKT_SHORT_TIME" || f.rule_code === PTTT_REPORT_CODE || f.rule_code === "DVKT_CESAREAN_DRESSING_OVER_3" || CASE_CAP_RULES.some((r) => r.code === f.rule_code); const k = JSON.stringify([f.case_ref.toLowerCase(), f.rule_code, f.item_code.toLowerCase(), f.order_date ?? "", perLine ? f.line_id ?? null : null]); if (!uniq.has(k)) uniq.set(k, f); }
  const base = [...uniq.values()];
  // Nội soi chẩn đoán đã bị bắt trong cặp "nội soi can thiệp cùng cơ quan" thì không báo thêm lần nữa ở quy tắc tỷ lệ nhiều phẫu thuật/thủ thuật cùng ngày.
  const endoPair = new Set(base.filter((f) => f.rule_code === "DVKT_PAIR_UPPER_ENDOSCOPY_WITH_INTERVENTION").map((f) => JSON.stringify([f.case_ref.toLowerCase(), f.line_id ?? f.item_code.toLowerCase()])));
  const pttt = runPtttCdhaChecks(lines, R).filter((f) => !(f.rule_code === "PTTT_MULTI_PROCEDURE_RATIO" && endoPair.has(JSON.stringify([f.case_ref.toLowerCase(), f.line_id ?? f.item_code.toLowerCase()]))));
  return [...base, ...rehab, ...pttt, ...runLabDrugChecks(lines, R, interactionItems), ...runAdminChecks(lines, R)];
}
