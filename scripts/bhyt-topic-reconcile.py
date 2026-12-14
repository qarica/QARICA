#!/usr/bin/env python3
"""Đối chiếu chuyên đề (tth, tinh78) với Rule Master. Phân loại theo ĐỘ TRÙNG TỪ KHÓA (heuristic) — chỉ là gợi ý để rà thủ công, KHÔNG phải kết luận đúng/sai.
Đầu vào: /tmp/chuyende/*.txt (xuất từ Excel BHYT, nằm ngoài repo), /tmp/chuyende/out/catalog.json (dump buildRuleCatalog). Đầu ra: docs/bhyt/topic-reconciliation.md"""
import json, math, re, unicodedata, collections, sys
D = "/tmp/chuyende/"
def nz(s):
    s = unicodedata.normalize("NFD", s.lower().replace("đ", "d"))
    return re.sub(r"[^a-z0-9 ]+", " ", "".join(c for c in s if unicodedata.category(c) != "Mn"))
STOP = set("thanh toan khong dung quy dinh cua cac va voi trong cho o benh nhan nguoi thong ke thuoc xet nghiem dich vu ky thuat sai chi tong ban thuc hien duoc theo mot nhieu lan ngay lam dong thoi tren".split())
def toks(s): return [t for t in nz(s).split() if len(t) > 2 and t not in STOP and not t.isdigit()]
cat = json.load(open(D + "out/catalog.json", encoding="utf8"))
docs = {c["code"]: set(toks(c["label"] + " " + c["guide"] + " " + c["code"].replace("_", " "))) for c in cat}
df = collections.Counter(t for d in docs.values() for t in d)
N = len(docs)
idf = lambda t: math.log((N + 1) / (df.get(t, 0) + 0.5))
def best(text, topic=None, k=2):
    q = set(toks(text))
    if not q: return []
    tot = sum(idf(t) for t in q)
    res = []
    for c in cat:
        sh = q & docs[c["code"]]
        sc = sum(idf(t) for t in sh) / tot if tot else 0
        if topic and c.get("topic") == topic: sc += 0.08
        res.append((sc, c["code"]))
    res.sort(reverse=True)
    return res[:k]
def cls(sc):
    return "Đã có quy tắc tương ứng (cần rà điều kiện)" if sc >= 0.55 else "Có thể đúng một phần/trùng một phần (cần rà)" if sc >= 0.35 else "Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS)"
out = ["# Đối chiếu chuyên đề (tth / tinh78 / thuoc2024) với Rule Master", "",
       "> **Phân loại theo độ trùng từ khóa — chỉ là gợi ý để rà thủ công**, không phải kết luận đúng/sai hay đủ căn cứ. Cột \"Quy tắc gần nhất\" là mã trong Rule Master hiện có; \"điểm\" là tỷ lệ từ khóa đặc trưng trùng (0–1). **Hạn chế đã biết:** so khớp từ khóa có cả dương tính giả và âm tính giả (vd chuyên đề PPI TH72 đã có quy tắc `DRUG_INDIC_ACID_SUPPRESSION_NO_GI_DX` nhưng tên quy tắc không chứa tên hoạt chất); mục \"Chưa thấy quy tắc\" cần rà thủ công từng dòng trước khi kết luận là thiếu. Khoảng trống đã xác nhận thủ công và xử lý trong lượt này: BNP/Pro-BNP, CK-MB, PIVKA, Coombs, Colistin theo tháng tuổi. Khoảng trống còn lại (chưa làm): liều tối đa/ngày (TH_TP*), Famotidin/Levofloxacin/Moxifloxacin/Mg-Al-simethicon theo HDSD, Tenofovir alafenamide ngoài danh mục, HSTC/HSCC theo cấu hình hạng, Phaco 2/4 ngày, Covid, MRI/CT theo chỉ định, thở máy/oxy theo giờ ra-vào viện, truyền hóa chất, PHCN định mức, DVKT nhi, vô cảm/PTTT còn lại, gene/giải phẫu bệnh/H. pylori. Chuyên đề nêu trong tài liệu BHXH **chưa phải quy định pháp luật** nếu cột Cơ sở pháp lý trống hoặc chỉ ghi \"HDSD\".", ""]
