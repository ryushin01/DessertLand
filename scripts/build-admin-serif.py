"""어드민 한글 글꼴 Noto Serif KR(Google·Adobe, SIL OFL 1.1) 줄이기.

원본 가변 TTF(wght 200–900)는 저장소에 두지 않습니다. 아래 주소에서 받아 인자로 넘기면 굵기 축을 300–700으로 줄이고
한글 완성형(KS X 1001 2350자) + 소스의 어드민 글자만 남긴 가변 woff2를 src/_app/styles/fonts/noto-serif-kr-ko.woff2에 만듭니다.
영문·숫자는 Karla가 먼저 맡으므로 ASCII는 뺍니다. 라이선스 원문은 scripts/fonts/noto-serif-kr/OFL.txt.

    https://raw.githubusercontent.com/google/fonts/main/ofl/notoserifkr/NotoSerifKR%5Bwght%5D.ttf

    pip install fonttools brotli
    python3 scripts/build-admin-serif.py NotoSerifKR[wght].ttf
"""

import pathlib
import sys

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / "src/_app/styles/fonts/noto-serif-kr-ko.woff2"

chars = set()
for hi in range(0xA1, 0xFE):
    for lo in range(0xA1, 0xFF):
        try:
            ch = bytes([hi, lo]).decode("euc_kr")
        except UnicodeDecodeError:
            continue
        if not (0x4E00 <= ord(ch) <= 0x9FFF or 0xF900 <= ord(ch) <= 0xFAFF):  # 한자는 소스에 쓰인 것만
            chars.add(ch)
for path in (ROOT / "src").rglob("*"):
    if path.suffix in {".ts", ".tsx", ".json", ".css"}:
        chars.update(path.read_text(encoding="utf-8").replace("\n", ""))
# 어드민은 한국어만 쓰므로 한자·가나(다른 언어 메시지)는 뺍니다
text = "".join(sorted(c for c in chars if 0x7E < ord(c) and not (0x3040 <= ord(c) <= 0x30FF or 0x3400 <= ord(c) <= 0x9FFF or 0xF900 <= ord(c) <= 0xFAFF)))

# 글자를 먼저 줄인 뒤 굵기 축을 줄입니다(원본 전체로 줄이면 글리프 이름 처리에서 실패함)
opts = subset.Options()
opts.layout_features = ["*"]
opts.notdef_outline = True
font = TTFont(sys.argv[1])
sub = subset.Subsetter(opts)
sub.populate(text=text)
sub.subset(font)
font = instancer.instantiateVariableFont(font, {"wght": (300, 700)})
font.flavor = "woff2"
font.save(str(OUT))
print(f"{OUT.relative_to(ROOT)}: {len(text)}자, {OUT.stat().st_size / 1024:.0f}KB")
