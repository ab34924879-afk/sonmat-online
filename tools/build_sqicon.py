"""견습 기본 스킬 아이콘 5종: 원본 icon.png (3 x 2칸) → art/field/sqicon.webp (128 px 다섯 칸: 단검, 한손검, 양손검, 활, 지팡이)

    python3 tools/build_sqicon.py <원본 폴더> [출력 파일]"""
import sys
import numpy as np
from PIL import Image
D = sys.argv[1]; OUT = sys.argv[2] if len(sys.argv) > 2 else 'art/field/sqicon.webp'
I = Image.open(f'{D}/icon.png').convert('RGBA'); o = Image.new('RGBA', (640, 128))
for i in range(5):
    b = I.crop((i % 3 * 512, i // 3 * 512, i % 3 * 512 + 512, i // 3 * 512 + 512)); ys, xs = np.where(np.array(b)[..., 3] > 128)
    o.paste(b.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)).resize((128, 128), Image.LANCZOS), (i * 128, 0))
o.save(OUT, quality=92, method=6)
