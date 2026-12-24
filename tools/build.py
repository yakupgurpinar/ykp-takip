"""Ykp's Takip derleyicisi.
src/ altındaki modüllerden (index.html iskeleti + css/*.css + js/*.js) uygulamayı üretir.

  python3 tools/build.py              -> dist/ (canlı: index.html + app.css + app-1..4.js, küçültülmüş)
  python3 tools/build.py --demo       -> dist-demo/index.html (tek dosya, demo verili)
  python3 tools/build.py --single OUT -> canlı sürümü tek dosya olarak OUT'a yazar

Satır işaretleri:  //@@prod … //@@end  veya  <!--@@demo--> … <!--@@end-->
"""
import json, os, re, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "src")

def read(p): return open(p, encoding="utf-8").read()

def assemble(variant):
    man = json.load(open(os.path.join(SRC, "manifest.json"), encoding="utf-8"))
    css = "\n".join(read(os.path.join(SRC, "css", f)) for f in man["css"])
    js = "\n".join(read(os.path.join(SRC, "js", f)) for f in man["js"])
    html = read(os.path.join(SRC, "index.html")).replace("<!--@@css-->", css, 1).replace("<!--@@js-->", js, 1)
    out, mode = [], None
    for ln in html.split("\n"):
        m = re.fullmatch(r"\s*(?://|<!--)@@(prod|demo|end)(?:-->)?\s*", ln)
        if m:
            mode = None if m.group(1) == "end" else m.group(1); continue
        if mode is None or mode == variant: out.append(ln)
    html = "\n".join(out)
    return html

def set_minified(html, flag):
    return html.replace("minified: true }", "minified: %s }" % ("true" if flag else "false"), 1)

def version(html):
    m = re.search(r"APP_BUILD = \{ version: (\d+)", html); return m.group(1) if m else "0"

def split(html, outdir, ver, minify=True, N=4):
    os.makedirs(outdir, exist_ok=True)
    m = re.search(r"\n  <style>\n(.*?)\n  </style>\n", html, re.S); css = m.group(1)
    html = html[:m.start()] + f'\n  <link rel="stylesheet" href="app.css?v={ver}" />\n' + html[m.end():]
    m = re.search(r"\n  <script>\n(.*?)\n  </script>\n", html, re.S); lines = m.group(1).split("\n")
    target, cuts, start = len(lines) // N, [], 0
    for k in range(1, N):
        i = max(target * k, start + 1)
        while i < len(lines) and not (re.match(r"^    (async )?function |^    // =====", lines[i]) and lines[i-1].strip() == ""): i += 1
        cuts.append(i); start = i
    parts, prev = [], 0
    for c in cuts + [len(lines)]: parts.append("\n".join(lines[prev:c]) + "\n"); prev = c
    tags = []
    for idx, part in enumerate(parts, 1):
        p = os.path.join(outdir, f"app-{idx}.js"); open(p, "w", encoding="utf-8").write(part)
        if minify:
            r = subprocess.run(["npx", "--yes", "esbuild@0.24.2", p, "--minify-whitespace", "--minify-syntax", "--charset=utf8", "--target=es2020", "--log-level=error", "--outfile=" + p, "--allow-overwrite"], capture_output=True, text=True)
            assert r.returncode == 0, r.stderr[:800]
        tags.append(f'  <script defer src="app-{idx}.js?v={ver}"></script>')
    html = html[:m.start()] + "\n" + "\n".join(tags) + "\n" + html[m.end():]
    html = html.replace('<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>', '<script defer src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>')
    open(os.path.join(outdir, "index.html"), "w", encoding="utf-8").write(html)
    p = os.path.join(outdir, "app.css"); open(p, "w", encoding="utf-8").write(css + "\n")
    if minify:
        r = subprocess.run(["npx", "--yes", "esbuild@0.24.2", p, "--minify", "--charset=utf8", "--log-level=error", "--outfile=" + p, "--allow-overwrite"], capture_output=True, text=True)
        assert r.returncode == 0, r.stderr[:800]
    chk = subprocess.run(["node", "-e", "const vm=require('vm'),fs=require('fs');for(const f of process.argv.slice(1))new vm.Script(fs.readFileSync(f,'utf8'),{filename:f});"] + [os.path.join(outdir, f"app-{i}.js") for i in range(1, N + 1)], capture_output=True, text=True)
    assert chk.returncode == 0, chk.stderr[:800]
    for f in sorted(os.listdir(outdir)): print(f, os.path.getsize(os.path.join(outdir, f)))

if __name__ == "__main__":
    a = sys.argv[1:]
    if "--single" in a:
        out = a[a.index("--single") + 1]; open(out, "w", encoding="utf-8").write(set_minified(assemble("demo" if "--demo" in a else "prod"), False)); print("yazıldı:", out)
    elif "--demo" in a:
        os.makedirs(os.path.join(ROOT, "dist-demo"), exist_ok=True)
        open(os.path.join(ROOT, "dist-demo", "index.html"), "w", encoding="utf-8").write(set_minified(assemble("demo"), False)); print("dist-demo/index.html")
    else:
        mini = os.environ.get("NOMIN") != "1"
        h = set_minified(assemble("prod"), mini); split(h, os.path.join(ROOT, "dist"), version(h), minify=mini)
