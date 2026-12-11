#!/usr/bin/env python3
"""Sinh src/lib/bhyt-drug-interaction-data.ts từ QĐ 5948/QĐ-BYT (30/12/2021) Bảng 3.1 (PDF gốc từ Bộ Y tế).
Dùng: python3 scripts/gen-drug-interactions-qd5948.py <QD5948.pdf> > src/lib/bhyt-drug-interaction-data.ts
Phụ thuộc: pdfplumber. Khi văn bản đổi, chạy lại thay vì sửa tay file dữ liệu."""
import pdfplumber, re, json, sys, collections, unicodedata

DEF = [28, 64, 149, 224, 322, 428, 583]
MULTI = {"acidmefenamic": "acid mefenamic", "acidtranexamic": "acid tranexamic", "arsenictrioxid": "arsenic trioxid", "calciclorid": "calci clorid", "calciglubionat": "calci glubionat",
         "calcigluconat": "calci gluconat", "ethinylestradiol": "ethinyl estradiol", "estradiolvalerat": "estradiol valerat", "hyoscinbutylbromid": "hyoscin butylbromid",
         "isosorbiddinitrat": "isosorbid dinitrat", "isosorbidmononitrat": "isosorbid mononitrat", "kaliclorid": "kali clorid", "ringerlactat": "ringer lactat", "xanhmethylen": "xanh methylen"}
# Tên thuốc ghi khác nhau trên HIS: thêm biến thể (mỗi biến thể là một cặp riêng).
ALIAS = {"clorpromazin": ["chlorpromazin"], "cloroquin": ["chloroquin"], "hydroxycloroquin": ["hydroxychloroquin"], "methylergometrin": ["methyl ergometrin"],
         "oxcarbamazepin": ["oxcarbazepin"], "clarithromycin": ["claritromycin"], "tetracyclin": ["tetracycline"], "nicoradil": ["nicorandil"], "bromocriptin": ["bromocriptine"]}
STRAIGHT = lambda o: o.get("object_type") != "char" or (abs(o["matrix"][1]) < 0.01 and abs(o["matrix"][2]) < 0.01)

def parse(path):
    rows, cur = [], None
    with pdfplumber.open(path) as pdf:
        for pi, page in enumerate(pdf.pages):
            if pi < 10: continue
            pg = page.filter(STRAIGHT); words = pg.extract_words(x_tolerance=1.5)
            stt = [w for w in words if w["text"] == "STT"]
            if not stt: continue
            line = [w["text"] for w in words if abs(w["top"] - stt[0]["top"]) < 3]
            if "Hoạt" not in line: continue
            xs = sorted({round(r["x0"]) for r in page.rects if r["height"] > 20} | {round(r["x1"]) for r in page.rects if r["height"] > 20}); cl = []
            for x in xs:
                if not cl or x - cl[-1] > 3: cl.append(x)
            b = cl if len(cl) == 7 else DEF; top = stt[0]["bottom"]
            body = sorted([w for w in words if w["top"] > top - 1 and w["top"] < page.height - 40], key=lambda w: (round(w["top"]), w["x0"]))
            for w in body:
                if w["x0"] < b[0] - 2: continue
                col = max(i for i in range(6) if w["x0"] >= b[i] - 2)
                if col == 0:
                    if re.fullmatch(r"\d{1,3}", w["text"]): cur = {"stt": int(w["text"]), "c": [[], [], [], [], []]}; rows.append(cur)
                    continue
                if cur is not None: cur["c"][col - 1].append(w["text"])
    return [{"stt": r["stt"], "a": " ".join(r["c"][0]), "b": " ".join(r["c"][1]), "mech": " ".join(r["c"][2]), "effect": " ".join(r["c"][3]), "action": " ".join(r["c"][4])} for r in rows]

def nz(s):
    s = unicodedata.normalize("NFD", s.lower()); s = "".join(c for c in s if unicodedata.category(c) != "Mn").replace("đ", "d")
    return re.sub(r"[^a-z0-9/ ()+\-]+", " ", s)

def canon(raw):
    """-> (danh sách thành phần phải cùng có mặt, có ràng buộc đường dùng/dạng bào chế?)"""
    s = nz(raw); route = False
    m = re.search(r"\(([^)]*)\)", s); paren = m.group(1).strip() if m else ""
    base = re.sub(r"\([^)]*\)", " ", s)
    if paren and re.fullmatch(r"[a-z]+", paren): base = paren          # (ritonavir) = thành phần gây tương tác
    elif paren and re.search(r"su dung|dang |duong", paren): route = True
    base = re.split(r"\+/-|/", base)[0] if base != paren else base     # thuốc phối hợp: lấy thành phần đầu
    base = re.sub(r"\s+", "", base).strip("-")
    if base in MULTI: return [MULTI[base]], route
    for pre in ("peginterferon", "ioxaglic", "ioxitalamat"):
        if base.startswith(pre): return [pre], route
    base = base.replace("peginterferon", "peginterferon")
    return [base], route

def main(path):
    rows = parse(path); out = []; skipped = []
    for r in rows:
        a, ra = canon(r["a"]); b, rb = canon(r["b"])
        if not a[0] or not b[0] or a == b or "dungdich" in a[0] or "dungdich" in b[0]:
            skipped.append(r["stt"]); continue
        act = r["action"].strip()
        absolute = bool(re.match(r"^Chống chỉ định phối hợp\s*\.?\s*($|Cần|Nên|Nếu|Tốt|Thay|Trong|Các|Khi|Bệnh|Không|Lưu|Việc|Theo|Chú)", act)) and not re.search(r"ở (các )?bệnh nhân|trừ |ngoại trừ|có thể (sử dụng|dùng)|trường hợp", act.split(".")[0] + ".")
        cond = (not absolute) or ra or rb
        why = re.sub(r"\s+", " ", r["effect"]).strip()
        why = why if len(why) <= 150 else why[:147].rsplit(" ", 1)[0] + "…"
        for av in [a[0]] + ALIAS.get(a[0], []):
            for bv in [b[0]] + ALIAS.get(b[0], []):
                out.append({"a": av.split() if False else [av], "b": [bv], "stt": r["stt"], "cond": bool(cond), "why": why})
    return rows, out, skipped

if __name__ == "__main__":
    rows, out, skipped = main(sys.argv[1])
    print("// DỮ LIỆU THAM CHIẾU DÙNG CHUNG (không theo bệnh viện/năm): Danh mục tương tác thuốc chống chỉ định — QĐ 5948/QĐ-BYT ngày 30/12/2021, Bảng 3.1 (theo từng hoạt chất).")
    print(f"// Sinh bằng scripts/gen-drug-interactions-qd5948.py từ PDF gốc ({len(rows)} dòng văn bản -> {len(out)} cặp sau khi thêm biến thể tên). Khi nguồn đổi, sinh lại, không sửa tay.")
    print(f"// Bỏ qua STT {skipped} (nhóm thuốc \"dung dịch nuôi dưỡng chứa calci\", không có tên hoạt chất để khớp tên thuốc trên HIS).")
    print("// cond=true: văn bản chỉ chống chỉ định trong một số trường hợp (bệnh nhân/chỉ định/đường dùng cụ thể) — chỉ cảnh báo mức trung bình.")
    print("// Mỗi thuốc là danh sách thành phần phải cùng có mặt trong tên thuốc; thuốc phối hợp lấy thành phần gây tương tác (hoặc thành phần đầu).")
    print("export type DrugInteraction = { a: string[]; b: string[]; stt: number; cond: boolean; why: string };")
    print("export const DRUG_INTERACTIONS_QD5948: DrugInteraction[] = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";")
