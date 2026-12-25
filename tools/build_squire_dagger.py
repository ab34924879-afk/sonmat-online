"""B-144 견습 모험가의 단검 그림. The squire's own approved sheets with the short sword cut down to a dagger: body, pose, hands and feet are untouched,
only the blade is taken out and a dagger blade (steel with a light and a dark side, a bright edge and a dark outline) is put in at the same guard and angle.
What the sword hid is filled in from the same direction's other frames. Nothing is overwritten, the new sheets are squire_{m,f}_dagger_*.webp.
  python3 -I tools/build_squire_dagger.py   (needs numpy, scipy, opencv; check pictures go to tools/out/squire_dagger_{m,f}.jpg)
LEN = share of the blade that is left. PT overrides the blade where it is not found by its grey steel: cell px (guard x,y, tip x,y, half width) or None = no blade seen."""
import json, multiprocessing, os, sys
import numpy as np, cv2
from PIL import Image, ImageDraw
from scipy import ndimage as nd
A, C, LEN, MINL = 'art/characters/', 300, .6, 24   # MINL: swords cut off or barely seen in the source still get a dagger of this many px
SRC = {'idle6': ('idle6_claude', 6), 'walk8': ('walk8_claude', 8), 'attack8': ('attack8_claude', 8), 'hit2': ('hit2_claude', 2), 'die5': ('die5_claude', 5)}
SAME = {('m', 'attack8', 1): {2: 1}, ('m', 'attack8', 4): {4: 5}}   # the hand is cut off at the cell edge, or wholly behind the cloak at the blow: the next frame is shown
ALSO = {('m', 'attack8', 1, 1): (140, 90, 171, 82, 5)}   # the end of the old sword showing on the far side of his head
PT = {('f', 'walk8', 2, 4): (125, 175, 91, 212, 6), ('m', 'attack8', 1, 1): (122, 96, 158, 60, 5), ('m', 'attack8', 4, 1): (177, 108, 148, 84, 5), ('m', 'attack8', 2, 2): (88, 113, 118, 84, 5), ('f', 'attack8', 2, 3): (113, 152, 68, 170, 5.5), ('f', 'idle6', 6, 2): (164, 187, 194, 230, 6.5), ('f', 'attack8', 6, 0): (159, 199, 190, 245, 6.5), ('f', 'attack8', 6, 4): (190, 188, 220, 207, 6.5), ('f', 'attack8', 7, 5): (185, 201, 216, 234, 6.5), ('f', 'attack8', 7, 6): (165, 187, 202, 224, 6.5), ('f', 'attack8', 0, 3): (164, 155, 192, 170, 6.5), ('f', 'hit2', 6, 0): (165, 206, 194, 249, 6.5), ('f', 'die5', 6, 1): (162, 209, 203, 242, 6.5), ('f', 'die5', 6, 2): (166, 249, 209, 278, 6.5), ('m', 'attack8', 0, 5): (162, 185, 192, 218, 6.5), ('m', 'attack8', 2, 3): (75, 133, 22, 142, 5), ('m', 'attack8', 2, 4): (143, 192, 115, 238, 6.5), ('m', 'attack8', 3, 6): (178, 155, 196, 203, 5), ('m', 'attack8', 4, 4): None, ('m', 'attack8', 6, 2): (157, 126, 122, 98, 6.5), ('m', 'attack8', 6, 5): (185, 187, 218, 223, 6.5), ('m', 'attack8', 6, 6): (162, 184, 191, 223, 6.5), ('m', 'attack8', 7, 2): (165, 127, 141, 102, 6.5), ('m', 'die5', 6, 0): (162, 193, 200, 231, 6.5), ('m', 'die5', 6, 1): (153, 210, 181, 249, 6.5), ('m', 'die5', 7, 0): (142, 190, 169, 233, 6.5), ('f', 'idle6', 6, 0): (160, 188, 194, 230, 6.5), ('f', 'idle6', 6, 1): (161, 188, 196, 230, 6.5), ('f', 'idle6', 7, 5): (154, 197, 181, 242, 6.5), ('f', 'walk8', 2, 6): (123, 174, 99, 208, 6.5), ('f', 'walk8', 2, 7): (128, 173, 101, 207, 6.5), ('f', 'walk8', 6, 0): (162, 204, 197, 251, 6.5), ('f', 'walk8', 6, 1): (163, 209, 189, 256, 6.5), ('f', 'walk8', 7, 6): (164, 198, 191, 243, 6.5), ('f', 'attack8', 1, 3): (152, 158, 189, 170, 6.5), ('f', 'attack8', 1, 6): (126, 187, 149, 228, 6.5), ('f', 'attack8', 5, 2): (187, 123, 204, 107, 6.5), ('f', 'attack8', 6, 5): (185, 191, 220, 212, 6.5), ('f', 'attack8', 6, 6): (165, 176, 212, 199, 6.5)}
def find(a):
    """guard and tip of the drawn blade: the long, thin, bright, colourless piece; bits of it cut off by a dark line are joined on again"""
    c = a.astype(int); mx, mn = c[..., :3].max(2), c[..., :3].min(2); by, bx = np.nonzero(a[..., 3] > 140); cx, cy = np.median(bx), np.median(by)
    G = (a[..., 3] > 130) & (mx - mn < 29) & (mx > 98) & (c[..., 2] >= c[..., 0] - 25); L, n = nd.label(G, np.ones((3, 3))); best = None
    for i in range(1, n + 1):
        y, x = np.nonzero(L == i)
        if len(x) < 30 or np.percentile(mx[y, x], 75) < 150: continue
        w, v = np.linalg.eigh(np.cov(x, y)); l, wd = 4 * w[1] ** .5, 4 * w[0] ** .5
        if l < 13 or l / max(wd, 3) < 2.1 or wd > 14.5: continue
        l *= (np.percentile(mx[y, x], 75) / 200) ** 3
        if best is None or l > best[0]: best = (l, x, y, v[:, 1], w[0])
    if best is None: return None
    _, x, y, v, w0 = best; hw = max(3.6, 2.15 * w0 ** .5); p = x * v[0] + y * v[1]; m = np.median(-x * v[1] + y * v[0])
    for _ in range(3):
        for i in range(1, n + 1):
            Y, X = np.nonzero(L == i)
            if len(X) < 3 or np.percentile(mx[Y, X], 60) < 115: continue
            P = X * v[0] + Y * v[1]
            if abs(-X * v[1] + Y * v[0] - m).max() < hw + 1 and P.min() < p.max() + 9 and P.max() > p.min() - 9: p = np.r_[p, P]
    e = [(t * v[0] - m * v[1], t * v[1] + m * v[0]) for t in (p.min(), p.max())]; i = max((0, 1), key=lambda k: np.hypot(e[k][0] - cx, e[k][1] - cy)); return (*e[1 - i], *e[i], hw)
