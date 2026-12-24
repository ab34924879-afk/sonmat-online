"""견습 한손 지팡이 공격 그림: 뻗는 장면(2..5)에서 손과 수정 사이의 자루가 대기 그림보다 짧아 1배 크기에서 빈손처럼 보이는 것을 고친다.
(1) 자루 방향을 찾아 손 앞부터 수정 받침까지만 늘리고 수정은 그만큼 앞으로 옮긴다. 손, 팔, 몸, 발 자리는 그대로.
(2) 지팡이가 다른 손으로 건너뛰던 곳: 남자 동쪽 공격 1번 장면은 앞손으로 든 5번 장면으로, 여자 북서쪽은 다섯 시트 모두 북동쪽을 뒤집은 그림으로 (서기부터 공격까지 같은 손).
build_squire_staff.py 가 만든 시트를 IN_DIR 로 옮겨 두고 한 번만 돌린 뒤 build_squire_wpn2js.py 를 돌린다.   python3 tools/fix_squire_staff.py IN_DIR art/characters"""
import sys
from multiprocessing import Pool
import numpy as np
from PIL import Image
from scipy import ndimage as nd
IN, OUT = sys.argv[1:3]; C = 300; WANT = 60, 74; FAT, GAIN = 1.3, 1.5   # 손 앞에서 수정 가운데까지 (서 있을 때, 뻗을 때); 어두운 땅에 묻히지 않게 자루 굵기와 밝기
def crystal(c):
    on = (c[..., 3] > 120) & (c[..., 2] > c[..., 0] + 14) & (c[..., 2] > 135); s = nd.gaussian_filter(on.astype(float), 3.5); y, x = np.unravel_index(int(s.argmax()), s.shape)
    yy, xx = np.nonzero(on); w = (yy - y) ** 2 + (xx - x) ** 2 < 64; return xx[w].mean(), yy[w].mean()
def axis(c, x, y):
    """수정에서 손 쪽으로 가는 방향: 가운데는 자루, 양옆은 비어 있는 쪽"""
    A = c[..., 3]; g = lambda th, s, t: nd.map_coordinates(A, [y + np.sin(th) * s + np.cos(th) * t, x + np.cos(th) * s - np.sin(th) * t], order=1); s = np.arange(12, 34.); best = (-9,)
    for dx in np.arange(-5, 6, 1.):
        for th in np.radians(np.arange(10, 172, 2.)):
            f = lambda t: g(th, s, np.full_like(s, t) + dx * 0 + dx); v = f(0).mean() - .6 * (f(-11).mean() + f(11).mean()); v -= abs(dx) * 2
            if v > best[0]: best = (v, th, dx)
    th, dx = best[1:]; s = np.arange(0, 75.); T = np.arange(-16, 17.); W = np.array([(g(th, np.full_like(T, q), T + dx) > 110).sum() for q in s]); return th, dx, s, W
def mirror(a):
    """북서(3) 줄 = 북동(5) 줄을 뒤집은 것. 발 가운데가 원래 북서 줄의 자리에 오게 옮긴다"""
    foot = lambda c: (c[240:285, :, 3] * np.arange(C)).sum() / c[240:285, :, 3].sum(); K = a.shape[1] // C; o = a.copy(); q = [(a[5*C:6*C, k*C:k*C+C][:, ::-1], a[3*C:4*C, k*C:k*C+C]) for k in range(K)]
    d = int(round(np.median([foot(y) - foot(x) for x, y in q])))
    for k, (x, _) in enumerate(q): o[3*C:4*C, k*C:k*C+C] = np.roll(x, d, 1)
    print('mirror shift', d); return o
