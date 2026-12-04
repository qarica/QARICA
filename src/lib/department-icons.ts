// Icon riêng cho từng khoa/phòng theo chuyên khoa - suy ra từ TÊN khoa (không hard-code theo bệnh viện/năm):
// khớp từ khóa đầu tiên trong danh sách; không khớp thì dùng icon thư mục mặc định.
// Thứ tự quan trọng: cụm cụ thể đặt trước cụm chung (vd "phẫu thuật" trước "ngoại").
const RULES: { icon: string; keys: string[] }[] = [
  { icon: "pregnant", keys: ["san phu", "phu san", "san khoa", "san", "ke hoach hoa gia dinh"] },
  { icon: "tooth", keys: ["rang ham mat", "rang - ham", "nha khoa", "rang"] },
  { icon: "baby", keys: ["nhi", "so sinh"] },
  { icon: "heart-pulse", keys: ["tim", "tim mach", "can thiep tim"] },
  { icon: "brain", keys: ["than kinh", "tam than", "dot quy"] },
  { icon: "bone", keys: ["chan thuong", "chinh hinh", "co xuong khop", "xuong khop", "phuc hoi chuc nang", "vat ly tri lieu"] },
  { icon: "eye", keys: ["mat", "nhan khoa"] },
  { icon: "ear", keys: ["tai mui hong", "tai - mui", "tmh"] },
  { icon: "ribbon", keys: ["ung buou", "xa tri", "y hoc hat nhan"] },
  { icon: "scissors", keys: ["phau thuat", "gay me", "ngoai"] },
  { icon: "siren", keys: ["cap cuu", "hoi suc", "icu", "chong doc"] },
  { icon: "droplets", keys: ["loc may", "loc than", "than nhan tao", "than - tiet nieu", "tiet nieu", "huyet hoc", "truyen mau", "loc mau"] },
  { icon: "stomach", keys: ["noi soi", "da day", "tieu hoa"] },
  { icon: "scan", keys: ["chan doan hinh anh", "x quang", "cdha", "sieu am", "tham do chuc nang"] },
  { icon: "microscope", keys: ["xet nghiem", "giai phau benh", "vi sinh", "sinh hoa"] },
  { icon: "pill", keys: ["duoc", "nha thuoc"] },
  { icon: "leaf", keys: ["y hoc co truyen", "yhct", "cham cuu", "dong y"] },
  { icon: "shield-plus", keys: ["kiem soat nhiem khuan", "knk", "chong nhiem khuan"] },
  { icon: "stethoscope", keys: ["noi", "kham benh", "ho hap", "noi tiet", "da lieu", "lao", "truyen nhiem", "lao hoa", "kham suc khoe", "suc khoe"] },
  { icon: "utensils", keys: ["dinh duong", "an uong"] },
  { icon: "hand-heart", keys: ["dieu duong", "cham soc khach hang", "cong tac xa hoi", "tu van"] },
  { icon: "badge-check", keys: ["quan ly chat luong", "chat luong"] },
  { icon: "clipboard-list", keys: ["ke hoach", "tong hop", "nghiep vu", "bhyt", "bao hiem"] },
  { icon: "calculator", keys: ["tai chinh", "ke toan", "tai vu"] },
  { icon: "monitor", keys: ["cong nghe thong tin", "cntt", "tin hoc"] },
  { icon: "wrench", keys: ["ky thuat", "trang thiet bi", "vat tu", "bao tri", "dien nuoc"] },
  { icon: "shield", keys: ["bao ve", "an ninh"] },
  { icon: "landmark", keys: ["to chuc", "hanh chinh", "ban giam doc", "van phong", "nhan su", "dao tao"] },
  { icon: "headset", keys: ["kinh doanh", "marketing", "truyen thong", "le tan"] },
];

function fold(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/\[[^\]]*\]/g, " ");
}

export function departmentIconName(name: string | null | undefined): string {
  const text = ` ${fold(String(name || ""))} `.replace(/[^a-z0-9]+/g, " ");
  for (const rule of RULES) {
    for (const k of rule.keys) {
      const key = k.replace(/[^a-z0-9]+/g, " ").trim();
      if (key && (text.includes(` ${key} `) || (key.length > 4 && text.includes(key)))) return rule.icon;
    }
  }
  return "folder-archive";
}
