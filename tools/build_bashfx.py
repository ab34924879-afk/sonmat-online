"""방패치기 그림 묶음 만들기 (B-125): 원본 1장(4칸 x 3줄, 투명 배경) → art/field/bashfx.webp + fieldfx/bashfx.js의 T 표 출력

    python3 tools/build_bashfx.py <원본.png>

원본은 프로젝트 파일 bash-fx-v1/원본그림에 있다. 조각마다 투명 여백을 잘라 게임에서 쓰는 크기의 약 4배로 줄이고, 아주 옅은 찌꺼기 알파를 지운다."""
import sys, json
import numpy as np
from PIL import Image
im = np.array(Image.open(sys.argv[1]).convert('RGBA')).astype(np.float32)
H, W = im.shape[:2]; cw, ch = W // 4, H // 3
a = im[..., 3]; a[a < 10] = 0
names = ['w0', 'w1', 'rim', 'hit', 'd0', 'd1', 'd2', 'd3', 's0', 's1', 's2', 's3']
width = [56, 56, 64, 112, 128, 128, 128, 128, 40, 40, 36, 36]
P = []
for k, (n, w) in enumerate(zip(names, width)):
    c = im[k // 4 * ch:(k // 4 + 1) * ch, k % 4 * cw:(k % 4 + 1) * cw].copy()
    if k // 4 == 1: c[:60, :, 3] = 0  # 윗줄 충격파 끝이 칸 경계를 조금 넘어온 것
    ys, xs = np.where(c[..., 3] > 0); c = c[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    p = Image.fromarray(np.dstack([c[..., :3] * c[..., 3:] / 255, c[..., 3]]).clip(0, 255).astype(np.uint8), 'RGBA')
    p = p.resize((w, max(1, round(w * c.shape[0] / c.shape[1]))), Image.LANCZOS)
    q = np.array(p).astype(np.float32); al = np.maximum(q[..., 3:], 1); q[..., :3] = np.minimum(255, q[..., :3] * 255 / al)
    P.append((n, Image.fromarray(q.astype(np.uint8), 'RGBA')))
AW = 512; x = y = h = 0; T = {}; pos = []
for n, p in P:
    if x + p.width > AW: x = 0; y += h + 4; h = 0
    T[n] = [x, y, p.width, p.height]; pos.append((p, x, y)); x += p.width + 4; h = max(h, p.height)
o = Image.new('RGBA', (AW, y + h))
for p, x, y in pos: o.paste(p, (x, y))
o.save('art/field/bashfx.webp', quality=90, method=6); print(o.size, json.dumps(T, separators=(',', ':')).replace('"', ''))
