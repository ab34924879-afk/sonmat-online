"""Campfire hearth (stone ring, burning logs, ember bed): python3 build_campfire_base.py out.png
Sculpted as a small distance field, seen from the game's camera (2:1 isometric, 30 degrees up) and shaded in flat painterly
steps with ink contours like the village art. Output: RGBA at 4x game px, 64x44 game px, ring centre at (32, 27)."""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
rng = np.random.default_rng(12)
Q, GW, GH, CX, CY = 12, 64, 44, 32, 27                     # render px per game px, size, ring centre
W, H = GW * Q, GH * Q
S3, C3 = .5, np.sqrt(.75)
norm = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True)
def noise(n, sig, seed):                                   # smooth 3-D lattice noise, sampled by world position
    return nd.gaussian_filter(np.random.default_rng(seed).random((n,) * 3), sig, mode='wrap')
NA = noise(48, 1.1, 3); NA = (NA - NA.mean()) / NA.std()
def N(p, f): return nd.map_coordinates(NA, [(p[..., k] * f) % 48 for k in range(3)], order=1, mode='grid-wrap')

STONES = []
m = 10
for k in range(m):
    a = (k + .5) / m * 2 * np.pi + rng.uniform(-.05, .05)
    r = 20 + rng.uniform(-.5, .6)
    t = np.array([-np.sin(a), 0, np.cos(a)]); o = np.array([np.cos(a), 0, np.sin(a)]); u = np.array([0, 1., 0])
    rad = np.array([rng.uniform(6.0, 6.9), rng.uniform(5.2, 6.6), rng.uniform(4.6, 5.4)])
    cuts = [(norm(np.array([rng.normal(0, .35), 1, rng.normal(.15, .25)])), rng.uniform(.62, .74))]
    for q in range(7):
        v = norm(rng.normal(size=3)); cuts.append((v, rng.uniform(.70, .84)))
    STONES.append((o * r + u * 3.2, np.stack([t, u, o]), rad, cuts, rng.uniform(.88, 1.1), rng.uniform(-1, 1)))
LOGS = []
for a, L, r in [(-2.55, 23, 2.9), (-.62, 23, 2.8), (-1.6, 24, 2.7), (.42, 22.5, 3.1), (2.72, 22, 3.1), (1.5, 18.5, 2.9)]:
    foot = np.array([np.cos(a) * 13.2, 2.6, np.sin(a) * 13.2]); top = np.array([-np.cos(a) * 2.2, 17.5 + rng.uniform(-1, 1), -np.sin(a) * 2.2])
    d = norm(top - foot); s = norm(np.cross(d, [0, 1, 0])); LOGS.append((foot, d, s, np.cross(s, d), L, r, rng.uniform(0, 40)))

def sd_stone(p, i):
    c, B, rad, cuts, _, _ = STONES[i]
    q = (p - c) @ B.T / rad
    d = np.linalg.norm(q, axis=-1) - 1
    for v, h in cuts:
        e = q @ v - h; k = .09; hh = np.clip(.5 + .5 * (e - d) / k, 0, 1); d = d * (1 - hh) + e * hh + k * hh * (1 - hh)
    return d * rad.min() * .85 + .10 * N(p, .8)
def log_uv(p, i):
    f, d, s, w, L, r, _ = LOGS[i]; q = p - f; return q @ d, q @ s, q @ w
def sd_log(p, i):
    f, d, s, w, L, r, ph = LOGS[i]; h, x, y = log_uv(p, i); an = np.arctan2(y, x)
    rr = r * (1 - .16 * np.clip(h / L, 0, 1)) + .16 * np.sin(an * 7 + ph) + .1 * np.sin(an * 12 + ph * 2 + h * .25)
    return np.maximum(np.hypot(x, y) - rr, np.maximum(-h, h - L + .8 * np.sin(an * 2 + ph))) * .8
