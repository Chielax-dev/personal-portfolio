"""把网页字体裁剪成只包含本页用到的字，生成 assets/fonts/*.woff2。

改了 index.html / script.js 里的文字（尤其是新增汉字）后，重新运行一次：

    pip install fonttools brotli
    python tools/subset_fonts.py --serif-400 NotoSerifSC-Regular.otf \
        --serif-600 NotoSerifSC-SemiBold.otf --kai LXGWWenKai-Regular.ttf

字体来源（都可免费商用，SIL Open Font License）：
  思源宋体 Noto Serif SC  https://github.com/notofonts/noto-cjk/releases （14_NotoSerifSC.zip）
  霞鹜文楷 LXGW WenKai     https://github.com/lxgw/LxgwWenKai/releases

不重新生成也没关系：缺的字会自动用系统里的宋体/楷体显示，只是字形不统一。
"""
import argparse
import html
import pathlib
import re

from fontTools import subset

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "fonts"

# 常用标点与符号，保证以后小改文案时不缺字
EXTRA = "，。、；：？！“”‘’（）《》「」『』【】—…·～→←↑↓↗×％＋－／ 　"


def page_text() -> str:
    text = ""
    for name in ("index.html", "script.js"):
        raw = (ROOT / name).read_text(encoding="utf-8")
        text += html.unescape(raw)
    return text


def chars() -> str:
    text = page_text()
    used = {c for c in text if ord(c) >= 0x80}
    used |= {chr(c) for c in range(0x20, 0x7F)}  # 全部 ASCII
    used |= set(EXTRA)
    used |= set("ǐǎàáīíōóūúǔěéèǜüĀāēĒ")          # 拼音声调
    return "".join(sorted(used))


def build(src: str, dest: str, text: str) -> None:
    options = subset.Options()
    options.flavor = "woff2"
    options.layout_features = ["*"]
    options.name_IDs = ["*"]
    options.name_languages = ["*"]
    options.notdef_outline = True
    options.hinting = False
    font = subset.load_font(src, options)
    subsetter = subset.Subsetter(options)
    subsetter.populate(text=text)
    subsetter.subset(font)
    out = OUT / dest
    subset.save_font(font, str(out), options)
    print(f"{dest}: {out.stat().st_size / 1024:.0f} KB")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--serif-400", required=True)
    parser.add_argument("--serif-600", required=True)
    parser.add_argument("--kai", required=True)
    args = parser.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    text = chars()
    print(f"{len(text)} characters")
    build(args.serif_400, "zs-serif-400.woff2", text)
    build(args.serif_600, "zs-serif-600.woff2", text)
    build(args.kai, "zs-kai.woff2", text)


if __name__ == "__main__":
    main()
