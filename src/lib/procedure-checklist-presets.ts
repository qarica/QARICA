// Danh mục bảng kiểm "quy trình kỹ thuật" dựng sẵn. Cơ chế dùng chung (không gắn một bệnh viện/năm):
// thêm biểu mẫu mới = thêm một phần tử vào PROCEDURE_CHECKLIST_PRESETS. Nội dung các mẫu dưới đây số hóa
// nguyên văn từ biểu mẫu nguồn BM.20.QLCL.06–10 (Khoa Lọc thận, áp dụng 28/03/2020). API chỉ tạo phiên bản
// DRAFT: khoa chuyên môn rà lại rồi mới phát hành.

export type ProcedureChecklistSection = { code: string; title: string; items: string[] };
export type ProcedureChecklistPreset = {
  key: string;
  sourceCode: string;
  name: string;
  summary: string;
  description: string;
  sections: ProcedureChecklistSection[];
};

// Thang đánh giá của biểu mẫu nguồn: Có / Không / Sai. Bảng kiểm nằm trong Quản lý HSBA (audit QTKT nội trú) nên
// kết quả từng tiêu chí dùng engine chung Đạt / Không đạt / Một phần: Có = Đạt; Không = Không đạt (không thực hiện);
// Sai = Một phần (thực hiện nhưng sai quy trình). QTKT chỉ ghi nhận vào báo cáo, không tạo lỗi gửi khoa.
export const PROCEDURE_RESULT_MAPPING = [
  { source: "Có", result: "PASS" },
  { source: "Không", result: "FAIL" },
  { source: "Sai", result: "PARTIAL" },
] as const;

const SCALE_NOTE = "Quy ước chấm trên QARICA: Có = Đạt (thực hiện đúng quy trình kỹ thuật); Không = Không đạt (không thực hiện); Sai = Một phần (thực hiện nhưng sai quy trình kỹ thuật). Kết quả chỉ ghi nhận vào báo cáo.";
const SOURCE_NOTE = "Biểu mẫu nguồn Khoa Lọc thận, ngày áp dụng 28/03/2020.";

const IDENTIFY_BASIC = ["Nhận diện người bệnh", "Kiểm tra chỉ định (HSBA)"];
const CONTRAINDICATIONS = ["Tụt huyết áp", "Suy hô hấp", "Động kinh", "Rối loạn huyết động nặng"];
const STAFF = ["Bác sĩ: 01", "Điều dưỡng: 01"];
const CATHETER_CARE_EQUIPMENT = ["Giường thực hiện thủ thuật", "Găng tay vô trùng", "Khẩu trang", "Dung dịch Povidine", "Bộ thay băng"];
const CATHETER_CARE_STEPS = [
  "Kiểm tra hồ sơ",
  "Kiểm tra người bệnh",
  "Đo huyết áp, mạch",
  "Cho người bệnh nằm nghiêng",
  "Bác sĩ rửa tay, mang găng",
  "Tháo băng catheter",
  "Sát trùng sạch vùng chân catheter",
  "Kiểm tra chỉ cố định chân catheter có bị đứt hay không",
  "Băng vùng chân catheter",
  "Cho người bệnh về giường bệnh",
];
const ESRD_INDICATION = ["Bệnh suy thận mạn giai đoạn cuối phụ thuộc chạy thận nhân tạo"];
const FEMORAL_INDICATION = ["Bệnh nhân có chỉ định chạy thận nhân tạo nhưng chưa mổ FAV"];
const FEMORAL_IDENTIFY = ["Nhận diện người bệnh", "Kiểm tra chỉ định (HSBA)", "Người bệnh / thân nhân ký cam kết đồng ý thực hiện thủ thuật"];
const FEMORAL_DRUGS = ["Kháng đông", "Gây tê"];
const FEMORAL_STEPS_HEAD = [
  "Kiểm tra hồ sơ",
  "Kiểm tra người bệnh",
  "Người bệnh được thử phản ứng với thuốc gây tê lidocain.",
  "Người bệnh được theo dõi mạch, huyết áp trước khi tiến hành thủ thuật.",
  "Người bệnh được nằm ngửa, thoải mái",
  "Bác sĩ rửa tay, đi găng vô trùng, mặc áo thủ thuật.",
  "Sát trùng da vùng định đặt catheter. Trải săng vô trùng loại có lỗ.",
  "Bọc vô trùng đầu dò máy siêu âm - Xác định vị trí động mạch đùi, tĩnh mạch đùi trên siêu âm.",
  "Gây tê da và tổ chức dưới da vùng đặt catheter.",
];
const FEMORAL_STEPS_TAIL = [
  "Đưa kim dẫn đường chính xác theo đường đi của kim thăm dò, dưới hướng dẫn siêu âm, khi có máu tĩnh mạch ra tiến hành đặt catheter luôn theo guidewire",
  "Khâu cố định chân catheter.",
  "Băng vùng chân catheter.",
  "Cho người bệnh về giường bệnh.",
];
const FEMORAL_EQUIP_COMMON = ["Dung dịch Betadin sát trùng", "Nước muối sinh lý 0,9%", "Heparin 3-5 ml", "Bông băng, gạc vô trùng", "Bơm tiêm", "Găng tay vô trùng", "Bộ dụng cụ và thuốc chống choáng, chống sốc phản vệ"];

