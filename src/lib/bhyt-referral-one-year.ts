// Danh mục bệnh được dùng phiếu chuyển cơ sở KBCB có giá trị sử dụng MỘT NĂM — Phụ lục III Thông tư 01/2025/TT-BYT.
// Nguồn bảng: do người dùng cung cấp (trích từ Sổ tay BHYT); chưa đối chiếu với bản gốc của thông tư.
// Mục 37 của Phụ lục III dẫn chiếu Phụ lục II STT 01–105 (REFERRAL_ONE_YEAR_APPENDIX_II, cùng cấu trúc). Dữ liệu dùng chung mọi tổ chức.
export type ReferralOneYearEntry = {
  stt: number;
  name: string;
  /** Mã ICD-10 (bỏ dấu chấm/ký hiệu † *): mã ngắn bao trùm mọi mã chi tiết bắt đầu bằng nó. */
  codes: string[];
  /** Khoảng mã liên tục (từ–đến, 3 ký tự), ví dụ D62–D64. */
  ranges?: [string, string][];
  /** Mã (tiền tố) bị loại khỏi khoảng mã ở trên, ví dụ F07.2 trong F00–F99. Mã liệt kê rõ trong `codes` luôn được tính. */
  excludes?: string[];
  /** Điều kiện giai đoạn/biến chứng/tình trạng đi kèm (nếu có): phát hiện chỉ là cảnh báo rà soát hồ sơ. */
  condition?: string;
};

export const REFERRAL_ONE_YEAR_SOURCE = {
  legal: "Thông tư 01/2025/TT-BYT, Phụ lục III (danh mục một số bệnh được sử dụng phiếu chuyển có giá trị một năm)",
  note: "Phụ lục III (36 mục) và Phụ lục II STT 01–105 (mục 37) do người dùng cung cấp từ Sổ tay BHYT; chưa đối chiếu bản gốc thông tư.",
  valid_months: 12,
} as const;

export const REFERRAL_ONE_YEAR_ICD: ReferralOneYearEntry[] = [
  { stt: 1, name: "Nhiễm nấm chromoblastomycosa và áp xe do phaeomyces", codes: ["B43"] },
  { stt: 2, name: "Các thiếu máu tan máu di truyền khác", codes: ["D58"] },
  { stt: 3, name: "Suy tủy xương và các bệnh thiếu máu khác", codes: [], ranges: [["D62", "D64"]] },
  { stt: 4, name: "Đông máu nội mạch rải rác (hội chứng tiêu fibrin)", codes: ["D65"] },
  { stt: 5, name: "Ban xuất huyết và các tình trạng xuất huyết khác", codes: ["D69"], condition: "Mạn tính, kéo dài" },
  { stt: 6, name: "Hội chứng thực bào tế bào máu liên quan đến nhiễm trùng", codes: ["D762"] },
  { stt: 7, name: "Rối loạn thượng thận sinh dục", codes: ["E25"] },
  { stt: 8, name: "Các rối loạn khác của tuyến thượng thận", codes: ["E27"] },
  { stt: 9, name: "Rối loạn chuyển hóa sắt", codes: ["E831"] },
  { stt: 10, name: "Bệnh lý võng mạc tăng sinh khác", codes: ["H352"] },
  { stt: 11, name: "Thoái hóa hoàng điểm và cực sau", codes: ["H353"] },
  { stt: 12, name: "Bệnh lý võng mạc do đái tháo đường", codes: ["H360"], condition: "Đái tháo đường tăng sinh" },
  { stt: 13, name: "Bệnh lý tăng huyết áp", codes: ["I10"], condition: "Có chỉ định phẫu thuật hoặc can thiệp, hoặc giai đoạn nặng, hoặc có từ 02 biến chứng" },
  { stt: 14, name: "Hen [suyễn]", codes: ["J45"] },
  { stt: 15, name: "Cơn hen ác tính", codes: ["J46"] },
  { stt: 16, name: "Viêm loét đại tràng chảy máu", codes: ["K51"], condition: "Bệnh lý tự miễn" },
  { stt: 17, name: "Viêm da dạng herpes", codes: ["L130"] },
  { stt: 18, name: "Vảy nến", codes: ["L40"] },
  { stt: 19, name: "Á vảy nến", codes: ["L41"] },
  { stt: 20, name: "Lupus ban đỏ", codes: ["L93"] },
  { stt: 21, name: "Viêm mao mạch ở da, chưa phân loại ở phần khác", codes: ["L95"] },
  { stt: 22, name: "Viêm khớp dạng thấp có tổn thương các tạng liên quan", codes: ["M053"] },
  { stt: 23, name: "Thoái hóa khớp háng", codes: ["M16"], condition: "Giai đoạn 3, giai đoạn 4" },
  { stt: 24, name: "Thoái hóa khớp gối", codes: ["M17"], condition: "Giai đoạn 3, giai đoạn 4" },
  { stt: 25, name: "Thoái hóa khớp cổ - bàn ngón tay cái", codes: ["M18"], condition: "Giai đoạn 3, giai đoạn 4" },
  { stt: 26, name: "Viêm da cơ", codes: ["M33"] },
  { stt: 27, name: "Xơ cứng toàn thể", codes: ["M34"] },
  { stt: 28, name: "Bệnh trượt đốt sống", codes: ["M431"] },
  { stt: 29, name: "Thoái hóa cột sống", codes: ["M47"], condition: "Giai đoạn 3, giai đoạn 4" },
  { stt: 30, name: "Loãng xương do kém hấp thu sau phẫu thuật có kèm gãy xương bệnh lý", codes: ["M803"] },
  { stt: 31, name: "Loãng xương do dùng thuốc có kèm gãy xương bệnh lý", codes: ["M804"] },
  { stt: 32, name: "Loãng xương tự phát có kèm gãy xương bệnh lý", codes: ["M805"] },
  { stt: 33, name: "Hội chứng viêm cầu thận mạn", codes: ["N03"] },
  { stt: 34, name: "Suy thận mãn tính", codes: ["N18"] },
  { stt: 35, name: "Dị tật bẩm sinh khác về da", codes: ["Q82"] },
  { stt: 36, name: "Hội chứng Prader Willi", codes: ["Q8711"] },
];

