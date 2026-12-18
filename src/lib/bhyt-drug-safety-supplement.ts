// BỔ SUNG chống chỉ định thuốc–ICD từ "DANH MỤC THUỐC GIÁM ĐỊNH 2024" (sheet TÂN DƯỢC, cột "Mã ICD chống chỉ định") của khoa Dược.
// Mã "B14" của atorvastatin trong nguồn không phải nhóm ICD-10 có thật → loại, chờ khoa Dược xác nhận (không tự đoán mã thay thế).
// Rà soát lại: "I78.3" (captopril) không phải mã ICD-10 có thật (I78 chỉ có I78.0/.1/.8/.9) → bỏ; chống chỉ định đã có I70.1 ở dữ liệu nền.
// Đây là chống chỉ định CHUYÊN MÔN theo khoa Dược; không đồng nghĩa điều kiện từ chối thanh toán BHYT (xem thông điệp của DRUG_SAFETY_ICD).
// Chỉ các dòng mà dữ liệu nền (bhyt-drug-safety-data.ts) CHƯA có. Mã ICD chép đúng theo nguồn, không suy diễn thêm; điều kiện tuổi/ngưỡng chỉ số
// (TE<..t, ClCr, FEV1, K+) KHÔNG đưa vào vì không kiểm được bằng ICD đơn thuần. Nguồn nội bộ chưa đối chiếu bản ký gốc → mức rủi ro vẫn do DRUG_SAFETY_ICD quyết định (đối chiếu hồ sơ).
import type { DrugContra } from "./bhyt-drug-safety-data";

const KD = "KD" as const;
const NSAID_GI = ["K25", "K27", "K28", "J45"];
export const DRUG_CONTRA_ICD_SUPPLEMENT: DrugContra[] = [
  { drugs: [["aceclofenac"]], icd: [...NSAID_GI, "N18.4"], src: KD },
  { drugs: [["ketorolac"]], icd: [...NSAID_GI, "K74", "N18.4"], src: KD },
  { drugs: [["celecoxib"], ["etoricoxib"]], icd: ["N18.4", "I50.0"], src: KD },
  { drugs: [["diclofenac"]], icd: ["N18.4"], src: KD },
  { drugs: [["ketoprofen"], ["tenoxicam"]], icd: ["K74", "N18.4"], src: KD },
  { drugs: [["meloxicam"]], icd: ["K74", "I50"], src: KD },
  { drugs: [["morphin"]], icd: ["J44"], src: KD },
  { drugs: [["neostigmin"], ["neostigmine"]], icd: ["J45"], src: KD },
  { drugs: [["atropin"]], icd: ["R00.0", "G70.0"], src: KD },
  { drugs: [["methocarbamol"]], icd: ["G40", "G70.0"], src: KD },
  { drugs: [["amikacin"], ["gentamicin"]], icd: ["G70.0"], src: KD },
  { drugs: [["nefopam"]], icd: ["I21", "I22", "R33", "R56"], src: KD },
  { drugs: [["colchicin"]], icd: ["N18.4"], src: KD },
  { drugs: [["diphenhydramin"]], icd: ["J45"], src: KD },
  { drugs: [["erythromycin"]], icd: ["E87"], src: KD },
  { drugs: [["tranexamic"]], icd: ["N18.4", "I21", "I22"], src: KD },
  { drugs: [["isosorbid"], ["isosorbid-5-mononitrat"]], icd: ["R57"], src: KD },
  { drugs: [["atenolol"]], icd: ["R57.0", "I44.1", "I44.2", "I49.5", "J45"], src: KD },
  { drugs: [["acetylsalicylic"]], icd: ["K25", "K27", "K28", "J30"], src: KD },
  { drugs: [["hyoscin"]], icd: ["R00.0", "I21", "I22"], src: KD },
  { drugs: [["loperamid"]], icd: ["K52.3"], src: KD },
  { drugs: [["drotaverin"], ["drotaverine"]], icd: ["N18.4"], src: KD },
  { drugs: [["ornithin", "aspartat"]], icd: ["N18.4"], src: KD },
  { drugs: [["silymarin"]], icd: ["B15", "B16", "B18", "B19", "K74"], src: KD },
  { drugs: [["propylthiouracil"]], icd: ["B16", "B17", "B18"], src: KD },
  { drugs: [["bezafibrat"]], icd: ["K74.3", "K74.0", "K82", "K85", "K86.1"], src: KD },
  { drugs: [["kali clorid"]], icd: ["N18.4"], src: KD },
  { drugs: [["calci lactat"]], icd: ["N20", "N18.4"], src: KD },
  { drugs: [["calci carbonat", "vitamin d3"]], icd: ["N18.4"], src: KD },
  { drugs: [["methyldopa"]], icd: ["K72", "K74", "K75"], src: KD },
  { drugs: [["alimemazin"]], icd: ["G70.0"], src: KD },
];

/**
 * Chống chỉ định thuốc–ICD lấy từ 27 chuyên đề BHXH đã xuất toán tại bệnh viện (bộ chuyên đề v4, 18/12/2026), chỉ các dòng dữ liệu nền chưa có.
 * Levofloxacin (Ozanier, TH42) đã có trong Phụ lục 2 (G40/G41, dưới 18 tuổi): biệt dược được nối hoạt chất ở quy tắc thuốc, không lặp ở đây.
 */
export const DRUG_CONTRA_ICD_TOPIC: DrugContra[] = [
  { drugs: [["hoastex"]], icd: ["E10", "E11", "E12", "E13", "E14"], src: "CD", why: "Thuốc ho có đường, chống chỉ định ở người bệnh đái tháo đường (chuyên đề TH_TP22)" },
];
