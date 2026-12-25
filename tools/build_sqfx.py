"""견습 기본 스킬 3종의 그림 묶음: 원본 3장 → art/field/sqfx.webp + fieldfx/squirefx2.js의 표(T) 출력

    python3 tools/build_sqfx.py <원본 폴더>          1차 그림 → art/field/sqfx.webp (비교용)
    python3 tools/build_sqfx.py <원본 폴더> 2        2차 그림 → art/field/sqfx2.webp (양손검 안쪽을 옅게, 바람과 마력탄은 second.png)

원본(strike.png, gale.png, energy.png)은 프로젝트 파일 squire-skill-v1/원본그림에 있다. 한 장은 3 x 2칸이고, 마지막 조각 칸은 낱개로 나눈다.
둘레의 옅은 알파를 걷어 내고 여백을 자른 뒤 게임 크기의 약 3배로 줄인다."""
import sys, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
D = sys.argv[1]; V2 = sys.argv[2:] == ['2']; OUT = 'art/field/sqfx2.webp' if V2 else 'art/field/sqfx.webp'
C = 512
def cut(a, lo=40, hi=225):
    a = a.astype(np.float32); a[..., 3] = np.clip((a[..., 3] - lo) / (hi - lo), 0, 1) * 255
    ys, xs = np.where(a[..., 3] > 20); return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
def small(a, w):
    q = np.dstack([a[..., :3] * a[..., 3:] / 255, a[..., 3]]).clip(0, 255).astype(np.uint8)
    p = np.array(Image.fromarray(q, 'RGBA').resize((w, max(1, round(w * a.shape[0] / a.shape[1]))), Image.LANCZOS)).astype(np.float32)
    p[..., :3] = np.minimum(255, p[..., :3] * 255 / np.maximum(p[..., 3:], 1)); return Image.fromarray(p.astype(np.uint8), 'RGBA')
def bits(b):
    """낱개 조각: 큰 것부터 여덟 개"""
    L, m = nd.label(nd.binary_dilation(b[..., 3] > 60, iterations=3)); S = nd.find_objects(L); o = []
    for j, s in enumerate(S):
        n = (L[s] == j + 1).sum()
        if n > 250: e = b[s].copy(); e[L[s] != j + 1] = 0; o.append((n, e))
    return [e for _, e in sorted(o, key=lambda q: -q[0])[:8]]
def sweep(a, lo, hi):
    """초승달의 한 장면: 위(0)에서 아래(1)까지 가운데 lo..hi만 남기고, 끊긴 끝은 바깥 날 쪽으로 뾰족하게 모은다"""
    a = a.copy(); H, W = a.shape[:2]; yy, xx = np.mgrid[0:H, 0:W]; u, v = xx / W, (yy - H / 2) / (H / 2)
    p = np.arctan2(v, u) / np.pi + .5; d = np.clip((1 - np.hypot(u, v)) / .5, 0, 1)  # 초승달을 따라 잰 자리와 바깥 날에서 안쪽까지의 깊이
    k = np.minimum(np.clip((hi - p) / .34, 0, 1) if hi < 1 else 1, np.clip((p - lo) / .34, 0, 1) if lo > 0 else 1)
    a[..., 3] *= np.clip((k - d) * 14 + (k >= 1) * 20, 0, 1) * (k > 0); return a
# 칸 순서대로 (이름, 묶음 안의 너비). None은 낱개 조각 칸
N = {'strike': [('stab', 230), ('cut', 150), ('great', 190), ('hit', 190), None, ('dirt', 220)],
     'gale': [('swirl', 170), ('wind0', 230), ('wind1', 230), 0, 0, None],
     'energy': [('bolt', 160), ('arc0', 170), ('arc1', 170), ('shatter', 200), ('cage', 110), None]}
if V2: N = {'strike': N['strike'], 'gale': [('swirl', 170), ('wind0', 230), ('wind1', 230), 0, 0, None], 'second': [('gust0', 200), ('gust1', 230), ('gust2', 110), ('bead', 110), ('pop0', 140), ('pop1', 130)]}
def soft(a, k):
    """초승달의 바깥 날은 그대로 두고 안쪽 면만 k배로 옅게"""
    a = a.copy(); H, W = a.shape[:2]; yy, xx = np.mgrid[0:H, 0:W]; d = 1 - np.hypot(xx / W, (yy - H / 2) / (H / 2))
    a[..., 3] *= 1 - (1 - k) * np.clip((d - .05) / .08, 0, 1); return a
P = []
for n, row in N.items():
    I = np.array(Image.open(f'{D}/{n}.png').convert('RGBA'))
    for i, q in enumerate(row):
        b = I[i // 3 * C:i // 3 * C + C, i % 3 * C:i % 3 * C + C]
        if n == 'gale': b = (b * np.array([.94, 1, .97, 1])).astype(np.uint8)  # 쇠빛과 갈리도록 옅은 민트로
        if q == 0: continue  # 쓰지 않는 칸
        if q and q[0] in ('cut', 'great'):  # 그어지는 두 장면, 온전한 한 장면, 걷히는 두 장면
            for j, (lo, hi) in enumerate(((0, .5), (0, .85), (0, 1), (.2, 1), (.52, 1))): P.append((q[0] + str(j), small(sweep(soft(cut(b), .77) if V2 and q[0] == 'great' else cut(b), lo, hi), q[1])))
            continue
        if q: P.append((q[0], small(cut(b), q[1]))); continue
        for j, e in enumerate(bits(b)): P.append((n[0] + str(j), small(cut(e), max(12, round(e.shape[1] * .3)))))
# 질풍의 화살이 터뜨리는 바람 칼날: 한손검 초승달을 은빛 민트로
for n, k in () if V2 else (('gale0', 'cut2'),):
    a = np.array(dict(P)[k]).astype(np.float32); y = (a[..., :3] @ [.3, .5, .2] / 255) ** .85
    lo, hi = np.array([38, 92, 88]), np.array([246, 255, 250]); a[..., :3] = lo + (hi - lo) * y[..., None]; P.append((n, Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA')))
AW = 1024; x = y = h = 0; T = {}; pos = []
for n, p in sorted(P, key=lambda q: -q[1].height):
    if x + p.width > AW: x = 0; y += h + 4; h = 0
    T[n] = [x, y, p.width, p.height]; pos.append((p, x, y)); x += p.width + 4; h = max(h, p.height)
o = Image.new('RGBA', (AW, y + h))
for p, x, y in pos: o.paste(p, (x, y))
o.save(OUT, quality=92, method=6); print(o.size); print('T=' + json.dumps(T, separators=(',', ':')).replace('"', ''))