def shaft(c, k=None, edge=C - 4):
    """자루를 밝고 굵게 하고, 공격 2..5번 장면(k)이면 늘린다"""
    x, y = crystal(c); th, dx, s, W = axis(c, x, y); neck = int(np.argmax((W[12:] <= 11))) + 12; 
    skin = ((c[..., 0] > 172) & (c[..., 0] - c[..., 2] > 28) & (c[..., 0] - c[..., 2] < 125) & (c[..., 3] > 150)).astype(np.float32); T = np.arange(-4, 5.)
    K = np.array([nd.map_coordinates(skin, [y + np.sin(th) * i + np.cos(th) * (T + dx), x + np.cos(th) * i - np.sin(th) * (T + dx)], order=1).sum() for i in range(75)])
    hand = next((i for i in range(neck + 3, 72) if K[i] >= 3 and K[i+1] >= 3), 0) or next((i for i in range(neck + 3, 74) if W[i] >= 15 and W[i+1] >= 15), 40)
    E = 0 if k not in (2, 3, 4, 5) else max(0, min(40, WANT[1] - hand)) if k in (3, 4) else max(0, min(30, WANT[0] - hand)) * .8
    u = np.array([-np.cos(th), -np.sin(th)]); n = np.array([-np.sin(th), np.cos(th)])   # u: 손 → 수정
    yy, xx = np.mgrid[:C, :C]; S = (xx - x) * u[0] + (yy - y) * u[1]; t = (xx - x) * n[0] + (yy - y) * n[1] - dx; g0, h0 = -(hand - 2.), -float(neck)
    q = np.nonzero((S > h0) & (abs(t) < 30) & (c[..., 3] > 25))
    for ax, m in ((0, 1), (1, 0)):   # 칸 밖으로 나가지 않게
        lo, hi = q[m].min(), q[m].max()
        if E and u[ax] < -.05: E = min(E, (lo - 3) / -u[ax])
        if E and u[ax] > .05: E = min(E, ((edge if ax == 0 else C - 4) - hi) / u[ax])
    E = max(E, 0); mid = S < h0 + E; f = np.where(mid, g0 + (S - g0) * (h0 - g0) / (h0 + E - g0), S - E); d = f - S; fat = np.where(mid, t / FAT - t, 0) * np.clip(np.minimum(S - g0, h0 + E - S) / 4, 0, 1)
    use = (S > g0) & (abs(t) < np.where(mid, 11.5, 30)); P = np.dstack([c[..., :3] * c[..., 3:] / 255, c[..., 3]]); ys, xs = yy + d * u[1] + fat * n[1], xx + d * u[0] + fat * n[0]
    N = np.dstack([nd.map_coordinates(P[..., i], [ys, xs], order=1) for i in range(4)]); v = 1 + (GAIN - 1) * np.clip((S - g0) / 6, 0, 1) * np.clip((h0 + E + 8 - S) / 8, 0, 1); hl = np.array([1., .95, .82])
    blue = np.clip((N[..., 2] - N[..., 0]) / 20, 0, 1); N[..., :3] = np.where((use & (blue < .5) & (N[..., 0] < 172))[..., None], np.minimum(N[..., :3] * (1 + (v[..., None] - 1) * hl), N[..., 3:]), N[..., :3])
    o = np.where(use[..., None], N, np.where(((S > h0) & (abs(t) < 30))[..., None], 0, P)) if E else np.where((use & mid)[..., None], N, P)
    c[...] = np.dstack([np.clip(o[..., :3] * 255 / np.maximum(o[..., 3:], 1), 0, 255), o[..., 3]]); return neck, hand, round(float(E), 1), round(np.degrees(th))
load = lambda G, n: np.asarray(Image.open(f'{IN}/squire_{G}_staff_{n}.webp').convert('RGBA')).astype(np.float32).copy()
save = lambda a, G, n: Image.fromarray(a.round().astype(np.uint8)).save(f'{OUT}/squire_{G}_staff_{n}.webp', quality=90, method=6, alpha_quality=95)
def job(x):
    G, n = x; a = load(G, n); K = a.shape[1] // C; L = []
    if n != 'die5': L = [[shaft(a[r*C:r*C+C, k*C:k*C+C], k if n == 'attack8' else None, C - 32 if G == 'f' and r == 5 else C - 4) for k in range(K)] for r in range(8)]
    if G == 'm' and n == 'attack8': a[6*C:7*C, C:2*C] = a[6*C:7*C, 5*C:6*C]
    if G == 'f': a = mirror(a)
    save(a, G, n); return x, L
if __name__ == '__main__':
    with Pool(4) as p:
        for x, L in p.imap_unordered(job, [(G, n) for G in 'fm' for n in ('attack8', 'walk8', 'idle6', 'hit2', 'die5')]):
            print(*x); [print('  ', r, *l) for r, l in enumerate(L)]