# ---- tth
L = open(D + "tth__TH_chuyên_đề.txt", encoding="utf8").read().split("\n")
rows = [l.split(" | ") for l in L[2:] if l.strip()]
tth = []
for r in rows:
    if len(r) < 9: continue
    m = re.search(r"\b(CD|TH|DV|PT|XN|VT|TG|TK|DL)\.([A-Z]{2})\.\d+", " ".join(r[:6]))
    if not m: continue
    code = m.group(0); i = r.index(code)
    name = r[i + 2] if len(r) > i + 2 else ""
    j = i + 3
    if j < len(r) and re.match(r"^[A-Z]?[\d\.\s;,]+$", r[j].strip()): j += 1  # mã chi phí (có thể bị bỏ trống → cột dịch trái)
    g = lambda k: r[j + k] if len(r) > j + k else ""
    tth.append(dict(code=code, grp=r[i + 1] if len(r) > i + 1 else "", name=name, law=g(0), pay=g(1), rule=g(2), adj=g(3)))
stat = collections.Counter(); lines = []
for t in tth:
    topic = t["code"][:5].replace(".", "_")
    b = best(t["name"] + " " + t["rule"], topic) or [(0.0, "—")]
    sc, rc = b[0]; c = cls(sc); stat[c] += 1
    weak = (not t["law"].strip()) or t["law"].strip().upper() in ("HDSD", "HDSD THUỐC")
    paused = "ko chạy" in t["adj"].lower() or "không chạy" in t["adj"].lower()
    lines.append(f"| {t['code']} | {t['grp']} | {t['name'][:90].replace('|','/')} | {'chưa đủ căn cứ pháp lý' if weak else 'có nêu căn cứ'} | {'TTĐT tạm không chạy chung' if paused else ''} | `{rc}` ({sc:.2f}) | {c} |")
out += [f"## 1. Bảng chuyên đề tth ({len(tth)} chuyên đề)", "", "Tổng hợp: " + "; ".join(f"{k}: **{v}**" for k, v in stat.items()), "",
        "| Mã | Nhóm | Chuyên đề | Căn cứ | Ghi chú | Quy tắc gần nhất (điểm) | Phân loại gợi ý |", "|---|---|---|---|---|---|---|"] + lines + [""]
# ---- tinh78
T = open(D + "tinh78__Sheet1.txt", encoding="utf8").read().split("\n")
agg = collections.defaultdict(lambda: [0, 0.0, 0])
for l in T[3:]:
    p = l.split(" | ")
    if len(p) < 7: continue
    name = p[4] if len(p) == 7 else p[5]
    code = p[3] if len(p) == 7 else p[4]
    try: n = int(float(p[-2])); money = float(p[-1])
    except Exception: continue
    key = (code if re.match(r"^[A-Z]{2}\d+", code) else "", name if not re.match(r"^[A-Z]{2}\d+$", name) else "")
    a = agg[key]; a[0] += n; a[1] += money; a[2] += 1
# gộp mã TTĐT (THxx) với tên: lấy tên đầu tiên cho mỗi mã
names = {}
for (code, name), a in agg.items():
    if name and code: names.setdefault(code, name)
rowsT = []
for (code, name), a in agg.items():
    nm = name or names.get(code, "")
    if not nm: continue
    bb = best(nm) or [(0.0, "—")]
    sc, rc = bb[0]
    rowsT.append((a[1], a[0], code, nm, rc, sc, a[2]))