/** Phụ lục II TT 01/2025/TT-BYT STT 01–105 (mục 37 của Phụ lục III), do người dùng cung cấp; chưa đối chiếu bản gốc. Mục 37 không áp dụng cho người bệnh đã điều trị ổn định / không có chỉ định điều trị đặc hiệu, hoặc bệnh thuộc tình trạng cấp cứu, cấp tính — phần này cần đối chiếu hồ sơ, hệ thống không tự kết luận được. */
export const REFERRAL_ONE_YEAR_APPENDIX_II: ReferralOneYearEntry[] = [
  { stt: 1, name: "Bệnh lao", codes: [], ranges: [["A16", "A19"]] },
  { stt: 2, name: "Bệnh phong (bệnh Hansen)", codes: ["A30"] },
  { stt: 3, name: "Nhiễm mycobacteria ở da", codes: ["A311"] },
  { stt: 4, name: "Nhiễm khuẩn mycobacteria khác", codes: ["A318"] },
  { stt: 5, name: "Nhiễm khuẩn mycobacteria không xác định", codes: ["A319"] },
  { stt: 6, name: "Viêm gan virus B mạn, có đồng nhiễm viêm gan virus D", codes: ["B180"] },
  { stt: 7, name: "Viêm gan virus B mạn, không có đồng nhiễm viêm gan virus D", codes: ["B181"] },
  { stt: 8, name: "Viêm gan virus C mạn tính", codes: ["B182"] },
  { stt: 9, name: "HIV/AIDS", codes: [], ranges: [["B20", "B24"]] },
  { stt: 10, name: "Nhiễm zygomycota", codes: ["B46"] },
  { stt: 11, name: "Nhóm u ác tính", codes: [], ranges: [["C00", "C97"]] },
  { stt: 12, name: "Nhóm u tân sinh tại chỗ", codes: [], ranges: [["D00", "D09"]] },
  { stt: 13, name: "Bệnh tăng hồng cầu mạn (đa hồng cầu vô căn)", codes: ["C941", "D45"] },
  { stt: 14, name: "U tân sinh khác không chắc chắn hoặc không biết sinh chất của mô u lympho, mô tạo huyết và mô liên quan", codes: ["D47"] },
  { stt: 15, name: "Nhóm bệnh tan máu bẩm sinh (Thalassemia)", codes: ["D56"] },
  { stt: 16, name: "Bệnh hồng cầu liềm", codes: ["D57"] },
  { stt: 17, name: "Thiếu máu tan máu mắc phải", codes: ["D59"] },
  { stt: 18, name: "Suy tủy xương một dòng hồng cầu mắc phải (giảm nguyên hồng cầu)", codes: ["D60"] },
  { stt: 19, name: "Các thể suy tủy xương khác", codes: ["D61"] },
  { stt: 20, name: "Thiếu yếu tố VIII di truyền (Hemophilia A)", codes: ["D66"] },
  { stt: 21, name: "Thiếu yếu tố IX di truyền (Hemophilia B)", codes: ["D67"] },
  { stt: 22, name: "Các bất thường đông máu khác", codes: ["D68"] },
  { stt: 23, name: "Tăng tiểu cầu tiền phát", codes: ["D752"] },
  { stt: 24, name: "Các bệnh của tổ chức lympho - liên võng và mô bào - liên võng xác định khác", codes: ["D76"] },
  { stt: 25, name: "Bệnh sarcoid", codes: ["D86"] },
  { stt: 26, name: "Suy giáp khác", codes: ["E03"], excludes: ["E035"] },
  { stt: 27, name: "Bướu không độc khác", codes: ["E04"], condition: "Trường hợp có chèn khí quản" },
  { stt: 28, name: "Nhiễm độc giáp (cường giáp)", codes: ["E05"] },
  { stt: 29, name: "Nhóm bệnh đái tháo đường", codes: ["E102", "E103", "E104", "E105", "E106", "E107", "E108", "E112", "E113", "E114", "E115", "E116", "E117", "E118", "E12", "E13", "E14"], excludes: ["E120", "E121", "E130", "E131", "E140", "E141"], condition: "Tổn thương đa cơ quan, hoặc biến chứng loét bàn chân, hoặc bệnh thận mạn, hoặc một trong các biến chứng: tim mạch, mắt, thần kinh, mạch máu hoặc biến chứng khác" },
  { stt: 30, name: "Cường cận giáp và các rối loạn khác của tuyến cận giáp", codes: ["E21"] },
  { stt: 31, name: "Cường tuyến yên", codes: ["E22"] },
  { stt: 32, name: "Suy tuyến yên", codes: ["E23"] },
  { stt: 33, name: "Thiểu năng vỏ thượng thận nguyên phát", codes: ["E271"] },
  { stt: 34, name: "Tăng năng tủy thượng thận", codes: ["E275"] },
  { stt: 35, name: "Rối loạn chuyển hóa acid amin thơm", codes: ["E70"] },
  { stt: 36, name: "Rối loạn chuyển hóa acid amin chuỗi nhánh và rối loạn chuyển hóa acid béo", codes: ["E71"] },
  { stt: 37, name: "Các rối loạn khác của chuyển hóa acid amin", codes: ["E72"] },
  { stt: 38, name: "Rối loạn chuyển hóa đồng (bao gồm bệnh Wilson)", codes: ["E830"] },
  { stt: 39, name: "Nhóm bệnh tâm thần", codes: [], ranges: [["F00", "F99"]], excludes: ["F072", "F510"], condition: "Mã F20, F31, F32: tình trạng kháng thuốc" },
  { stt: 40, name: "Viêm não - màng não và viêm tủy - màng tủy do vi khuẩn, không phân loại ở mục khác", codes: ["G042"] },
  { stt: 41, name: "Bệnh Parkinson", codes: ["G20"] },
  { stt: 42, name: "Hội chứng Parkinson thứ phát", codes: ["G21"] },
  { stt: 43, name: "Động kinh", codes: ["G40"] },
  { stt: 44, name: "Nhược cơ", codes: ["G700"] },
  { stt: 45, name: "Bại não liệt tứ chi co cứng", codes: ["G800"] },
  { stt: 46, name: "Liệt hai chân và liệt tứ chi", codes: ["G82"] },
  { stt: 47, name: "Tắc mạch võng mạc", codes: ["H34"] },
  { stt: 48, name: "Điếc thần kinh không đặc hiệu, điếc tiếp nhận không đặc hiệu", codes: ["H905"] },
  { stt: 49, name: "Nghe kém (do nguyên nhân) đặc hiệu khác", codes: ["H918"] },
  { stt: 50, name: "Nhóm bệnh hệ tuần hoàn", codes: ["I200", "I201", "I208", "I209", "I340", "I341", "I342", "I348", "I349", "I830", "I831", "I832", "I839"], ranges: [["I00", "I99"]], excludes: ["I10", "I20", "I34", "I499", "I679", "I83", "I95", "I99"], condition: "Có chỉ định phẫu thuật hoặc can thiệp, hoặc giai đoạn nặng, hoặc có từ 02 biến chứng" },
  { stt: 51, name: "Bệnh phổi tắc nghẽn mạn tính khác", codes: ["J44"] },
  { stt: 52, name: "Tăng bạch cầu ái toan ở phổi, chưa được phân loại ở nơi khác", codes: ["J82"] },
  { stt: 53, name: "Áp xe phổi và trung thất", codes: ["J85"] },
  { stt: 54, name: "Mủ lồng ngực (nhiễm trùng nặng ở phổi)", codes: ["J86"] },
  { stt: 55, name: "Tràn dịch dưỡng trấp", codes: ["J940"] },
  { stt: 56, name: "Bệnh của cơ hoành", codes: ["J986"] },
  { stt: 57, name: "Mất khả năng giãn của tâm vị", codes: ["K220"] },
  { stt: 58, name: "Bệnh Crohn (viêm ruột từng vùng)", codes: ["K50"] },
  { stt: 59, name: "Suy gan cấp và bán cấp", codes: ["K720"] },
  { stt: 60, name: "Viêm gan mãn hoạt động, không phân loại nơi khác", codes: ["K732"] },
  { stt: 61, name: "Viêm gan tái hoạt động, không đặc hiệu", codes: ["K752"] },
  { stt: 62, name: "Viêm gan tự miễn", codes: ["K754"] },
  { stt: 63, name: "Viêm mô bào", codes: ["L03"] },
  { stt: 64, name: "Pemphigus", codes: ["L10"] },
  { stt: 65, name: "Pemphigoid", codes: ["L12"] },
  { stt: 66, name: "Vảy nến mủ toàn thân", codes: ["L401"] },
  { stt: 67, name: "Vảy phấn dạng lichen và đậu mùa cấp tính", codes: ["L410"] },
  { stt: 68, name: "Vảy phấn đỏ nang lông", codes: ["L440"] },
  { stt: 69, name: "Tổn thương phổi trong các bệnh lý thấp khớp", codes: ["M051"], condition: "Tổn thương phổi, tiến triển, đe dọa tính mạng người bệnh" },
  { stt: 70, name: "Viêm khớp trẻ em", codes: ["M08"] },
  { stt: 71, name: "Gút (thống phong)", codes: ["M10"] },
  { stt: 72, name: "Bệnh Lupus ban đỏ hệ thống có tổn thương phủ tạng", codes: ["M321"] },
  { stt: 73, name: "Các dạng khác của Lupus ban đỏ hệ thống", codes: ["M328"] },
  { stt: 74, name: "Xơ cứng toàn thể", codes: ["M34"] },
  { stt: 75, name: "Các tổn thương hệ thống khác của mô liên kết", codes: ["M35"] },
  { stt: 76, name: "Gù và ưỡn cột sống", codes: ["M40"] },
  { stt: 77, name: "Vẹo cột sống", codes: ["M41"] },
  { stt: 78, name: "Bệnh viêm cột sống dính khớp", codes: ["M45"] },
  { stt: 79, name: "Viêm xương tủy", codes: ["M86"] },
  { stt: 80, name: "Suy thận mạn, giai đoạn 3", codes: ["N183"] },
  { stt: 81, name: "Suy thận mạn, giai đoạn 4", codes: ["N184"] },
  { stt: 82, name: "Suy thận mạn, giai đoạn 5", codes: ["N185"] },
  { stt: 83, name: "Chửa trứng", codes: ["O01"] },
  { stt: 84, name: "Biến chứng sau sẩy thai, chửa ngoài tử cung và chửa trứng", codes: ["O08"] },
  { stt: 85, name: "Tiền sản giật", codes: ["O14"] },
  { stt: 86, name: "Đái tháo đường trong khi có thai", codes: ["O24"], condition: "Người bệnh đái tháo đường có thai" },
  { stt: 87, name: "Rau cài răng lược", codes: ["O432"] },
  { stt: 88, name: "Rau tiền đạo", codes: ["O44"] },
  { stt: 89, name: "Đa hồng cầu sơ sinh", codes: ["P611"] },
  { stt: 90, name: "Não úng thủy bẩm sinh", codes: ["Q03"] },
  { stt: 91, name: "Các dị tật bẩm sinh của hệ thống tuần hoàn", codes: [], ranges: [["Q20", "Q28"]] },
  { stt: 92, name: "Không có thận và các khuyết tật khác của thận", codes: ["Q60"] },
  { stt: 93, name: "Biến dạng bẩm sinh của khớp háng", codes: ["Q65"] },
  { stt: 94, name: "Các biến dạng bẩm sinh của bàn chân", codes: ["Q66"] },
  { stt: 95, name: "Các biến dạng cơ xương bẩm sinh khác", codes: ["Q68"] },
  { stt: 96, name: "Tật đa ngón", codes: ["Q69"], condition: "Có chỉ định phẫu thuật loại I, loại đặc biệt" },
  { stt: 97, name: "Tật dính ngón", codes: ["Q70"], condition: "Có chỉ định phẫu thuật loại I, loại đặc biệt" },
  { stt: 98, name: "Các khuyết tật thiếu hụt của chi trên", codes: ["Q71"] },
  { stt: 99, name: "Các khuyết tật thiếu hụt của chi dưới", codes: ["Q72"] },
  { stt: 100, name: "Bệnh vảy cá bẩm sinh", codes: ["Q80"] },
  { stt: 101, name: "Bong biểu bì bọng nước", codes: ["Q81"] },
  { stt: 102, name: "Hội chứng Turner", codes: ["Q96"] },
  { stt: 103, name: "Các phát hiện bất thường khác về nước tiểu", codes: ["R82"] },
  { stt: 104, name: "Lọc máu ngoài cơ thể (thận nhân tạo)", codes: ["Z491"] },
  { stt: 105, name: "Sự có mặt của các thiết bị cấy ghép tim và mạch máu", codes: ["Z95"] },
];

