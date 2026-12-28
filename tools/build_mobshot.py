"""몬스터 마법 투사체 그림 묶음 (B-136): 원본 10장 → art/field/ms_<속성>.webp, ms_curse.webp + fieldfx/mobshot.js의 표(T, C) 출력

    python3 tools/build_mobshot.py <원본 폴더> [출력 폴더]

원본은 프로젝트 파일 mob-shot-v1/원본그림에 있다. 속성마다 한 장에 3칸 x 3줄: 나는 모습 3장, 맞는 모습 3장, 손에 모이는 모습과 뒤에 남는 조각 2장.
칸 둘레의 옅은 알파를 걷어 내고 게임 크기의 약 3배로 줄인다. 나는 모습 3장은 머리 끝이 같은 자리에 오도록 함께 자른다."""
import sys, json
import numpy as np
from PIL import Image
D = sys.argv[1]; OUT = sys.argv[2] if len(sys.argv) > 2 else 'art/field'
LO, HI = 26, 236
def load(n):
    a = np.array(Image.open(f'{D}/{n}.png').convert('RGBA')).astype(np.float32)
    a[..., 3] = np.clip((a[..., 3] - LO) / (HI - LO), 0, 1) * 255; return a
def box(a):
    m = a[..., 3] > 20; ys, xs = np.where(m); return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
def small(a, w):
    q = np.dstack([a[..., :3] * a[..., 3:] / 255, a[..., 3]]).clip(0, 255).astype(np.uint8)
    p = np.array(Image.fromarray(q, 'RGBA').resize((w, max(1, round(w * a.shape[0] / a.shape[1]))), Image.LANCZOS)).astype(np.float32)
    p[..., :3] = np.minimum(255, p[..., :3] * 255 / np.maximum(p[..., 3:], 1)); return Image.fromarray(p.astype(np.uint8), 'RGBA')
def pack(P, AW, f):
    x = y = h = 0; T = {}; pos = []
    for n, p in P:
        if x + p.width > AW: x = 0; y += h + 4; h = 0
        T[n] = [x, y, p.width, p.height]; pos.append((p, x, y)); x += p.width + 4; h = max(h, p.height)
    o = Image.new('RGBA', (AW, y + h))
    for p, x, y in pos: o.paste(p, (x, y))
    o.save(f, quality=90, method=6); print(f, o.size); return T
S = 176 / 410  # 원본 픽셀 → 묶음 픽셀 (한 속성 안에서 크기 비율을 지킨다)
R = {}
for n in ('soul', 'void', 'hex', 'sand', 'fire', 'ember', 'storm', 'crystal', 'ice'):
    a = load(n); H, W = a.shape[:2]; c = lambda r, k: a[r * H // 3:(r + 1) * H // 3, k * W // 3:(k + 1) * W // 3]
    P = []
    for r, names in ((0, ('f0', 'f1', 'f2')), (1, ('h0', 'h1', 'h2')), (2, ('g', 't0', 't1'))):
        cells = [c(r, k) for k in range(3)]
        if r == 0:  # 머리 끝(오른쪽)과 가운데 줄을 맞춘다
            B = [box(q) for q in cells]; w = max(b[2] - b[0] for b in B); h2 = max(max(abs(b[1] - (b[1] + b[3]) / 2), 0) for b in B)
            cut = []
            for q, b in zip(cells, B):
                e = np.zeros((int(h2 * 2) + 2, w, 4), np.float32); y0 = int(e.shape[0] / 2 - (b[3] - b[1]) / 2); e[y0:y0 + b[3] - b[1], w - (b[2] - b[0]):] = q[b[1]:b[3], b[0]:b[2]]; cut.append(e)
        else: cut = [q[b[1]:b[3], b[0]:b[2]] for q, b in ((q, box(q)) for q in cells)]
        P += [(m, small(q, max(8, round(q.shape[1] * S)))) for m, q in zip(names, cut)]
    R[n] = pack(P, 560, f'{OUT}/ms_{n}.webp')
print('T=' + json.dumps(R, separators=(',', ':')).replace('"', ''))
# 저주 마법진: 고리와 가시 넷. 고리의 바깥 반지름(각도마다 가장 바깥의 가운데값)을 재서 실제 범위와 맞춘다
a = load('curse'); H, W = a.shape[:2]; rows = (a[..., 3] > 20).sum(1); cut = min(range(H // 2, H * 3 // 4), key=lambda y: rows[y]); ring = a[:cut]
x0, y0, x1, y1 = box(ring); ring = ring[y0:y1, x0:x1]; m = ring[..., 3] > 90; yy, xx = np.where(m)
cx, cy = ring.shape[1] / 2, ring.shape[0] / 2
for _ in range(12):  # 바깥 테두리에 원을 맞춘다
    an = ((np.arctan2(yy - cy, xx - cx) + np.pi) / (2 * np.pi) * 180).astype(int) % 180; d = np.hypot(xx - cx, yy - cy); o = np.zeros(180); np.maximum.at(o, an, d); t = (np.arange(180) + .5) / 180 * 2 * np.pi - np.pi
    r = np.median(o); e = np.clip(o - r, -r * .08, r * .08); cx += 2 * np.mean(e * np.cos(t)); cy += 2 * np.mean(e * np.sin(t))
print('ring centre', cx, cy, 'outer', r, 'spread', np.percentile(o, [5, 25, 75, 95]))
k = 400 / ring.shape[1]; P = [('ring', small(ring, 400))]
sp = a[cut:]; cols = (sp[..., 3] > 20).sum(0); g = []; on = None
for x, v in enumerate(list(cols > 0) + [False]):
    if v and on is None: on = x
    if not v and on is not None:
        if x - on > 60: g.append((on, x))
        on = None
print('spikes', g)
for i, (u, v) in enumerate(g):
    q = sp[:, u:v]; b = box(q); q = q[b[1]:b[3], b[0]:b[2]]; P.append((f's{i}', small(q, round(q.shape[1] * 150 / q.shape[0]))))
T = pack(P, 560, f'{OUT}/ms_curse.webp'); T['c'] = [round(cx * k, 1), round(cy * k, 1), round(r * k, 1)]
print('C=' + json.dumps(T, separators=(',', ':')).replace('"', ''))
