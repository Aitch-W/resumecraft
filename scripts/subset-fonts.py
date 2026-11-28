"""Subset the bundled Alibaba PuHuiTi weights into lean woff2 webfonts.

Coverage: ASCII + CJK punctuation + fullwidth forms + GB2312 level-1 hanzi
(everyday Chinese) + every CJK char actually present in src/, so all UI and
sample copy renders in PuHuiTi. Rare user-entered glyphs fall back to system.
"""
import pathlib
import sys
from fontTools import subset

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
PACKAGE = pathlib.Path(r"D:/BaiduNetdiskDownload/50套序言简历模板（PPT+WORD格式）-2026版/字体包")
OUT = ROOT / "public" / "fonts"


def build_charset() -> str:
    chars = set(chr(cp) for cp in range(0x20, 0x7F))
    chars |= set(chr(cp) for cp in range(0x3000, 0x3040))   # CJK punctuation
    chars |= set(chr(cp) for cp in range(0xFF00, 0xFFF0))   # fullwidth forms
    chars |= set(chr(cp) for cp in range(0x2000, 0x2070))   # general punctuation
    for cp in range(0x4E00, 0x9FA6):                        # GB2312 level-1 hanzi
        ch = chr(cp)
        try:
            encoded = ch.encode("gb2312")
        except UnicodeEncodeError:
            continue
        if 0xB0 <= encoded[0] <= 0xD7:
            chars.add(ch)
    for path in SRC.rglob("*"):
        if path.suffix in {".ts", ".tsx", ".css", ".html"}:
            for ch in path.read_text(encoding="utf-8"):
                if ord(ch) > 0x2E00:
                    chars.add(ch)
    return "".join(sorted(chars))


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    charset = build_charset()
    (OUT / "charset.txt").write_text(charset, encoding="utf-8")
    print(f"charset: {len(charset)} glyphs")
    for weight, filename in (("regular", "Alibaba-PuHuiTi-Regular.ttf"), ("bold", "Alibaba-PuHuiTi-Bold.ttf")):
        source = PACKAGE / filename
        target = OUT / f"puhuiti-{weight}.woff2"
        args = [
            str(source),
            f"--text-file={OUT / 'charset.txt'}",
            f"--output-file={target}",
            "--flavor=woff2",
            "--layout-features=*",
            "--no-hinting",
            "--name-IDs=1,2",
            "--notdef-outline",
        ]
        subset.main(args)
        print(f"{target.name}: {target.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    sys.exit(main())