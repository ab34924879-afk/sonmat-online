"""양손검 검기의 안쪽 채움만 더 옅게 한 비교안: art/field/sqfx2.webp의 great0~4 → art/field/sqfx2-two10.webp, sqfx2-two15.webp

    python3 tools/build_sqtwo.py

바깥 날(깊이 5%까지)은 한 점도 바꾸지 않고, 13% 안쪽부터 알파를 0.90배, 0.85배로 줄인다. 색과 모양, 원본 파일은 그대로다."""
import numpy as np
from PIL import Image
W, H = 190, 200
A = np.array(Image.open('art/field/sqfx2.webp').convert('RGBA'))[:H, :194 * 5 - 4]
yy, xx = np.mgrid[0:H, 0:W]; d = 1 - np.hypot(xx / W, (yy - H / 2) / (H / 2)); m = np.clip((d - .05) / .08, 0, 1)
for k in (10, 15):
    o = A.astype(np.float32)
    for i in range(5): o[:, 194 * i:194 * i + W, 3] *= 1 - k / 100 * m
    Image.fromarray(o.round().astype(np.uint8), 'RGBA').save(f'art/field/sqfx2-two{k}.webp', lossless=True, method=6)