def steel(B, l, hw):
    """the dagger blade, l px long and hw px to each side, drawn at 8x and brought down: RGBA, colours multiplied by alpha"""
    gx, gy, tx, ty = B[:4]; L = np.hypot(tx - gx, ty - gy); dx, dy = (tx - gx) / L, (ty - gy) / L; Z = 8; yy, xx = (np.mgrid[:C*Z, :C*Z][:, max(0, int(gy-l-9))*Z:int(gy+l+9)*Z, max(0, int(gx-l-9))*Z:int(gx+l+9)*Z] + .5) / Z
    t = ((xx - gx) * dx + (yy - gy) * dy) / l; q = -(xx - gx) * dy + (yy - gy) * dx; q = q if dx - dy > 0 else -q   # q < 0 is the side turned to the light, up and to the left
    w = hw * np.where(t < .62, 1 - .1 * t / .62, .9 * np.sqrt(np.clip((1 - t) / .38, 0, 1)) ** 1.35); e = w - abs(q); I = (e > 0) & (t > 0) & (t < 1)
    lit = np.where(q < 0, 1., 0.); v = np.where(lit > 0, 214, 142) + 10 * np.sin(t * 17 + q * .8) + np.where(lit > 0, -14, 8) * t
    v = np.where(abs(q) < .38, np.where(t < .8, 118, v), v); v = np.where((e < 1.95) & (lit > 0), 250, v); v = np.where((e < 1.7) & (lit == 0), 186, v); v = np.where(e < .95, 50, v); v = np.where((t * l < 1.6) & (e > .95), v * .72, v)
    c = np.stack([v, v * .995, np.minimum(v * 1.0 + 3, 255), np.full_like(v, 255)], -1) * I[..., None]; h, u = I.shape; c = c.reshape(h // Z, Z, u // Z, Z, 4).mean((1, 3)) / 255
    o = np.zeros((C, C, 4)); y0, x0 = max(0, int(gy-l-9)), max(0, int(gx-l-9)); c = c[:C-y0, :C-x0]; o[y0:y0+c.shape[0], x0:x0+c.shape[1]] = c; return o
def mask(a, B):
    """the drawn blade with its outline and soft edge"""
    gx, gy, tx, ty, hw = B; L = np.hypot(tx - gx, ty - gy); dx, dy = (tx - gx) / L, (ty - gy) / L; yy, xx = np.mgrid[:C, :C]; t = (xx - gx) * dx + (yy - gy) * dy; q = -(xx - gx) * dy + (yy - gy) * dx
    c = a.astype(int); mx = c[..., :3].max(2); S = (t > 1.5) & (t < L + 6) & (abs(q) < hw + 4.5) & (a[..., 3] > 0); st = S & (mx - c[..., :3].min(2) < 32) & (mx > 98) & (c[..., 2] >= c[..., 0] - 26); K, m = nd.label(st, np.ones((3, 3)))
    for i in range(1, m + 1):
        if (K == i).sum() < 6: st[K == i] = 0
    return S & (((abs(q) < hw + .5) & (t < L)) | nd.binary_dilation(st, np.ones((3, 3)), iterations=3))
def leg(al, H):
    """a leg the blade lies across: body both above and below, along an upright line, with nothing but the sword between"""
    k = (al > .5) & ~H; o = np.zeros_like(H); yy, xx = np.nonzero(H)
    for w in range(50, 131, 10):
        dx, dy = np.cos(np.radians(w)), np.sin(np.radians(w)); hit = []
        for z in (1, -1):
            f = np.zeros(len(xx), int)   # 0 = still on the sword, 1 = body, 2 = air
            for n in range(1, 34):
                X = np.clip(np.round(xx + z * n * dx).astype(int), 0, C - 1); Y = np.clip(np.round(yy + z * n * dy).astype(int), 0, C - 1); f = np.where((f == 0) & ~H[Y, X], np.where(k[Y, X], 1, 2), f)
            hit.append(f == 1)
        o[yy, xx] |= hit[0] & hit[1]
    return o
def fill(a, H, don, far):
    """what the sword hid. Where it was open air or body goes by the nearest pixel beside the sword; the cloth is copied, patch by patch, from the other frames of the same direction (don = [(cell, its own blade mask)])"""
    pre = lambda z: np.concatenate([z[..., :3] * (z[..., 3:] / 255.), z[..., 3:] * 1.], -1).astype(np.float32); o = pre(a); R = 5; S = 9; D = []; al = a[..., 3] / 255.
    i, j = nd.distance_transform_edt(H, return_distances=False, return_indices=True); b = al[i, j] > .5; s = nd.gaussian_filter(np.where(H, (b | (leg(al, H) & far)) * 1., al), 1.6); e = np.clip((s - .5) * 3.2 + .5, 0, 1); al = np.where(H, np.where(e > .9, 1, np.where(e < .1, 0, e)), al); o[H] = 0; H0 = H; H = H & (al > 0)
    for z, m in don: D.append((pre(z), nd.binary_opening((z[..., 0] > 150) & (z[..., 0] - 48. > z[..., 2]) & (z[..., 3] > 200)) | nd.binary_dilation(m, iterations=1) if m is not None else (z[..., 0] > 150) & (z[..., 0] - 48. > z[..., 2]) & (z[..., 3] > 200)))   # no hands copied onto the legs
    while H.any():
        n = nd.uniform_filter((~H).astype(np.float32), 2 * R + 1); n[~H] = -1; n[:R] = n[-R:] = -1; n[:, :R] = n[:, -R:] = -1; y, x = np.unravel_index(np.argmax(n), n.shape)
        if n[y, x] < 0: break
        s = (slice(y - R, y + R + 1), slice(x - R, x + R + 1)); K = ~H[s]; P = o[s]; best = (1e18,)
        for z, m in D:
            y0, x0 = max(0, y - R - S), max(0, x - R - S); y1, x1 = min(C, y + R + S + 1), min(C, x + R + S + 1); W = z[y0:y1, x0:x1]; k = np.repeat(K[..., None], 4, 2).astype(np.float32)
            c = cv2.matchTemplate(W, P, cv2.TM_SQDIFF, mask=k); bad = cv2.matchTemplate(m[y0:y1, x0:x1].astype(np.float32), np.ones((2 * R + 1,) * 2, np.float32), cv2.TM_CCORR); yy, xx = np.mgrid[:c.shape[0], :c.shape[1]]
            c = c + 60 * K.sum() * np.hypot(yy + y0 + R - y, xx + x0 + R - x) + 1e12 * (bad > .5); i = np.unravel_index(np.argmin(c), c.shape)
            if c[i] < best[0]: best = (c[i], z[y0+i[0]:y0+i[0]+2*R+1, x0+i[1]:x0+i[1]+2*R+1])
        if len(best) < 2: break
        P[~K] = best[1][~K]; H[s] = False
    c = np.clip(o[..., :3] / np.maximum(o[..., 3:] / 255, 1e-3), 0, 255).astype(np.uint8); bad = H0 & (o[..., 3] < 235); known = (al > .8) & ~bad
    if (bad & (al > 0)).any(): c[bad] = cv2.inpaint(c, (~known).astype(np.uint8), 3, cv2.INPAINT_TELEA)[bad]
    c = np.where(H0[..., None], c, a[..., :3]); return np.concatenate([c, al[..., None] * 255.], -1)
def cut(a, B, don, len_=LEN, minl=MINL, maxl=34):
    M = mask(a, B); gx, gy, tx, ty, hw = B; L = np.hypot(tx - gx, ty - gy); l = np.clip(L * len_, minl, maxl); yy, xx = np.mgrid[:C, :C]; far = ((xx - gx) * (tx - gx) + (yy - gy) * (ty - gy)) / L > l - 12; n = steel(B, l, np.clip(hw, 4.3, 5.4)); g = fill(a, M, don, far) / 255; g = g.copy()
    K, m = nd.label(g[..., 3] > .02, np.ones((3, 3)))   # crumbs of the old outline left in the air
    if m > 1:
        z = np.bincount(K.ravel()); z[0] = 0
        for i in range(1, m + 1):
            if z[i] < 30: g[K == i] = 0
    g[..., :3] *= g[..., 3:]; r = n + g * (1 - n[..., 3:]); al = r[..., 3:].copy(); r[..., :3] /= np.maximum(al, 1e-3); r = (np.clip(r, 0, 1) * 255 + .5).astype(np.uint8); r[r[..., 3] < 6] = 0; return r, l
def past(B, d):
    """her sword has a guard of grey steel, which find() takes for the first part of the blade: start behind it"""
    L = np.hypot(B[2] - B[0], B[3] - B[1]); return (B[0] + (B[2] - B[0]) * d / L, B[1] + (B[3] - B[1]) * d / L, *B[2:])
def job(q):
    g, r = q; S = {n: np.asarray(Image.open(f'{A}squire_{g}_{s}.webp').convert('RGBA'))[r*C:r*C+C] for n, (s, N) in SRC.items()}; U = {}; out = {}
    for n, (s, N) in SRC.items():
        for k in range(N): c = S[n][:, k*C:k*C+C]; key = (g, n, r, k); B = PT[key] if key in PT else find(c); B = past(B, 4.5) if B and g == 'f' else B; U[n, k] = (c, B, mask(c, B) if B else None)
    for (n, k), (c, B, m) in U.items():
        if (g, n, r, k) in ALSO: m = mask(c, ALSO[g, n, r, k]); z = fill(c, m, [], np.zeros((C, C), bool)); c = np.where(m[..., None], z, c).astype(np.uint8); U[n, k] = (c, B, U[n, k][2])
    for (n, k), (c, B, m) in U.items(): out[n, k] = (*cut(c, B, [(z, w) for (a_, b_), (z, _, w) in U.items() if a_ in ('attack8', 'idle6', n)]), B) if B else (c, 0, B)
    return q, out
if __name__ == '__main__':
    os.makedirs('tools/out', exist_ok=True); TP = {}
    with multiprocessing.Pool(4) as P: Q = dict(P.map(job, [(g, r) for g in 'mf' for r in range(8)], 1))
    for g in 'mf':
        LN = []
        for n, (s, N) in SRC.items():
            o = np.zeros((8 * C, N * C, 4), np.uint8); D = Image.new('RGB', (N * C, 8 * C), (90, 110, 80)); d = ImageDraw.Draw(D)
            for r in range(8):
                for k in range(N):
                    j = SAME.get((g, n, r), {}).get(k, k); z, l, B = Q[g, r][n, j]; key = (g, n, r, k)
                    if B: LN.append((round(float(l)), *key)); h = np.hypot(B[2] - B[0], B[3] - B[1])
                    else: print('no blade', *key)
                    if B and n == 'attack8': TP[f'{g}:{r}:{k}'] = [round(float(B[0] + (B[2] - B[0]) * l / h), 1), round(float(B[1] + (B[3] - B[1]) * l / h), 1)]
                    o[r*C:r*C+C, k*C:k*C+C] = z; i = Image.fromarray(z); D.paste(i, (k*C, r*C), i); d.text((k*C+4, r*C+4), f'{r},{k}' + ('' if B else ' -'), fill='white')
            Image.fromarray(o).save(f'{A}squire_{g}_dagger_{n}.webp', quality=90, method=6, alpha_quality=95); D.save(f'tools/out/squire_dagger_{g}_{n}.jpg', quality=88)
        print('blade lengths, shortest and longest:', sorted(LN)[:14], sorted(LN)[-14:])
    json.dump(TP, open('tools/squire_dagger_tips.json', 'w'), separators=(',', ':'))   # the dagger's point in every attack frame, for build_squire_weapons.py
