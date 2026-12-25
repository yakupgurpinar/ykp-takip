"""Rol bazlı tembel yükleme taraması.
Öğrenci/veli oturumunda hiç çalışmayan (kapsam ölçümü) üst düzey fonksiyonları listeler -> src/lazy.json
  python3 tools/lazy_scan.py /tmp/lz/used.json
"""
import json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = os.path.join(ROOT, "src")
SKIP_FILES = ("12-", "13-", "14-", "15-")  # altyapı: senkron, giriş, bildirim, net hesaplama
def functions(text):
    """(isim, başlangıç, bitiş) — 4 boşluk girintili üst düzey fonksiyon bloğu; prod/demo blokları hariç."""
    lines = text.split("\n"); out = []; i = 0; mode = None
    while i < len(lines):
        ln = lines[i]
        if re.fullmatch(r"\s*(?://|<!--)@@(prod|demo|end)(?:-->)?\s*", ln):
            mode = None if "@@end" in ln else "x"; i += 1; continue
        m = re.match(r"^    (?:async )?function (\w+)\s*\(", ln)
        if m and mode is None and not ln.rstrip().endswith("}"):
            j = i + 1
            while j < len(lines) and not re.fullmatch(r"    \};?\s*", lines[j]):
                if lines[j].strip() and not lines[j].startswith("     ") and not lines[j].startswith("\t"):
                    if re.search(r"@@", lines[j]): break
                    if not lines[j].startswith("    ") or lines[j][4] != " ": break
                j += 1
            if j < len(lines) and re.fullmatch(r"    \};?\s*", lines[j]):
                out.append((m.group(1), i, j)); i = j + 1; continue
        i += 1
    return out
if __name__ == "__main__":
    used = set(json.load(open(sys.argv[1])))
    man = json.load(open(os.path.join(SRC, "manifest.json")))
    alljs = "\n".join(open(os.path.join(SRC, "js", f), encoding="utf-8").read() for f in man["js"])
    html = open(os.path.join(SRC, "index.html"), encoding="utf-8").read()
    pick = []; size = 0
    for f in man["js"]:
        if f.startswith(SKIP_FILES): continue
        t = open(os.path.join(SRC, "js", f), encoding="utf-8").read(); L = t.split("\n")
        for name, a, b in functions(t):
            if name in used: continue
            # yeniden atanan / sarmalanan fonksiyonlar dışarıda kalır
            if re.search(r"(?<![\w.])(?:window\.)?%s\s*=(?![=>])" % name, alljs): continue
            if re.search(r"EventListener\([^)]*\b%s\b" % name, alljs): continue  # dinleyici kimliği değişmesin
            if len(re.findall(r"\bfunction %s\s*\(" % name, alljs)) > 1: continue
            pick.append(name); size += sum(len(x) + 1 for x in L[a:b + 1])
    json.dump(sorted(pick), open(os.path.join(SRC, "lazy.json"), "w"), ensure_ascii=False, indent=0)
    print(len(pick), "fonksiyon,", size // 1024, "KB (küçültme öncesi)")
