import type { Grade } from "./bhyt-reference-data";

// Thuốc có điều kiện thanh toán theo hạng bệnh viện (Phụ lục I TT 20/2022/TT-BYT — mục "Ghi chú" của danh mục thuốc có điều kiện thanh toán, file "Thuốc có ĐK thanh toán").
// Chỉ gồm các thuốc quy định "tại bệnh viện hạng …" không kèm điều kiện về đường dùng/chỉ định khác. `except` ghi ngoại lệ theo loại hình cơ sở (chuyên khoa) —
// hệ thống không biết loại hình nên chỉ đưa vào lời nhắc, người rà soát đối chiếu.
export type DrugGradeRule = { key: string; label: string; grades: Grade[]; except: string };
const DB_I_II: Grade[] = ["DB", "I", "II"];
const NHIEM = "bệnh viện chuyên khoa lao và bệnh phổi";
const TAM_THAN = "bệnh viện chuyên khoa tâm thần";
const MAT = "bệnh viện chuyên khoa mắt hạng III";
export const DRUG_GRADE_RULES: DrugGradeRule[] = [
  ...["cefepim", "cefpirom", "imipenem", "meropenem", "piperacilin", "ticarcillin", "vancomycin"].map((key) => ({ key, label: key, grades: DB_I_II, except: NHIEM })),
  ...["clozapin", "clonazepam", "flupentixol", "fluphenazin", "levosulpirid", "quetiapin", "zuclopenthixol", "citalopram", "paroxetin"].map((key) => ({ key, label: key, grades: DB_I_II, except: TAM_THAN })),
  { key: "methylphenidate", label: "methylphenidate", grades: DB_I_II, except: `${TAM_THAN}; chỉ thanh toán cho trẻ em dưới 16 tuổi (TT 20/2022 Phụ lục I)` },
  ...["bimatoprost", "tafluprost", "travoprost", "bromfenac", "nepafenac", "diquafosol"].map((key) => ({ key, label: key, grades: DB_I_II, except: MAT })),
  ...["bevacizumab", "cetuximab", "trastuzumab"].map((key) => ({ key, label: key, grades: ["DB", "I"] as Grade[], except: "bệnh viện chuyên khoa ung bướu hạng II" })),
  { key: "besifloxacin", label: "besifloxacin", grades: ["DB", "I"], except: "bệnh viện chuyên khoa mắt hạng II" },
  { key: "dinoproston", label: "dinoproston", grades: ["DB", "I"], except: "bệnh viện chuyên khoa sản hạng II" },
  // VBHN 15/VBHN-BYT STT 82, 83 (đọc trực tiếp 17/12/2026): loãng xương, chỉ tại Bệnh viện Lão khoa Trung ương và khoa cơ xương khớp của bệnh viện hạng đặc biệt, hạng I. Khoa cơ xương khớp chưa kiểm (không có trường khoa chuẩn).
  { key: "alendronat", label: "alendronat", grades: ["DB", "I"], except: "Bệnh viện Lão khoa Trung ương; ở hạng đặc biệt/I chỉ khi dùng tại khoa cơ xương khớp — khoa chưa được kiểm" },
  { key: "tocilizumab", label: "tocilizumab", grades: ["DB", "I"], except: "khoa cơ xương khớp của bệnh viện hạng II" },
];
