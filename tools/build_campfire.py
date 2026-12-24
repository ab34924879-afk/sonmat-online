"""Village campfire atlas: python3 tools/build_campfire.py raw_hearth.png raw_flame.png art/field/campfire.webp
raw_hearth.png: painted unlit hearth on transparency. raw_flame.png: 8 painted flames (4x2) on black.
Output, 4 px per game px: 48 looping flame frames (12x4 cells of 32x46 game px), then a row with the hearth on its scorched ground,
and the same hearth fading in toward the front, laid over the flame's foot (64x40 game px each).
The painted flames climb, bend with rising noise and hand over to one another at a different moment in every part of the fire,
so no two tongues grow or shrink together."""
import sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
S, F, FW, FH, COLS, BW, BH = 4, 48, 32, 46, 12, 64, 40
RING, CX, CY = 38.5, 32, 22                                    # ring width, ring centre in the hearth cell (game px)
raw_h, raw_f, out = sys.argv[1:4]
lat = lambda seed, ny, nx: np.random.default_rng(seed).uniform(-1, 1, (ny, nx))
smp = lambda L, u, v: nd.map_coordinates(L, [v % L.shape[0], u % L.shape[1]], order=3, mode='grid-wrap')

# ---- hearth ----
h = Image.open(raw_h).convert('RGBA'); x0, y0, x1, y1 = h.getchannel('A').point(lambda v: 255 * (v > 128)).getbbox()
k = RING * S / (x1 - x0); P = np.array(h).astype(np.float32); P[..., :3] *= P[..., 3:] / 255
sm = Image.fromarray(P.clip(0, 255).astype(np.uint8), 'RGBA').resize((round(h.width * k), round(h.height * k)), Image.LANCZOS)
ox, oy = round(CX * S - (x0 + x1) / 2 * k), round(CY * S - (y0 + (y1 - y0) * .585) * k)
cell = Image.new('RGBA', (BW * S, BH * S)); cell.paste(sm, (ox, oy)); H = np.array(cell).astype(np.float32)
al = H[..., 3:] / 255; rgb = H[..., :3] / np.maximum(al, 1e-3)
u8 = Image.fromarray(rgb.clip(0, 255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(2.0, 30, 2)); rgb = np.array(u8).astype(np.float32)
rgb = ((rgb / 255 - .40) * 1.22 + .46).clip(0, 1) * 255
yy, xx = np.mgrid[0:BH * S, 0:BW * S] / S; gx, gy = (xx - CX), (yy - CY - 1) * 2
an, r = np.arctan2(gy, gx), np.hypot(gx, gy); A = lat(3, 24, 24); B = lat(5, 64, 64)
edge = 26 + 2.6 * smp(A, an / (2 * np.pi) * 24, r * 0 + 3) + 1.6 * smp(B, gx / 2.6, gy / 2.6)                       # torn soot edge
soot = np.clip((edge - r) / 8, 0, 1) * (.50 + .10 * smp(B, gx / 1.5 + 9, gy / 1.5))
solid = nd.gaussian_filter((al[..., 0] > .5).astype(np.float32), 1.0 * S / 2)
cont = np.clip(np.maximum(nd.shift(solid, (1.0 * S, .8 * S), order=1), nd.gaussian_filter(solid, S * .5)), 0, 1) * .62    # stones press on the ground
ga = np.clip(1 - (1 - soot) * (1 - cont), 0, .82); gc = np.zeros((BH * S, BW * S, 3)) + [22, 16, 12]
rng = np.random.default_rng(7); ash = np.zeros((BH * S, BW * S), np.float32)
for _ in range(90):                                                                                       # ash flecks blown out of the ring
    a, d = rng.uniform(0, 2 * np.pi), rng.uniform(18, 27); px, py = CX + np.cos(a) * d, CY + 1 + np.sin(a) * d / 2; w = rng.uniform(.35, .8)
    ash = np.maximum(ash, np.clip(1.4 - np.hypot((xx - px) / w, (yy - py) / w * 1.7), 0, 1) * rng.uniform(.3, .75))
gc = gc * (1 - ash[..., None]) + np.array([158, 150, 140]) * ash[..., None]; ga = np.maximum(ga, ash)
oa = al[..., 0] + ga * (1 - al[..., 0]); oc = (rgb * al + gc * (ga * (1 - al[..., 0]))[..., None]) / np.maximum(oa, 1e-3)[..., None]
base = np.dstack([oc, oa * 255]).clip(0, 255).round().astype(np.uint8)
fr = np.dstack([rgb, 255 * al[..., 0] * np.clip((yy - (CY - 4.5) + 1.3 * smp(B, xx / 2, yy / 2)) / 5, 0, 1)]).clip(0, 255).round().astype(np.uint8)

# ---- flames ----
R = np.array(Image.open(raw_f).convert('RGB')).astype(np.float32); ch, cw = R.shape[0] // 2, R.shape[1] // 4
T = []; W, HH = FW * S, FH * S; hot = R.max(2) > 60
for i in range(8):
    c = R[i // 4 * ch:(i // 4 + 1) * ch, i % 4 * cw:(i % 4 + 1) * cw]; m = c.max(2) > 60; ys, xs = np.nonzero(m)
    foot = ys.max(); low = xs[ys > foot - 60]; T.append((c, (low.min() + low.max()) / 2, foot))
SC, SY = 19.5 * S / 250., 23.5 * S / 250.                    # painted flame foot (about 250 raw px) -> 19.5 game px
X, Y = np.meshgrid((np.arange(W) + .5) / S - FW / 2, FH - 3 - (np.arange(HH) + .5) / S)
N1, N2, N3 = lat(11, 8, 16), lat(12, 18, 16), lat(13, 6, 16)
frames = []
for f in range(F):
    t = f / F; up = np.clip(Y / 36, 0, 1.2)
    dx = 3.4 * smp(N1, X / 15 + 2, Y / 14 - t * 8) * up + 1.5 * smp(N2, X / 6 + 5, Y / 7 - t * 18) * up ** .7
    tall = 1 + .10 * smp(N3, X / 9 + 4, t * 6 + 0 * X)                                                     # every column breathes on its own
    acc = np.zeros((HH, W, 3), np.float32)
    ph = t * 8 + .55 * smp(N3, X / 7 + 9, t * 6 + 2 + 0 * X) - .22 * up                                      # hand-over time differs across the fire
    for i in range(8):
        d = (ph - i + 4) % 8 - 4; w = np.clip((.98 - np.abs(d)) / .62, 0, 1); w = w * w * (3 - 2 * w)
        if w.max() <= 0: continue
        c, fx, fy = T[i]; grow = (.94 + .13 * d) * tall                                                   # a tongue keeps climbing through its life
        sx = fx + (X + dx) * S / SC; sy = fy - Y / grow * S / SY
        ds = np.stack([nd.map_coordinates(nd.gaussian_filter(c[..., q], .8), [sy, sx], order=1, cval=0) for q in range(3)], -1)
        acc = np.maximum(acc, ds * w[..., None])
    acc /= 255; a = acc.max(2); alpha = np.clip((a - .10) / .62, 0, 1) ** .85
    col = acc / np.maximum(a, 1e-3)[..., None]; col = col * np.clip(.62 + .55 * a, 0, 1)[..., None]
    col = col + np.clip(a - .8, 0, 1)[..., None] * [.0, .25, .45]
    g = np.clip(np.minimum((X + FW / 2) / 1.5, np.minimum((FW / 2 - X) / 1.5, (Y.max() - Y) / 2)), 0, 1)      # nothing touches a cell border
    frames.append(np.dstack([col * 255, alpha * g * 255]).clip(0, 255).round().astype(np.uint8))
rows = F // COLS; atlas = Image.new('RGBA', (COLS * W, rows * HH + BH * S))
for f, a in enumerate(frames): atlas.paste(Image.fromarray(a, 'RGBA'), (f % COLS * W, f // COLS * HH))
atlas.paste(Image.fromarray(base, 'RGBA'), (0, rows * HH)); atlas.paste(Image.fromarray(fr, 'RGBA'), (BW * S, rows * HH))
atlas.save(out, 'WEBP', quality=88, method=6)
import os; print(atlas.size, os.path.getsize(out))
