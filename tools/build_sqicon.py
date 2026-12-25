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

# 지팡이만 다시 그린 것 (운영자 검수 2026-12-25): icon-staff.png의 가운데 칸 → sqicon-staff.webp. 나머지 네 개의 파일은 건드리지 않는다
import os
if os.path.exists(f'{D}/icon-staff.png'):
    b = Image.open(f'{D}/icon-staff.png').convert('RGBA').crop((512, 0, 1024, 512)); ys, xs = np.where(np.array(b)[..., 3] > 128)
    b = b.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)); w, h = b.size
    # 테두리는 두고 안쪽 그림만 1.3배로 키워 작은 단추에서도 마력탄이 보이게 한다
    m = 16; q = b.crop((m, m, w - m, h - m)); W, H = q.size; k = 1.3; cw, ch = W / k, H / k; x0, y0 = (W - cw) * .6, (H - ch) * .4
    b.paste(q.resize((W, H), Image.LANCZOS, box=(x0, y0, x0 + cw, y0 + ch)), (m, m))
    b.resize((128, 128), Image.LANCZOS).save(OUT.replace('.webp', '-staff.webp'), quality=92, method=6)