export const PROCEDURE_CHECKLIST_PRESETS: ProcedureChecklistPreset[] = [
  {
    key: "HD_PREP_PATIENT",
    sourceCode: "BM.20.QLCL.08",
    name: "Bảng kiểm quy trình chuẩn bị người bệnh vào lọc máu chu kỳ",
    summary: "BM.20.QLCL.08 · Khoa Lọc thận · tiếp nhận, kiểm tra chỉ định/chống chỉ định, xếp lịch lọc máu.",
    description: `Số hóa từ BM.20.QLCL.08 – Bảng kiểm quy trình chuẩn bị người bệnh vào lọc máu chu kỳ. ${SOURCE_NOTE} ${SCALE_NOTE}`,
    sections: [
      { code: "A", title: "A. Nhận diện đúng người bệnh", items: ["Nhận diện người bệnh", "Kiểm tra chỉ định ( HSBA)", "Người bệnh / thân nhân ký cam kết đồng ý thực hiện thủ thuật"] },
      { code: "B", title: "B. Chỉ định phù hợp", items: ESRD_INDICATION },
      { code: "C", title: "C. Đã loại trừ các chống chỉ định", items: CONTRAINDICATIONS },
      { code: "D", title: "D. Nhân sự tham gia", items: STAFF },
      { code: "E", title: "E. Phương tiện và trang thiết bị", items: ["Giấy tờ, sổ sách", "Máy tính", "Lịch chạy thận"] },
      {
        code: "G",
        title: "G. Trình tự quy trình",
        items: [
          "Điều dưỡng hành chính kiểm tra hồ sơ, giấy tờ, hướng dẫn người bệnh chuẩn bị các giấy tờ cần thiết như: BHYT, CMND, giấy chuyển tuyến…",
          "Điều dưỡng mời bác sĩ thăm khám , đồng ý tiếp nhận bệnh nhân",
          "Điều dưỡng hành chính tư vấn cho bệnh nhân: (1) Quy chế bệnh viện; (2) Chi phí dự kiến cho quá trình lọc máu",
          "Điều dưỡng hành chính hướng dẫn bệnh nhân: (1) Ký giấy cam kết; (2) Xếp lịch chạy thận tạm thời",
          "Người bệnh được vào phòng lọc máu theo lịch, bác sĩ cho chỉ định, thăm khám",
          "Điều dưỡng bàn giao HSBA, giấy tờ cho điều dưỡng phòng",
          "Điều dưỡng hành chính xếp lịch lọc máu định kỳ cho người bệnh",
        ],
      },
    ],
  },
  {
    key: "HD_CVC_CARE",
    sourceCode: "BM.20.QLCL.09",
    name: "Bảng kiểm quy trình chăm sóc catheter tĩnh mạch trung tâm cho lọc máu",
    summary: "BM.20.QLCL.09 · Khoa Lọc thận · thay băng, sát trùng chân catheter tĩnh mạch trung tâm.",
    description: `Số hóa từ BM.20.QLCL.09 – Bảng kiểm quy trình chăm sóc catheter tĩnh mạch trung tâm cho lọc máu. ${SOURCE_NOTE} ${SCALE_NOTE}`,
    sections: [
      { code: "A", title: "A. Nhận diện đúng người bệnh", items: IDENTIFY_BASIC },
      { code: "B", title: "B. Chỉ định phù hợp", items: ESRD_INDICATION },
      { code: "C", title: "C. Đã loại trừ các chống chỉ định", items: CONTRAINDICATIONS },
      { code: "D", title: "D. Nhân sự tham gia", items: STAFF },
      { code: "E", title: "E. Phương tiện và trang thiết bị", items: CATHETER_CARE_EQUIPMENT },
      { code: "F", title: "F. Trình tự kỹ thuật", items: CATHETER_CARE_STEPS },
    ],
  },
  {
    key: "HD_TUNNELED_CATHETER_CARE",
    sourceCode: "BM.20.QLCL.10",
    name: "Bảng kiểm quy trình chăm sóc catheter đường hầm có cuff để lọc máu",
    summary: "BM.20.QLCL.10 · Khoa Lọc thận · thay băng, sát trùng chân catheter đường hầm có cuff.",
    description: `Số hóa từ BM.20.QLCL.10 – Bảng kiểm quy trình chăm sóc catheter đường hầm có cuff để lọc máu. ${SOURCE_NOTE} ${SCALE_NOTE}`,
    sections: [
      { code: "A", title: "A. Nhận diện đúng người bệnh", items: IDENTIFY_BASIC },
      { code: "B", title: "B. Chỉ định phù hợp", items: ESRD_INDICATION },
      { code: "C", title: "C. Đã loại trừ các chống chỉ định", items: CONTRAINDICATIONS },
      { code: "D", title: "D. Nhân sự tham gia", items: STAFF },
      { code: "E", title: "E. Phương tiện và trang thiết bị", items: CATHETER_CARE_EQUIPMENT },
      { code: "F", title: "F. Trình tự kỹ thuật", items: CATHETER_CARE_STEPS },
    ],
  },
  {
    key: "HD_FEMORAL_CATHETER_EMERGENCY",
    sourceCode: "BM.20.QLCL.06",
    name: "Bảng kiểm quy trình đặt catheter tĩnh mạch đùi một nòng hoặc hai nòng để lọc máu (thận nhân tạo cấp cứu)",
    summary: "BM.20.QLCL.06 · Khoa Lọc thận · đặt catheter tĩnh mạch đùi để lọc máu cấp cứu.",
    description: `Số hóa từ BM.20.QLCL.06 – Bảng kiểm quy trình đặt catheter tĩnh mạch đùi một nòng hoặc hai nòng để lọc máu (thận nhân tạo cấp cứu). ${SOURCE_NOTE} ${SCALE_NOTE}`,
    sections: [
      { code: "A", title: "A. Nhận diện đúng người bệnh", items: FEMORAL_IDENTIFY },
      { code: "B", title: "B. Chỉ định phù hợp", items: FEMORAL_INDICATION },
      { code: "C", title: "C. Đã loại trừ các chống chỉ định", items: CONTRAINDICATIONS },
      { code: "D", title: "D. Nhân sự tham gia", items: STAFF },
      { code: "E", title: "E. Phương tiện và trang thiết bị", items: ["Giường thực hiện thủ thuật", "Catheter", ...FEMORAL_EQUIP_COMMON] },
      { code: "F", title: "F. Thuốc", items: FEMORAL_DRUGS },
      { code: "G", title: "G. Trình tự kỹ thuật", items: [...FEMORAL_STEPS_HEAD, ...FEMORAL_STEPS_TAIL] },
    ],
  },
  {
    key: "HD_FEMORAL_CATHETER_ULTRASOUND",
    sourceCode: "BM.20.QLCL.07",
    name: "Bảng kiểm quy trình đặt catheter tĩnh mạch đùi để lọc máu cấp cứu dưới hướng dẫn của siêu âm",
    summary: "BM.20.QLCL.07 · Khoa Lọc thận · đặt catheter tĩnh mạch đùi hai nòng dưới hướng dẫn siêu âm.",
    description: `Số hóa từ BM.20.QLCL.07 – Bảng kiểm quy trình đặt catheter tĩnh mạch đùi để lọc máu cấp cứu dưới hướng dẫn của siêu âm. ${SOURCE_NOTE} ${SCALE_NOTE}`,
    sections: [
      { code: "A", title: "A. Nhận diện đúng người bệnh", items: FEMORAL_IDENTIFY },
      { code: "B", title: "B. Chỉ định phù hợp", items: FEMORAL_INDICATION },
      { code: "C", title: "C. Đã loại trừ các chống chỉ định", items: CONTRAINDICATIONS },
      { code: "D", title: "D. Nhân sự tham gia", items: STAFF },
      { code: "E", title: "E. Phương tiện và trang thiết bị", items: ["Giường thực hiện thủ thuật", "Máy siêu âm", "Catheter hai nòng", ...FEMORAL_EQUIP_COMMON] },
      { code: "F", title: "F. Thuốc", items: FEMORAL_DRUGS },
      { code: "G", title: "G. Trình tự kỹ thuật", items: [...FEMORAL_STEPS_HEAD, "Thăm dò tĩnh mạch đùi trên siêu âm", ...FEMORAL_STEPS_TAIL] },
    ],
  },
  {
    key: "WHO_SURGICAL_SAFETY",
    sourceCode: "WHO-SSC",
    name: "Bảng kiểm an toàn phẫu thuật/thủ thuật (theo WHO Surgical Safety Checklist)",
    summary: "WHO-SSC · 3 thời điểm: trước khi gây mê, trước rạch da, trước khi người bệnh rời phòng mổ.",
    description: "Dựng sẵn theo Bảng kiểm an toàn phẫu thuật của WHO (Sign in - Time out - Sign out). Chỉ là bản nháp để Hội đồng chuyên môn/khoa phẫu thuật rà lại và điều chỉnh theo quy trình của bệnh viện trước khi phát hành. Quy ước chấm: Có = Đạt, Không = Không đạt, Sai = Một phần.",
    sections: [
      { code: "A", title: "A. Trước khi gây mê/gây tê (Sign in)", items: [
        "Người bệnh (hoặc người đại diện) xác nhận danh tính, vị trí phẫu thuật, loại phẫu thuật và đã ký cam kết",
        "Vị trí phẫu thuật đã được đánh dấu (nếu áp dụng)",
        "Máy đo SpO2 đã gắn và hoạt động",
        "Đã kiểm tra tiền sử dị ứng của người bệnh",
        "Đã đánh giá nguy cơ đường thở khó/nguy cơ hít sặc và có sẵn thiết bị, người hỗ trợ",
        "Đã đánh giá nguy cơ mất máu trên 500 ml (7 ml/kg ở trẻ em) và chuẩn bị dịch truyền, máu",
      ] },
      { code: "B", title: "B. Trước khi rạch da (Time out)", items: [
        "Cả kíp xác nhận đã tự giới thiệu tên và vai trò",
        "Cả kíp xác nhận lại danh tính người bệnh, vị trí và loại phẫu thuật",
        "Kháng sinh dự phòng đã được dùng trong vòng 60 phút trước rạch da (hoặc ghi rõ không áp dụng)",
        "Phẫu thuật viên nêu các bước quan trọng/không thường quy, thời gian dự kiến, nguy cơ mất máu",
        "Bác sĩ gây mê nêu các lưu ý riêng của người bệnh",
        "Điều dưỡng xác nhận dụng cụ đã tiệt trùng (có chỉ thị) và không có vấn đề về thiết bị",
        "Hình ảnh chẩn đoán cần thiết đã được hiển thị",
      ] },
      { code: "C", title: "C. Trước khi người bệnh rời phòng mổ (Sign out)", items: [
        "Điều dưỡng xác nhận với kíp tên thủ thuật đã thực hiện",
        "Đã kiểm đếm đủ dụng cụ, gạc, kim",
        "Bệnh phẩm đã được dán nhãn đúng (tên người bệnh, loại bệnh phẩm)",
        "Đã nêu các vấn đề về trang thiết bị cần xử lý (nếu có)",
        "Phẫu thuật viên và bác sĩ gây mê nêu các lưu ý chính cho hồi tỉnh và chăm sóc sau mổ",
      ] },
    ],
  },
  {
    key: "PRESCRIPTION_RULES",
    sourceCode: "KE-DON",
    name: "Bảng kiểm tuân thủ quy chế kê đơn thuốc",
    summary: "KE-DON · thông tin đơn thuốc, cách ghi tên thuốc, liều dùng, thuốc đặc biệt và kiểm soát tương tác.",
    description: "Dựng sẵn theo các nội dung chính của quy định kê đơn thuốc hiện hành do Bộ Y tế ban hành (ví dụ Thông tư 52/2017/TT-BYT với thuốc hóa dược, sinh phẩm điều trị ngoại trú) và quy chế dược bệnh viện. Chỉ là bản nháp để Hội đồng thuốc và điều trị/khoa Dược rà lại, đối chiếu với văn bản đang hiệu lực và điều chỉnh trước khi phát hành. Quy ước chấm: Có = Đạt, Không = Không đạt, Sai = Một phần.",
    sections: [
      { code: "A", title: "A. Thông tin đơn thuốc", items: [
        "Ghi đầy đủ họ tên, tuổi (hoặc tháng tuổi với trẻ nhỏ), giới tính, địa chỉ người bệnh",
        "Có chẩn đoán bệnh (ghi mã ICD hoặc tên bệnh đầy đủ)",
        "Có ngày kê đơn, họ tên, chữ ký của người kê đơn; đúng thẩm quyền kê đơn",
        "Đơn thuốc không tẩy xóa; nếu sửa có ký xác nhận bên cạnh",
      ] },
      { code: "B", title: "B. Cách ghi thuốc", items: [
        "Ghi tên thuốc theo tên chung quốc tế (hoạt chất) hoặc tên thương mại theo quy định",
        "Ghi đủ hàm lượng/nồng độ, dạng bào chế, số lượng",
        "Ghi rõ liều dùng một lần, số lần trong ngày, đường dùng và thời điểm dùng",
        "Ghi số ngày dùng đúng giới hạn quy định cho nhóm thuốc/bệnh",
        "Có hướng dẫn sử dụng cho người bệnh/điều dưỡng khi cần",
      ] },
      { code: "C", title: "C. Thuốc kiểm soát đặc biệt", items: [
        "Thuốc gây nghiện, hướng thần, tiền chất: kê đúng mẫu đơn, đúng số lượng/ngày tối đa theo quy định",
        "Kháng sinh, thuốc hạn chế sử dụng: có chỉ định và phê duyệt theo quy định bệnh viện",
        "Thuốc ngoài danh mục/ngoài chỉ định đăng ký: có hội chẩn hoặc phê duyệt theo quy định",
      ] },
      { code: "D", title: "D. An toàn và hợp lý", items: [
        "Đã kiểm tra tiền sử dị ứng thuốc của người bệnh trước khi kê",
        "Đã rà tương tác thuốc, trùng lặp hoạt chất trong đơn",
        "Liều dùng phù hợp tuổi, cân nặng, chức năng gan thận (nếu cần hiệu chỉnh)",
        "Chỉ định thuốc phù hợp chẩn đoán và phác đồ điều trị đã ban hành",
      ] },
    ],
  },
];

export function findProcedureChecklistPreset(key: string) {
  return PROCEDURE_CHECKLIST_PRESETS.find((preset) => preset.key === key) ?? null;
}

export function procedurePresetItemCount(preset: ProcedureChecklistPreset) {
  return preset.sections.reduce((n, s) => n + s.items.length, 0);
}