export const REFERRAL_RULE_CODES: Record<string, string> = {
  REFERRAL_ONE_YEAR_CONDITION_CHECK: "Phiếu chuyển cơ sở KCB giá trị 1 năm không đúng bệnh/điều kiện",
};
export const REFERRAL_RULE_GROUP: Record<string, string> = { REFERRAL_ONE_YEAR_CONDITION_CHECK: "dq" };
export const REFERRAL_RULE_GUIDE: Record<string, { title: string; todo: string }> = {
  REFERRAL_ONE_YEAR_CONDITION_CHECK: {
    title: REFERRAL_RULE_CODES.REFERRAL_ONE_YEAR_CONDITION_CHECK,
    todo: "Đối chiếu mã bệnh chính với danh mục bệnh được dùng phiếu chuyển có giá trị 1 năm (Phụ lục III TT 01/2025/TT-BYT), ngày vào so với ngày cấp phiếu (hiệu lực 12 tháng) và điều kiện giai đoạn/biến chứng ghi kèm từng bệnh; thiếu ngày cấp phiếu thì chỉ ghi nhận thiếu dữ liệu để rà soát, không kết luận.",
  },
};

const clean = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, "");
const splitCodes = (v: string | null | undefined) => (v ?? "").split(/[;,|\s]+/).map(clean).filter(Boolean);

