"""견습 모험가의 한손 지팡이 그림 (남녀 8방향). 입력: gen.py 로 그린 2400x1200 원본 (600 px 칸 4x2) RAW/squire_{m,f}_staff_{atk,walk,idle,die}_{줄}[b].png.
칸마다 300 px 로 줄이고 승인된 견습 시트의 발 자리에 맞춘다. 이름 끝 b 는 지팡이 길이를 공격 그림에 맞춰 다시 그린 것. 기존 시트는 읽기만 한다.
  python3 tools/build_squire_staff.py RAW_DIR   → art/characters/squire_{m,f}_staff_*.webp"""
import os, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image
from scipy import ndimage as nd
RAW, A, C = sys.argv[1] + '/', 'art/characters/squire_', 300
def cells(p):
    a = np.asarray(Image.open(p).convert('RGBA')).astype(np.float32); al = a[..., 3]
    # 어떤 원본은 인물 둘레에 옅은 안개가 끼어 온다: 안개보다 진한 곳만 남긴다
    haze = ((al > 90) & (al < 200)).mean() > .1; light = ((al > 8) & (al < 90)).mean() > .1; lo, hi = (205, 246) if haze else (160, 240) if light else (30, 235)
    if haze:   # 흰 안개가 짙은 두 장: 바깥에서 이어진 흰빛을 걷어내고, 경계에 섞인 흰색을 뺀다
        mn, mx = a[..., :3].min(2), a[..., :3].max(2); fog = nd.binary_propagation(al < 150, mask=(al < 215) | (mn > 178) & (mx - mn < 34) & (al < 249) & (a[..., 2] < a[..., 0] + 5))
        yy, xx = np.mgrid[:1200, :2400]; yy %= 600; xx %= 600; seed = (mn > 234) & (mx - mn < 9) & (a[..., 2] < a[..., 0] + 5) & ((yy > 330) | (yy < 235) & (xx > 330)) & nd.binary_opening(mn > 228, iterations=2); fog |= nd.binary_propagation(seed, mask=(mn > 190) & (mx - mn < 26))   # 머리카락과 다리 사이에 갇힌 흰빛
        d = nd.distance_transform_edt(~fog); w = np.where(d < 7, np.clip((mn - 95) / 150, 0, .8) * np.clip((7 - d) / 4, 0, 1) * (mx - mn < 60), 0)[..., None]
        a[..., :3] = np.clip((a[..., :3] - 250 * w) / (1 - w), 0, 255); al = np.where(fog, 0, np.maximum(al, 250 * (d > 1.5))); al = np.where(d <= 1.5, np.minimum(al, 225), al)
    k = np.clip((al - lo) / (hi - lo), 0, 1); haze = 'haze' if haze else 'light' if light else ''
    L, n = nd.label(k > .15, np.ones((3, 3))); o = []
    f = lambda x: np.asarray(Image.fromarray(x).resize((1200, 600), Image.LANCZOS)); K = np.clip(f(k), 0, 1); rgb = np.dstack([f(a[..., i] * k) for i in range(3)]) / np.maximum(K, 1e-3)[..., None]
    q = np.dstack([np.clip(rgb, 0, 255), np.where(K < .04, 0, K) * 255])
    for i in range(8):
        c = q[i//4*C:i//4*C+C, i%4*C:i%4*C+C].copy(); L, n = nd.label(c[..., 3] > 20, np.ones((3, 3))); s = np.bincount(L.ravel()); s[0] = 0
        near = nd.binary_dilation(L == s.argmax(), iterations=14); keep = [j for j in range(1, n + 1) if s[j] > .02 * s.max() or s[j] > 5 and near[L == j].any()]; c[~nd.binary_dilation(np.isin(L, keep), np.ones((3, 3)))] = 0; o.append(c)
    return o, haze
def lum(c): return c[..., :3].mean(-1) * c[..., 3] / 255
def fit(c, ref, y0=200):
    """이 장면의 신발이 승인된 시트 같은 장면의 신발에 오도록 옮길 양"""
    P = 14; N, R = lum(c)[y0:292], lum(ref)[y0:292]; NA, RA = c[y0:292, :, 3], ref[y0:292, :, 3]; best = None
    for dy in range(-P, P + 1):
        for dx in range(-P, P + 1):
            f = lambda z: np.roll(z, (dy, dx), (0, 1)); e = np.abs(f(N) - R).mean() + .3 * np.abs(f(NA) - RA).mean() + .01 * (abs(dx) + abs(dy))
            if best is None or e < best[0]: best = (e, dx, dy)
    return best[1:]
def bottom(c): return np.nonzero((c[..., 3] > 110).sum(1) > 2)[0].max()
def job(x):
    g, an, r = x; p = f'{RAW}squire_{g}_staff_{an}_{r}'; p += 'b.png' if os.path.exists(p + 'b.png') else '.png'; q, haze = cells(p)
    R = []
    for n, k in {'atk': [('attack8', 8)], 'walk': [('walk8', 8)], 'idle': [('idle6', 6), ('hit2', 2)], 'die': [('die5', 5)]}[an]:
        a = np.asarray(Image.open(f'{A}{g}_{n}_claude.webp').convert('RGBA')).astype(np.float32); R += [(n, i, a[r*C:r*C+C, i*C:i*C+C]) for i in range(k)]
    mv = [fit(q[i], R[i][2]) for i in range(len(R))]
    if an in ('atk', 'idle'):   # 서 있는 동안은 한 값으로 옮겨 몸이 떨리지 않게
        m = 6 if an == 'idle' else 8; d = tuple(int(np.median([v[j] for v in mv[:m]])) for j in (0, 1)); mv[:m] = [d] * m
    if an == 'walk': d = int(np.median([v[0] for v in mv])); mv = [(int(np.clip(v[0], d - 2, d + 2)), v[1]) for v in mv]
    out = []
    for i, (n, k, f) in enumerate(R):
        dx, dy = mv[i]; z = np.pad(q[i], ((20, 20), (20, 20), (0, 0))); z = z[20-dy:320-dy, 20-dx:320-dx]
        out.append((g, n, r, k, z.clip(0, 255).round().astype(np.uint8), max(z[0, :, 3].max(), z[-1, :, 3].max(), z[:, 0, 3].max(), z[:, -1, 3].max())))
    return x, haze, mv, out
if __name__ == '__main__':
    S = {}
    with Pool(4) as p:
        for x, haze, mv, out in p.imap_unordered(job, [(g, an, r) for g in 'mf' for an in ('atk', 'walk', 'idle', 'die') for r in range(8) if len(sys.argv) < 3 or f'{g}{an}{r}' in sys.argv[2:]]):
            print(*x, haze, mv, 'CUT' if any(o[5] > 60 for o in out) else '', flush=True)
            for g, n, r, k, z, _ in out: S.setdefault((g, n), np.zeros((8 * C, int(n[-1]) * C, 4), np.uint8))[r*C:r*C+C, k*C:k*C+C] = z
    for (g, n), s in S.items(): Image.fromarray(s).save(f'{A}{g}_staff_{n}.webp', quality=90, method=6, alpha_quality=95)
