"""독침 예고(B-136): 전갈 공격 시트에서 꼬리만 독 색으로 다시 칠한 겹침 그림을 만든다. 원본 시트는 읽기만 한다.

    python3 tools/build_venomtail.py      → art/field/vt_<종류>.webp + fieldfx/fx2.js의 표(VT) 출력

꼬리 찾기: 칸마다 가장 높은 점(꼬리 꼭대기)에서 몸을 따라 잰 거리. 가까울수록 진하고 몸통에 닿기 전에 사라진다. 집게는 몸을 돌아가야 닿으므로 빠진다."""
import json, heapq
import numpy as np
from PIL import Image
M = json.load(open('art/mobs/meta.json')); V = {}
for t, reach in (('scorp', .62), ('kscorp', .5), ('bscorp', .55)):
    n, w, h, fx, fy = M[t]['atk']; a = np.array(Image.open(f'art/mobs/soft/{t}_atk.webp').convert('RGBA')).astype(np.float32); O = np.zeros_like(a); R = reach * M[t]['h']
    for r in range(5):
        for k in range(n):
            c = a[r * h:r * h + h, k * w:k * w + w]; on = c[..., 3] > 150; ys, xs = np.where(on); y0 = ys.min(); s = (int(y0), int(np.median(xs[ys == y0])))
            D = np.full((h, w), 1e9, np.float32); D[s] = 0; q = [(0., s)]
            while q:
                d, (y, x) = heapq.heappop(q)
                if d > D[y, x] or d > R: continue
                for dy, dx, l in ((0, 1, 1), (0, -1, 1), (1, 0, 1), (-1, 0, 1), (1, 1, 1.414), (1, -1, 1.414), (-1, 1, 1.414), (-1, -1, 1.414)):
                    Y, X = y + dy, x + dx
                    if 0 <= Y < h and 0 <= X < w and on[Y, X] and d + l < D[Y, X]: D[Y, X] = d + l; heapq.heappush(q, (d + l, (Y, X)))
            m = np.clip((R - D) / (R * .38), 0, 1); m = m * m * (3 - 2 * m)
            L = c[..., :3] @ np.array([.4, .45, .15]); lo, hi = np.percentile(L[m > .3], (4, 97)); u = np.clip((L - lo) / (hi - lo), 0, 1)[..., None]
            C = [np.array(z, np.float32) for z in ((26, 40, 10), (126, 186, 40), (232, 255, 150))]
            col = np.where(u < .5, C[0] + (C[1] - C[0]) * u * 2, C[1] + (C[2] - C[1]) * (u * 2 - 1))
            O[r * h:r * h + h, k * w:k * w + w] = np.dstack([col, c[..., 3] * m])
    cells = O.reshape(5, h, n, w, 4)[..., 3].max((0, 2)); ys, xs = np.where(cells > 8); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; bw, bh = int(x1 - x0), int(y1 - y0)
    S = np.zeros((5 * bh, n * bw, 4), np.uint8)
    for r in range(5):
        for k in range(n): S[r * bh:r * bh + bh, k * bw:k * bw + bw] = O[r * h + y0:r * h + y1, k * w + x0:k * w + x1].clip(0, 255)
    Image.fromarray(S, 'RGBA').save(f'art/field/vt_{t}.webp', quality=88, method=6); V[t] = [int(x0), int(y0), bw, bh]
print('VT=' + json.dumps(V, separators=(',', ':')).replace('"', ''))
