"""골렘이 던지는 바위 여섯 가지 (B-136): 깎인 면을 직접 계산해 그린다 → art/field/mg_rock.webp

    python3 tools/build_mobrock.py [출력 파일]

칸 순서(각 96x96, 가로 여섯): 화강암, 사암, 용암, 흑요석, 룬 돌, 강철 광석. 세로 두 줄은 모양이 다른 바위."""
import sys
import numpy as np
from PIL import Image
S, K = 96, 4; N = S * K
yy, xx = np.mgrid[0:N, 0:N]; X = (xx + .5 - N / 2) / (N * .37); Y = (yy + .5 - N / 2) / (N * .37)
L = np.array([-.55, -.68, .5]); L /= np.linalg.norm(L)
def noise(rng, f, o=4):
    # 여러 굵기를 겹친 무늬
    a = np.zeros((N, N)); w = 1
    for i in range(o):
        n = max(2, int(f * 2 ** i)); g = Image.fromarray(rng.random((n, n)).astype(np.float32)).resize((N, N), Image.BICUBIC); a += w * (np.array(g) - .5); w *= .55
    return a
def rock(seed, dark, mid, lite, vein=None, vw=.035, spot=None, gloss=0):
    r = np.random.default_rng(seed); n = r.normal(size=(26, 3)); n /= np.linalg.norm(n, axis=1)[:, None]; d = r.uniform(.72, .95, 26); wob = noise(r, 7) * .05
    top = np.full((N, N), 9.); two = top.copy(); bot = np.full((N, N), -9.); idx = np.zeros((N, N), int)
    for i in range(26):
        z = (d[i] + wob - n[i, 0] * X - n[i, 1] * Y) / (n[i, 2] if abs(n[i, 2]) > .02 else .02)
        if n[i, 2] > .02: m = z < top; two = np.where(m, top, np.minimum(two, z)); idx = np.where(m, i, idx); top = np.where(m, z, top)
        elif n[i, 2] < -.02: bot = np.maximum(bot, z)
    mask = top > bot; sh = np.clip(n[idx] @ L, 0, 1) ** .9; g = noise(r, 9, 5); sh = np.clip(.12 + .86 * sh + g * .30, 0, 1)
    edge = np.exp(-(two - top) / .035); sh = np.clip(sh + edge * .22 * (sh > .35), 0, 1)
    c = np.stack([np.interp(sh, [0, .5, 1], [dark[k], mid[k], lite[k]]) for k in range(3)], -1)
    if spot is not None: m = np.clip((noise(r, 4) - .16) * 7, 0, .85)[..., None]; c = c * (1 - m) + np.array(spot) * (.45 + .8 * sh[..., None]) * m
    if gloss: c += (np.clip(n[idx] @ L, 0, 1) ** 9 * gloss)[..., None]
    if vein is not None:
        v = np.abs(noise(r, 3.2, 3)); a = np.clip(1.4 - v / vw, 0, 1)[..., None]; h = np.clip(1 - v / (vw * .45), 0, 1)[..., None]; c = c * (1 - a) + np.array(vein) * a; c += h * 80
    # 어두운 테두리: 밝은 땅에서도 어두운 땅에서도 윤곽이 남는다
    e = mask.copy()
    for s in range(5): e &= np.roll(e, 1, 0) & np.roll(e, -1, 0) & np.roll(e, 1, 1) & np.roll(e, -1, 1)
    c[~e] = np.array(dark) * .45; o = np.dstack([np.clip(c, 0, 255), mask * 255.]).astype(np.uint8)
    return Image.fromarray(o, 'RGBA').convert('RGBa').resize((S, S), Image.LANCZOS).convert('RGBA')
KIND = [dict(dark=(38, 38, 42), mid=(116, 114, 112), lite=(172, 168, 158), spot=(84, 98, 54)), dict(dark=(46, 36, 28), mid=(124, 104, 80), lite=(192, 172, 138)),
        dict(dark=(20, 14, 14), mid=(70, 54, 50), lite=(140, 112, 100), vein=(248, 112, 24), vw=.05), dict(dark=(12, 10, 18), mid=(48, 42, 62), lite=(112, 102, 142), vein=(150, 92, 226), vw=.028, gloss=60),
        dict(dark=(22, 28, 42), mid=(82, 96, 120), lite=(138, 156, 180), vein=(110, 196, 246), vw=.026), dict(dark=(28, 28, 32), mid=(92, 92, 98), lite=(164, 166, 172), spot=(150, 82, 44), gloss=30)]
W = Image.new('RGBA', (S * 6, S * 2))
for i, k in enumerate(KIND):
    for j in (0, 1): W.paste(rock(40 + i * 7 + j * 3, **k), (i * S, j * S))
W.save(sys.argv[1] if len(sys.argv) > 1 else 'art/field/mg_rock.webp', quality=90, method=4)
