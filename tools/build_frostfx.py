"""서리 화살 그림 묶음 만들기 (B-129): 원본 1장(4칸 x 3줄, 투명 배경) → art/field/frostfx.webp + fieldfx/frostfx-meta 표 출력

    python3 tools/build_frostfx.py <원본.png> [가장자리 밝기 %, 기본 10] [출력 파일]

원본은 프로젝트 파일 frost-arrow-v1/원본그림에 있다. 조각마다 투명 여백을 잘라 게임에서 쓰는 크기의 약 4배로 줄이고, 아주 옅은 찌꺼기 알파를 지운다."""
import sys, json
import numpy as np
from PIL import Image, ImageFilter
im = np.array(Image.open(sys.argv[1]).convert('RGBA')).astype(np.float32)
H, W = im.shape[:2]; cw, ch = W // 4, H // 3
a = im[..., 3]; a[a < 10] = 0
im[..., 0] *= .93; im[..., 1] *= .985; im[..., 2] = np.minimum(255, im[..., 2] * 1.05)  # 은백색을 살짝 차갑게
names = ['c0', 'c1', 'c2', 'c3', 'r0', 'r1', 'arrow', 'mist', 's0', 's1', 's2', 's3']
width = [104, 112, 84, 96, 216, 216, 152, 128, 44, 44, 44, 36]
P = []
for k, (n, w) in enumerate(zip(names, width)):
    c = im[k // 4 * ch:(k // 4 + 1) * ch, k % 4 * cw:(k % 4 + 1) * cw]
    ys, xs = np.where(c[..., 3] > 0); c = c[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    p = Image.fromarray(np.dstack([c[..., :3] * c[..., 3:] / 255, c[..., 3]]).clip(0, 255).astype(np.uint8), 'RGBA')
    p = p.resize((w, max(1, round(w * c.shape[0] / c.shape[1]))), Image.LANCZOS)
    q = np.array(p).astype(np.float32); al = np.maximum(q[..., 3:], 1); q[..., :3] = np.minimum(255, q[..., :3] * 255 / al)
    P.append((n, Image.fromarray(q.astype(np.uint8), 'RGBA')))
# 3차: 얼음 결정과 화살의 가장자리만 조금 밝게 (크기, 색, 안쪽의 비치는 정도는 그대로)
E = float(sys.argv[2]) / 100 if len(sys.argv) > 2 else .10
def edge(p):
    q = np.array(p).astype(np.float32); al = q[..., 3]
    e = np.array(Image.fromarray(al.astype(np.uint8)).filter(ImageFilter.MinFilter(7)).filter(ImageFilter.GaussianBlur(1))).astype(np.float32)
    m = np.clip((al - e) / 90, 0, 1)[..., None]
    q[..., :3] = np.minimum(255, q[..., :3] * (1 + E * m)); q[..., 3] = np.minimum(255, al * (1 + E * m[..., 0]))
    return Image.fromarray(q.astype(np.uint8), 'RGBA')
P = [(n, edge(p) if n[0] == 'c' or n == 'arrow' or n[0] == 's' else p) for n, p in P]
AW = 512; x = y = h = 0; T = {}; pos = []
for n, p in P:
    if x + p.width > AW: x = 0; y += h + 4; h = 0
    T[n] = [x, y, p.width, p.height]; pos.append((p, x, y)); x += p.width + 4; h = max(h, p.height)
o = Image.new('RGBA', (AW, y + h))
for p, x, y in pos: o.paste(p, (x, y))
o.save(sys.argv[3] if len(sys.argv) > 3 else 'art/field/frostfx.webp', quality=90, method=6); print(o.size, json.dumps(T, separators=(',', ':')))