rowsT.sort(reverse=True)
st2 = collections.Counter(cls(r[5]) for r in rowsT)
out += [f"## 2. Chuyên đề tinh78 (thống kê từ chối quý 3-2026: {len(rowsT)} chuyên đề phân biệt), xếp theo số tiền bị từ chối", "", "Tổng hợp: " + "; ".join(f"{k}: **{v}**" for k, v in st2.items()), "",
        "| Số tiền từ chối (đ) | Số hồ sơ | Mã TTĐT | Chuyên đề | Quy tắc gần nhất (điểm) | Phân loại gợi ý |", "|---:|---:|---|---|---|---|"]
for m, n, code, nm, rc, sc, k in rowsT:
    out.append(f"| {m:,.0f} | {n} | {code} | {nm[:100].replace('|','/')} | `{rc}` ({sc:.2f}) | {cls(sc)} |")
def nlines(f): return sum(1 for l in open(D + f, encoding="utf8") if l.strip())
out += ["", "## 3. Nguồn thuoc2024 (các sheet)", "", "| Sheet | Số dòng có nội dung | Nội dung | Đối chiếu với Rule Master |", "|---|---:|---|---|",
 f"| TÂN_DƯỢC | {nlines('thuoc2024__TÂN_DƯƠC.txt')} | Danh mục thuốc tân dược của MỘT bệnh viện (mã HSMT, giá trúng thầu, cột ICD chẩn đoán/ICD chống chỉ định) | Dữ liệu cấu hình của cơ sở, KHÔNG phải quy tắc chung: không nạp cứng vào mã nguồn; nên nạp qua danh mục thuốc/ICD theo tổ chức. Cột ICD của bệnh viện không phải điều kiện thanh toán pháp lý. |",
 f"| Sheet2 | {nlines('thuoc2024__Sheet2.txt')} | Phụ lục 01 TT 20/2022 (danh mục thuốc, đường dùng, hạng bệnh viện) | Là nguồn cho quy tắc theo hạng bệnh viện (`REF_DRUG_WRONG_GRADE`, `REF_DRUG_GRADE_CONDITION`); cần nạp thành danh mục tham chiếu, chưa có trong mã nguồn → các quy tắc này trả REFERENCE_MISSING khi chưa nạp. |",
 f"| TTT_tuyệt_đối | {nlines('thuoc2024__TTT_tuyệt_đối.txt')} | Cặp tương tác thuốc chống chỉ định tuyệt đối (QĐ 5948) | Đã có `bhyt-drug-interaction-data.ts` / `DRUG_SAFETY_PAIR`; cần đối chiếu từng cặp khi cập nhật. |",
 f"| TTT_tương_đối | {nlines('thuoc2024__TTT_tương_đối.txt')} | Cặp tương tác chống chỉ định tương đối | Xử lý ở mức MEDIUM (`DRUG_SAFETY_PAIR`, cần đối chiếu). |",
 f"| TPĐD | {nlines('thuoc2024__TPĐD.txt')} | Phụ lục phân bổ thuốc dược liệu/cổ truyền gói thầu của một Sở Y tế | Dữ liệu thầu của cơ sở, không phải quy tắc. |",
 f"| CĐ_Thuốc | {nlines('thuoc2024__CĐ_Thuốc.txt')} | Mã quy tắc TH_TP* (liều tối đa/ngày, liều nạp) theo HDSD/dược thư | Nhóm quy tắc liều dùng (vd Amlodipin ≤ 10 mg/ngày, Amoxicillin–clavulanic liều nạp acid clavulanic ≤ 200 mg) CHƯA có trong Rule Master: cần cột liều/hàm lượng trong file HIS; ghi nhận là còn thiếu. |",
 f"| Kangatang | 0 | Sheet rỗng | — |"]
open("/home/user/QARICA/docs/bhyt/topic-reconciliation.md", "w", encoding="utf8").write("\n".join(out) + "\n")
print(dict(stat), dict(st2), len(tth), len(rowsT))