def sd_bed(p):
    r = np.hypot(p[..., 0], p[..., 2]); return (p[..., 1] - (4.4 * np.clip(1 - (r / 17) ** 2, -.4, 1) + .55 * N(p * [1, .2, 1], .75))) * .7
NP = len(STONES) + len(LOGS) + 1
def scene(p, ids=False):
    D = [sd_stone(p, i) for i in range(len(STONES))] + [sd_log(p, i) for i in range(len(LOGS))] + [np.where(np.hypot(p[..., 0], p[..., 2]) < 18.5, sd_bed(p), 9)]
    D = np.stack(D); return (D.min(0), D.argmin(0)) if ids else D.min(0)

xs = (np.arange(W) + .5) / Q - CX; ys = (np.arange(H) + .5) / Q - CY
X, Y = np.meshgrid(xs, ys); d = np.array([0, -S3, -C3]); up = np.array([0, C3, -S3])
o = (X[..., None] * [1, 0, 0] - Y[..., None] * up - d * 45).reshape(-1, 3)
t = np.zeros(len(o)); live = np.ones(len(o), bool)
for _ in range(70):
    k = np.nonzero(live)[0]
    if not len(k): break
    s = scene(o[k] + d * t[k, None]); t[k] += s; live[k] = (s > .012) & (t[k] < 95)
p = o + d * t[:, None]; hit = (t < 95) & (p[:, 1] > -1.2); I = np.nonzero(hit)[0]; P = p[I]
_, ID = scene(P, True)
e = .06; n = norm(np.stack([scene(P + np.eye(3)[k] * e) - scene(P - np.eye(3)[k] * e) for k in range(3)], -1))
ao = np.ones(len(P))
for h, w in ((.7, .3), (1.6, .22), (3.2, .14)): ao -= w * np.clip(1 - scene(P + n * h) / h, 0, 1)
key = norm(np.array([-.62, .74, .42])); sh = np.ones(len(P)); tt = np.full(len(P), .5)
for _ in range(14):
    s = scene(P + n * .15 + key * tt[:, None]); sh = np.minimum(sh, np.clip(s * 3 / tt * 2, 0, 1)); tt += np.clip(s, .4, 3)
dif = np.clip(n @ key, 0, 1) * (.35 + .65 * sh)
fl = np.array([0, 11., 0]) - P; fd = np.linalg.norm(fl, axis=1); fire = np.clip((n * fl).sum(1) / fd, 0, 1) * np.clip(1.5 - fd / 22, 0, 1)
sky = .5 + .5 * n[:, 1]
def steps(v, k, soft=.35):                                  # painterly bands with a narrow blend
    q = v * k; f = np.floor(q); r = np.clip((q - f - .5) / soft + .5, 0, 1); return (f + r) / k
C = np.zeros((len(P), 3)); GLOW = np.zeros(len(P)); ns = len(STONES)
L = steps(np.clip(.20 + .30 * sky + .72 * dif, 0, 1.1) * np.clip(ao, .25, 1) + .035 * N(P, 1.1), 7)
def ramp(v, cs, at): return np.stack([np.interp(v, at, [c[k] for c in cs]) for k in range(3)], -1)
for i in range(ns):
    q = ID == i; pp = P[q]; tone, warm = STONES[i][4:]
    c = ramp(L[q] * tone, [(22, 19, 22), (62, 57, 58), (108, 101, 94), (156, 147, 132), (204, 194, 172)], [0, .28, .52, .78, 1.05])
    c = c * (1 + np.array([.03, 0, -.04]) * warm)
    nn = N(pp + i * 7, 1.9); c *= (1 - .13 * np.clip(nn - .3, 0, 1.4) - .07 * np.clip(N(pp + i * 3, 1.0), -1.5, 1.5))[:, None]               # pits and mottling
    cr = np.abs(N(pp + i * 5, .42)) ; c *= np.where((cr < .045) & (N(pp, .2) > 0), .62, 1)[:, None]   # hairline cracks
    ms = np.clip((.8 * N(pp + 20, .35) + .7 * N(pp + 9, 1.7) + (n[q][:, 1] - .55) - 1.05) * 3, 0, 1) * (np.hypot(pp[:, 0], pp[:, 2]) > 19)
    c = c * (1 - .7 * ms[:, None]) + .7 * ms[:, None] * ramp(L[q], [(30, 36, 16), (86, 100, 42), (142, 156, 74)], [.1, .5, 1])
    so = np.clip((18.6 - np.hypot(pp[:, 0], pp[:, 2]) + .7 * N(pp, .6)) / 2.4, 0, 1); c *= (1 - .55 * so)[:, None]    # soot on the inner face
    f = steps(fire[q], 5)[:, None]; c = c + f * np.array([150, 62, 10]) * 1.05; C[q] = c
