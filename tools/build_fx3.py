"""중독 안개와 돌진 연기 그림 묶음 (B-136): 원본 2장 → art/field/fx3.webp + fieldfx/fx2.js의 표(H) 출력

    python3 tools/build_fx3.py <원본 폴더> [출력 파일]

원본(poison.png, rage.png)은 프로젝트 파일 effect-v9/원본그림에 있다. 둘레의 옅은 뿌연 알파를 걷어 내고 조각마다 여백을 자른 뒤 게임 크기의 약 3배로 줄인다."""
import sys, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
D = sys.argv[1]; OUT = sys.argv[2] if len(sys.argv) > 2 else 'art/field/fx3.webp'
def cut(a, lo, hi, gain=1):
    a = a.astype(np.float32); a[..., :3] = np.minimum(255, a[..., :3] * gain); a[..., 3] = np.clip((a[..., 3] - lo) / (hi - lo), 0, 1) * 255
    ys, xs = np.where(a[..., 3] > 14); return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
def small(a, w):
    q = np.dstack([a[..., :3] * a[..., 3:] / 255, a[..., 3]]).clip(0, 255).astype(np.uint8)
    p = np.array(Image.fromarray(q, 'RGBA').resize((w, max(1, round(w * a.shape[0] / a.shape[1]))), Image.LANCZOS)).astype(np.float32)
    p[..., :3] = np.minimum(255, p[..., :3] * 255 / np.maximum(p[..., 3:], 1)); return Image.fromarray(p.astype(np.uint8), 'RGBA')
# 색 다듬기: 독은 노란 기를 조금 빼고, 연기는 분홍 기를 뺀다
TONE = {'p': np.array([.86, 1, .8]), 'r': np.array([1.02, .8, .74])}
P = []
for n, k, split, lo, g in (('poison', 'p', 555, 92, 1.12), ('rage', 'r', 520, 40, 1.12)):
    I = np.array(Image.open(f'{D}/{n}.png').convert('RGBA'))
    for i in range(7):
        c = i % 4; box = I[:split, c * 384:c * 384 + 384] if i < 4 else I[split:, c * 384:c * 384 + 384]
        box = box.copy(); box[..., :3] = np.minimum(255, box[..., :3] * TONE[k])
        L, m = nd.label(box[..., 3] > lo); big = np.argmax(nd.sum(np.ones_like(L), L, range(1, m + 1))) + 1  # 조각 하나만: 이웃 칸에서 넘어온 부스러기는 버린다
        near = nd.binary_dilation(L == big, iterations=10); b = box.copy(); b[~near] = 0
        if k == 'p': f = b.astype(np.float32); b[..., 3] = (f[..., 3] * np.clip((f[..., 1] - f[..., 2] - 8) / 52, .1, 1)).astype(np.uint8)  # 둘레의 희뿌연 빛은 빼고 초록 결만 남긴다
        P.append((f'{k}{i}', small(cut(b, lo, 250, g), 132 if i == 6 else 84)))
    b = I[split:, 1152:]; L, m = nd.label(nd.binary_dilation(b[..., 3] > 60, iterations=5)); S = nd.find_objects(L); S = sorted([(s, j + 1) for j, s in enumerate(S) if (L[s] == j + 1).sum() > 500], key=lambda q: (q[0][0].start // 90, q[0][1].start)); print(n, len(S))
    for j, (s, q) in enumerate(S):
        e = b[s].copy(); e[L[s] != q] = 0
        if k == 'p' and j > 2: e[..., :3] = (e[..., :3] * np.array([.74, .92, .42])).astype(np.uint8)  # 비눗방울이 아니라 독 거품
        P.append((f'{k}{"d" if k == "p" else "f"}{j}', small(cut(e, 40, 235, .98 if k == 'p' else 1.15), max(10, round((s[1].stop - s[1].start) * (.36 if k == 'p' else .42))))))
AW = 512; x = y = h = 0; T = {}; pos = []
for n, p in sorted(P, key=lambda q: -q[1].height):
    if x + p.width > AW: x = 0; y += h + 4; h = 0
    T[n] = [x, y, p.width, p.height]; pos.append((p, x, y)); x += p.width + 4; h = max(h, p.height)
o = Image.new('RGBA', (AW, y + h))
for p, x, y in pos: o.paste(p, (x, y))
o.save(OUT, quality=92, method=6); print(o.size); print('H=' + json.dumps(T, separators=(',', ':')).replace('"', ''))
