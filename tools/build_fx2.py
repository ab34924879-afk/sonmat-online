"""전투 이펙트 시안 그림 묶음 (B-136): 원본 4장 → art/field/fx2.webp + fieldfx/fx2.js의 표(T) 출력

    python3 tools/build_fx2.py <원본 폴더> [출력 파일]

원본(venom, blow, ground, ring.png)은 프로젝트 파일 effect-v1/원본그림에 있다. 조각마다 여백을 자르고, 둘레의 옅은 뿌연 알파를 걷어 내고, 게임 크기의 약 3배로 줄인다."""
import sys, json
import numpy as np
from PIL import Image
D = sys.argv[1]; OUT = sys.argv[2] if len(sys.argv) > 2 else 'art/field/fx2.webp'
def cell(n, box, lo, hi=235):
    a = np.array(Image.open(f'{D}/{n}.png').convert('RGBA').crop(box)).astype(np.float32)
    a[..., 3] = np.clip((a[..., 3] - lo) / (hi - lo), 0, 1) * 255
    ys, xs = np.where(a[..., 3] > 12); return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
def grid(n, k, lo, hi=235): c, r = k % 4, k // 4; H = [0, 341, 682, 1024]; return cell(n, (c * 384, H[r], c * 384 + 384, H[r + 1]), lo, hi)
def small(a, w):
    q = np.dstack([a[..., :3] * a[..., 3:] / 255, a[..., 3]]).clip(0, 255).astype(np.uint8)
    p = np.array(Image.fromarray(q, 'RGBA').resize((w, max(1, round(w * a.shape[0] / a.shape[1]))), Image.LANCZOS)).astype(np.float32)
    p[..., :3] = np.minimum(255, p[..., :3] * 255 / np.maximum(p[..., 3:], 1)); return Image.fromarray(p.astype(np.uint8), 'RGBA')
P = []
for k, (n, w) in enumerate([('dart', 96), ('sp0', 120), ('sp1', 120), ('pud', 132), ('d0', 26), ('d1', 30), ('d2', 30), ('d3', 22)]): P.append((n, small(grid('venom', k, 95), w)))
for k in range(4):
    a = grid('venom', 8 + k, 60, 255); a[..., :3] = a[..., :3].mean(-1, keepdims=True) / 200 * np.array([134, 146, 88]); P.append((f'v{k}', small(a, 44)))
for k, (n, w) in enumerate([('cut0', 150), ('cut1', 170), ('stab', 110), ('burst', 120), ('b0', 36), ('b1', 40), ('b2', 36), ('b3', 56), ('dust0', 110), ('dust1', 110), ('scuff', 60), ('sand', 64)]): P.append((n, small(grid('blow', k, 14), w)))
for n, y0, y1 in (('l0', 130, 350), ('l1', 430, 700), ('l2', 750, 960)): P.append((n, small(cell('ground', (0, y0, 1536, y1), 14), 760)))
im = Image.open(f'{D}/ring.png').convert('RGBA'); al = np.array(im)[..., 3]; cols = np.where(al.max(0) > 40)[0]; gap = cols[np.argmax(np.diff(cols))] + 5
R = {}
for n, box in (('gold', (0, 0, gap, 1024)), ('arc', (gap, 0, 1536, 1024))):
    a = cell('ring', box, 14); w = a[..., 3]; yy, xx = np.mgrid[:w.shape[0], :w.shape[1]]
    # 원 가운데와 평균 반지름: 게임에서 이 반지름을 실제 범위에 맞춘다
    t = np.arctan2(yy - w.shape[0] / 2, xx - w.shape[1] / 2); cx, cy = w.shape[1] / 2, w.shape[0] / 2
    for _ in range(12):
        r = np.hypot(xx - cx, yy - cy); t = np.arctan2(yy - cy, xx - cx); b = ((t + np.pi) / (2 * np.pi) * 36).astype(int) % 36; m = np.array([np.average(r[b == i], weights=w[b == i] + 1e-3) for i in range(36)]); g = (np.arange(36) + .5) / 36 * 2 * np.pi - np.pi
        cx += 2 * np.mean(m * np.cos(g)); cy += 2 * np.mean(m * np.sin(g))
    W = 560 if n == 'arc' else 400; k = W / w.shape[1]; R[n] = [round(cx * k, 1), round(cy * k, 1), round(float(m.mean()) * k, 1)]; P.append((n, small(a, W)))
AW = 1024; x = y = h = 0; T = {}; pos = []
for n, p in sorted(P, key=lambda q: -q[1].height):
    if x + p.width > AW: x = 0; y += h + 4; h = 0
    T[n] = [x, y, p.width, p.height]; pos.append((p, x, y)); x += p.width + 4; h = max(h, p.height)
o = Image.new('RGBA', (AW, y + h))
for p, x, y in pos: o.paste(p, (x, y))
o.save(OUT, quality=90, method=6); print(o.size); print('T=' + json.dumps(T, separators=(',', ':')).replace('"', '')); print('RING=' + json.dumps(R, separators=(',', ':')).replace('"', ''))
# 독침 예고(독액 줄기): 원본 trail.png의 첫 줄 → art/field/fx2t.webp
p = small(cell('trail', (0, 90, 1536, 330), 60, 235), 760); p.save(OUT.replace('fx2.webp', 'fx2t.webp'), quality=90, method=6); print('t0', p.size)