for i in range(len(LOGS)):
    q = ID == ns + i; pp = P[q]; f, dd, s, w, LL, r, ph = LOGS[i]; h, x, y = log_uv(pp, i); an = np.arctan2(y, x)
    ends = np.abs(n[q] @ dd) > .8
    st = np.sin(an * 11 + ph + .6 * np.sin(h * .5 + ph)) + .6 * N(pp + ph, .7)
    c = ramp(np.clip(L[q] + .10 * st, 0, 1.1), [(24, 12, 9), (66, 34, 20), (112, 62, 33), (158, 96, 50), (206, 144, 82)], [0, .26, .5, .78, 1.05])
    rr = np.hypot(x, y); rg = ramp(L[q], [(80, 46, 24), (188, 136, 80), (244, 208, 146)], [.05, .5, .95]) * (1 - .3 * (np.sin(rr * 5.2) > .35))[:, None]
    c = np.where(ends[:, None], rg, c)
    ch = np.clip((h / LL - .42 + .09 * N(pp + ph, .5)) * 7, 0, 1)[:, None]
    coal = ramp(L[q], [(14, 9, 10), (44, 32, 32), (92, 76, 72)], [.05, .5, 1]); c = c * (1 - ch) + coal * ch
    ve = np.minimum(np.abs(np.sin(h * 1.25 + 1.3 * N(pp + ph, .45))), np.abs(np.sin(an * 2.5 + ph + .5 * N(pp, .5))) * 1.4)     # glowing cracks between char scales
    g = np.clip((.30 - ve) / .2, 0, 1) * ch[:, 0]
    c = c * (1 - g[:, None]) + g[:, None] * ramp(g, [(190, 40, 10), (255, 122, 24), (255, 214, 96)], [0, .6, 1])
    C[q] = c + steps(fire[q], 5)[:, None] * np.array([92, 34, 5]) * (1 - .4 * ch); GLOW[q] = g
q = ID == ns + len(LOGS); pp = P[q]; r = np.hypot(pp[:, 0], pp[:, 2])
sd = rng.uniform(-18, 18, (330, 2)); sd = sd[np.hypot(*sd.T) < 18]
D = np.hypot(pp[:, None, 0] - sd[:, 0], pp[:, None, 2] - sd[:, 1]); oD = np.sort(D, 1); id1 = D.argmin(1); gap = oD[:, 1] - oD[:, 0]
heat = np.clip(1.25 - r / 15.5 + .5 * (np.random.default_rng(5).random(len(sd))[id1] - .5), 0, 1); core = np.clip(1 - oD[:, 0] / 1.5, 0, 1)
c = ramp(heat * (.62 + .5 * core), [(30, 18, 18), (82, 26, 16), (206, 60, 14), (255, 138, 28), (255, 220, 104)], [.05, .3, .52, .78, 1.02])
C[q] = np.where((gap < .28)[:, None], np.array([54, 16, 12]) + heat[:, None] * [110, 26, 0], c) * (.55 + .45 * np.clip(ao[q] * 1.3, 0, 1))[:, None]