/** Mục danh mục khớp mã bệnh đã cho (mã ngắn bao trùm mã chi tiết; khoảng mã theo 3 ký tự đầu); null nếu không khớp. */
export function matchReferralOneYear(icd: string | null | undefined, table: ReferralOneYearEntry[] = [...REFERRAL_ONE_YEAR_ICD, ...REFERRAL_ONE_YEAR_APPENDIX_II]): ReferralOneYearEntry | null {
  const longest = (c: string, list: string[] | undefined) => Math.max(0, ...(list ?? []).filter((p) => c.startsWith(p)).map((p) => p.length));
  for (const c of splitCodes(icd)) {
    for (const e of table) {
      const byCode = longest(c, e.codes), byExclude = longest(c, e.excludes);
      // Mã liệt kê rõ (dài hơn mã loại trừ) luôn được tính, ví dụ I20.0 dù I20 bị loại khỏi khoảng I00–I99.
      if (byCode > 0 && byCode > byExclude) return e;
      if (e.ranges?.some(([a, b]) => c.slice(0, 3) >= a && c.slice(0, 3) <= b) && byExclude === 0) return e;
    }
  }
  return null;
}

/** Phiếu ghi loại/hiệu lực 1 năm? (đọc từ cột "loại phiếu chuyển": 1 năm / một năm / 12 tháng / 365 ngày). */
export function isOneYearPaper(kind: string | null | undefined): boolean | null {
  const k = (kind ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().trim();
  if (!k) return null;
  return /(\b1 nam\b|\bmot nam\b|12 thang|365 ngay|01 nam)/.test(k);
}

const dayMs = (d: string) => Date.parse(`${d.slice(0, 10)}T00:00:00Z`);
/** Ngày hết hiệu lực phiếu 1 năm = cùng ngày–tháng của năm sau (YYYY-MM-DD), null nếu ngày cấp không hợp lệ. */
export function oneYearExpiry(issued: string | null | undefined): string | null {
  if (!issued || !Number.isFinite(dayMs(issued))) return null;
  const d = new Date(dayMs(issued)); d.setUTCFullYear(d.getUTCFullYear() + 1);
  return d.toISOString().slice(0, 10);
}
export const referralDayMs = dayMs;
