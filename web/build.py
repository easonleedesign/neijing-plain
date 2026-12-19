"""把 web/src 的各段組成單頁網站 docs/index.html（GitHub Pages 從 docs/ 發布）。
用法：python web/build.py"""
from pathlib import Path
SRC = Path(__file__).resolve().parent / "src"
OUT = Path(__file__).resolve().parent.parent / "docs" / "index.html"
r = lambda n: (SRC / n).read_text(encoding="utf-8")
head = r("a_head.html").replace("</style>", r("v5.css") + "\n</style>", 1)
parts = ["meshopt_decoder.js", "meshopt_ref.js", "data.js", "c_data.js", "safety.js", "core.js", "j_theme.js", "k_hero.js",
         "d_render.js", "h_body3d.js", "l_init.js", "g_tools.js", "e_ask.js"]
js = "\n".join(r(p) for p in parts) + "\nwindow.__body=Body3D;window.__hero=Hero;window.__paint=Paint;window.__themes=THEMES;\n"
OUT.write_text(head + r("b_ask_about.html") + '<script src="config.js"></script>\n<script>{\n' + js + "\n}</script>\n" + r("tail.html"), encoding="utf-8")
print("wrote", OUT, OUT.stat().st_size, "bytes")