img = np.zeros((H * W, 4)); img[I, :3] = C; img[I, 3] = 255; img = img.reshape(H, W, 4)
idm = np.full(H * W, -1); idm[I] = ID; idm = idm.reshape(H, W); nm = np.zeros((H * W, 3)); nm[I] = n; nm = nm.reshape(H, W, 3); dep = np.full(H * W, 99.); dep[I] = t[I]; dep = dep.reshape(H, W)
# top-left rims of the stones and logs catch the light
lum = nd.gaussian_filter((nm @ np.array([-.45, .8, .1])), 2); rim = np.clip((lum - nd.shift(lum, (Q * .5, Q * .3), order=1, mode='nearest')) * 2.2 - .25, 0, .55) * (idm >= 0) * (idm < ns)
img[..., :3] += (np.array([255, 244, 218]) - img[..., :3]) * rim[..., None] * .8
# ink: heavy between objects and round the silhouette, thinner inside
def ring(mask, r): yy, xx = np.ogrid[-r:r + 1, -r:r + 1]; return nd.binary_dilation(mask, xx * xx + yy * yy <= r * r)
ed = np.zeros((H, W), bool); bed = ns + len(LOGS)
for ax in (0, 1):
    a, b = (idm[1:], idm[:-1]) if ax == 0 else (idm[:, 1:], idm[:, :-1]); da, db = (dep[1:], dep[:-1]) if ax == 0 else (dep[:, 1:], dep[:, :-1])
    k = (a != b); (ed[1:] if ax == 0 else ed[:, 1:])[k] = True
ink = nd.gaussian_filter(ring(ed, int(Q * .30)).astype(float), 1.6); sil = idm >= 0; outer = nd.gaussian_filter((ring(sil, int(Q * .55)) & ~nd.binary_erosion(sil, iterations=int(Q * .2))).astype(float), 1.6)
ik = np.clip(np.maximum(ink * .88, outer), 0, 1)[..., None]
img[..., :3] = img[..., :3] * (1 - ik) + np.array([26, 16, 14]) * ik; img[..., 3] = np.maximum(img[..., 3], np.clip(outer * 1.2, 0, 1) * 255)
im = Image.fromarray(img.clip(0, 255).astype(np.uint8), 'RGBA')
pm = np.array(im).astype(np.float32); al = pm[..., 3:] / 255; pm[..., :3] *= al
k = Q // 4; q = pm.reshape(H // k, k, W // k, k, 4).mean((1, 3)); q[..., :3] /= np.maximum(q[..., 3:] / 255, 1e-3)
Image.fromarray(q.clip(0, 255).round().astype(np.uint8), 'RGBA').save(sys.argv[1])
# front overlay: the near stones and near logs, drawn again over the foot of the flames
fr = np.zeros((H, W), bool)
for i, s in enumerate(STONES): fr |= (idm == i) if s[0][2] > 2 else False
# the near logs too: solid at the foot, burning away into the flame toward their tips
lf = np.zeros(H * W)
for i, l in enumerate(LOGS):
    if l[0][2] > 1:
        q2 = ID == ns + i; hh = log_uv(P[q2], i)[0] / l[4]; lf[I[q2]] = np.clip((.70 - hh + .07 * N(P[q2], .5)) / .05, 0, 1)
lf = nd.gaussian_filter(nd.grey_dilation(lf.reshape(H, W), size=(5, 5)), 1)
fr = nd.gaussian_filter(ring(fr, int(Q * .3)).astype(float), 1); fr = np.maximum(fr, lf); f4 = fr.reshape(H // k, k, W // k, k).mean((1, 3)); q[..., 3] *= f4
Image.fromarray(q.clip(0, 255).round().astype(np.uint8), 'RGBA').save(sys.argv[1].replace('.png', '_front.png'))
