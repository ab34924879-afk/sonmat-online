"""몬스터 스킬 바닥 그림 묶음 (B-136): 원본 → art/field/mg_<성격>.webp + fieldfx/mobground.js의 표(T) 출력

    python3 tools/build_mobground.py <고리 폴더> <바닥 폴더> [출력 폴더]

원본은 프로젝트 파일 mob-ground-v1/원본그림에 있다. 고리 원본은 위에 고리, 아래에 솟는 조각 넷. 바닥 원본은 가운데에서 퍼지는 땅 한 장.
c = 고리의 가운데와 바깥 반지름(각도마다 가장 바깥의 가운데값): 게임에서 실제로 맞는 범위와 맞춘다."""
import sys, json
import numpy as np
from PIL import Image
RD, GD = sys.argv[1:3]; OUT = sys.argv[3] if len(sys.argv) > 3 else 'art/field'
RW, GW, UH = 560, 480, 190
# 어두운 던전 바닥에서 위험 범위가 묻히지 않게 어두운 그림만 조금 밝힌다
GAIN = dict(grave=1.4, root=1.25, beast=1.2, war=1.2)
def load(f, g=1):
    i = Image.open(f).convert('RGBA'); a = np.array(i); a[..., :3] = np.minimum(a[..., :3] * g, 255).astype(np.uint8); al = a[..., 3].astype(np.int32); a[..., 3] = np.clip((al - 26) * 255 // 210, 0, 255).astype(np.uint8); return a
def box(a):
    m = a[..., 3] > 20; ys, xs = np.where(m.any(1))[0], np.where(m.any(0))[0]; return xs[0], ys[0], xs[-1] + 1, ys[-1] + 1
def small(a, w):
    # 알파를 곱해 줄여 가장자리에 검은 테가 생기지 않게 한다
    p = Image.fromarray(a, 'RGBA').convert('RGBa').resize((w, max(1, round(w * a.shape[0] / a.shape[1]))), Image.LANCZOS); return p.convert('RGBA')
def circle(a):
    yy, xx = np.where(a[..., 3] > 90); cx, cy = a.shape[1] / 2, a.shape[0] / 2; t = (np.arange(180) + .5) / 90 * np.pi - np.pi
    for _ in range(12):
        an = ((np.arctan2(yy - cy, xx - cx) + np.pi) / np.pi * 90).astype(int) % 180; o = np.zeros(180); np.maximum.at(o, an, np.hypot(xx - cx, yy - cy)); r = np.median(o); e = np.clip(o - r, -r * .08, r * .08); cx += 2 * np.mean(e * np.cos(t)); cy += 2 * np.mean(e * np.sin(t))
    return cx, cy, r, np.percentile(o, [5, 95]) / r
R = {}
for n in ('stone', 'sand', 'lava', 'grave', 'frost', 'root', 'beast', 'war', 'spirit', 'crystal'):
    a = load(f'{RD}/{n}.png', GAIN.get(n, 1)); H = a.shape[0]; rows = (a[..., 3] > 20).sum(1); cut = min(range(H // 2, H * 3 // 4), key=lambda y: rows[y]); ring = a[:cut]; b = box(ring); ring = ring[b[1]:b[3], b[0]:b[2]]
    cx, cy, r, sp = circle(ring); k = RW / ring.shape[1]; P = [('ring', small(ring, RW))]
    g = load(f'{GD}/{n}.png', GAIN.get(n, 1)); b = box(g); g = g[b[1]:b[3], b[0]:b[2]]; P.append(('g', small(g, GW)))
    s = a[cut:]; w = s.shape[1] // 4
    # 조각 넷: 빈 세로줄 가운데 네 칸 경계에 가장 가까운 곳에서 자른다
    cols = (s[..., 3] > 20).sum(0); C = [0] + [min(range(q * w - 90, q * w + 90), key=lambda x: (cols[x], abs(x - q * w))) for q in (1, 2, 3)] + [s.shape[1]]
    for i in range(4):
        q = s[:, C[i]:C[i + 1]]; b = box(q); q = q[b[1]:b[3], b[0]:b[2]]; P.append((f'u{i}', small(q, round(q.shape[1] * UH / q.shape[0]))))
    x = y = h = 0; T = {}; pos = []
    for m, p in P:
        if x + p.width > RW + 2: x = 0; y += h + 4; h = 0
        T[m] = [x, y, p.width, p.height]; pos.append((p, x, y)); x += p.width + 4; h = max(h, p.height)
    o = Image.new('RGBA', (max(px + p.width for p, px, _ in pos), y + h))
    for p, px, py in pos: o.paste(p, (px, py))
    o.save(f'{OUT}/mg_{n}.webp', quality=86, method=4); T['c'] = [round(v * k, 1) for v in (cx, cy, r)]; R[n] = T; print(n, o.size, 'rim', sp.round(2), 'cols', [int(cols[c - 1 if c else 0]) for c in C[1:4]], file=sys.stderr)
print('T=' + json.dumps(R, separators=(',', ':')).replace('"', ''))
