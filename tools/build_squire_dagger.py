"""B-141 견습 모험가의 단검 그림. The squire's own approved sheets with the short sword cut down to a dagger: body, pose, hands and feet are untouched,
only the blade is drawn in towards the guard. Nothing is overwritten, the new sheets are squire_{m,f}_dagger_*.webp.
  python3 -I tools/build_squire_dagger.py   (needs numpy, scipy, opencv; check pictures go to tools/out/squire_dagger_{m,f}.jpg)
LEN = share of the blade that is left. PT overrides the blade where it is not found by its grey steel: cell px (guard x,y, tip x,y, half width) or None = no blade seen."""
import json, os, sys
import numpy as np, cv2
from PIL import Image, ImageDraw
from scipy import ndimage as nd
A, C, LEN, WID = 'art/characters/', 300, .6, .92
SRC = {'idle6': ('idle6_claude', 6), 'walk8': ('walk8_claude', 8), 'attack8': ('attack8_claude', 8), 'hit2': ('hit2_claude', 2), 'die5': ('die5_claude', 5)}
PT = {('f', 'idle6', 6, 2): (164, 187, 194, 230, 6.5), ('f', 'attack8', 6, 0): (159, 199, 190, 245, 6.5), ('f', 'attack8', 6, 4): (190, 188, 220, 207, 6.5), ('f', 'attack8', 7, 5): (185, 201, 216, 234, 6.5), ('f', 'attack8', 7, 6): (165, 187, 202, 224, 6.5), ('f', 'attack8', 0, 3): (164, 155, 192, 170, 6.5), ('f', 'hit2', 6, 0): (165, 206, 194, 249, 6.5), ('f', 'die5', 6, 1): (162, 209, 203, 242, 6.5), ('f', 'die5', 6, 2): (166, 249, 209, 278, 6.5), ('m', 'attack8', 0, 5): (162, 185, 192, 218, 6.5), ('m', 'attack8', 2, 3): None, ('m', 'attack8', 2, 4): (143, 192, 115, 238, 6.5), ('m', 'attack8', 3, 6): None, ('m', 'attack8', 4, 4): None, ('m', 'attack8', 6, 2): (157, 126, 122, 98, 6.5), ('m', 'attack8', 6, 5): (185, 187, 218, 223, 6.5), ('m', 'attack8', 6, 6): (162, 184, 191, 223, 6.5), ('m', 'attack8', 7, 2): (165, 127, 141, 102, 6.5), ('m', 'die5', 6, 0): (162, 193, 200, 231, 6.5), ('m', 'die5', 6, 1): (153, 210, 181, 249, 6.5), ('m', 'die5', 7, 0): (142, 190, 169, 233, 6.5), ('f', 'idle6', 6, 0): (160, 188, 194, 230, 6.5), ('f', 'idle6', 6, 1): (161, 188, 196, 230, 6.5), ('f', 'idle6', 7, 5): (154, 197, 181, 242, 6.5), ('f', 'walk8', 2, 6): (123, 174, 99, 208, 6.5), ('f', 'walk8', 2, 7): (128, 173, 101, 207, 6.5), ('f', 'walk8', 6, 0): (162, 204, 197, 251, 6.5), ('f', 'walk8', 6, 1): (163, 209, 189, 256, 6.5), ('f', 'walk8', 7, 6): (164, 198, 191, 243, 6.5), ('f', 'attack8', 1, 3): (152, 158, 189, 170, 6.5), ('f', 'attack8', 1, 6): (126, 187, 149, 228, 6.5), ('f', 'attack8', 5, 2): (187, 123, 204, 107, 6.5), ('f', 'attack8', 6, 5): (185, 191, 220, 212, 6.5), ('f', 'attack8', 6, 6): (167, 177, 206, 196, 6.5)}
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
def cut(a, B):
    gx, gy, tx, ty, hw = B; L = np.hypot(tx - gx, ty - gy); dx, dy = (tx - gx) / L, (ty - gy) / L; yy, xx = np.mgrid[:C, :C]
    t = (xx - gx) * dx + (yy - gy) * dy; q = -(xx - gx) * dy + (yy - gy) * dx; c = a.astype(int); sp = c[..., :3].max(2) - c[..., :3].min(2)
    S = (t > 1) & (t < L + 4) & (abs(q) < hw + 2.5) & (a[..., 3] > 0); st = S & (abs(q) < hw + 1) & (sp < 32) & (c[..., :3].max(2) > 98) & (c[..., 2] >= c[..., 0] - 26)
    K, m = nd.label(st, np.ones((3, 3)))   # only real pieces of steel, not the odd grey dot of the clothes beside it
    for i in range(1, m + 1):
        if (K == i).sum() < 6: st[K == i] = 0
    M = S & (nd.binary_dilation(st, nd.generate_binary_structure(2, 2), iterations=2) | nd.binary_closing(st, iterations=3))
    rest = (a[..., 3] > 120) & ~M; pad = np.pad(rest, 30); body = (nd.binary_closing(pad, nd.iterate_structure(nd.generate_binary_structure(2, 1), 14)) | nd.binary_dilation(pad, iterations=3))[30:-30, 30:-30] & M & (t > L * LEN * .8)
    K, m = nd.label(body | rest); body &= K == np.argmax(np.bincount(K.ravel())[1:]) + 1
    o = a.copy(); o[M] = 0
    if body.any():
        bg = a[..., :3].copy(); k = nd.binary_dilation(M, iterations=1).astype(np.uint8); k[~(rest | M)] = 1; f = cv2.inpaint(bg, k, 4, cv2.INPAINT_TELEA); o[body, :3] = f[body]; o[body, 3] = 255
    b = a.astype(np.float32) / 255; b[~M] = 0; b[..., :3] *= b[..., 3:]
    # where the pixel of the new blade comes from in the old one
    t2 = np.where(t > 0, t / LEN, t); q2 = q / WID; mx = (gx + t2 * dx - q2 * dy).astype(np.float32); my = (gy + t2 * dy + q2 * dx).astype(np.float32)
    s = nd.uniform_filter(b, (1, 1, 1)); n = np.zeros_like(b)
    for u in (-.25, .25):
        for w in (-.25, .25): n += cv2.remap(s, mx + np.float32((u * dx) / LEN - w * dy), my + np.float32((u * dy) / LEN + w * dx), cv2.INTER_LINEAR) / 4
    g = o.astype(np.float32) / 255; g[..., :3] *= g[..., 3:]; r = n + g * (1 - n[..., 3:]); al = r[..., 3:]; r[..., :3] /= np.maximum(al, 1e-3); r = (np.clip(r, 0, 1) * 255 + .5).astype(np.uint8); r[r[..., 3] < 6] = 0; return r
if __name__ == '__main__':
    os.makedirs('tools/out', exist_ok=True); TP = {}
    for g in 'mf':
        LN = []
        for n, (s, N) in SRC.items():
            im = Image.open(f'{A}squire_{g}_{s}.webp').convert('RGBA'); a = np.asarray(im); o = np.zeros_like(a); D = Image.new('RGB', (N * C, 8 * C), (90, 110, 80)); d = ImageDraw.Draw(D)
            for r in range(8):
                for k in range(N):
                    c = a[r*C:r*C+C, k*C:k*C+C]; key = (g, n, r, k); B = PT[key] if key in PT else find(c); z = cut(c, B) if B else c
                    if B and n == 'attack8': TP[f'{g}:{r}:{k}'] = [round(float(B[0] + (B[2] - B[0]) * LEN), 1), round(float(B[1] + (B[3] - B[1]) * LEN), 1)]
                    if B: LN.append((round(float(np.hypot(B[2]-B[0], B[3]-B[1]))), *key))
                    if not B and key not in PT: print('no blade', *key)
                    o[r*C:r*C+C, k*C:k*C+C] = z; i = Image.fromarray(z); D.paste(i, (k*C, r*C), i); d.text((k*C+4, r*C+4), f'{r},{k}' + ('' if B else ' -'), fill='white')
            Image.fromarray(o).save(f'{A}squire_{g}_dagger_{n}.webp', quality=90, method=6, alpha_quality=95); D.save(f'tools/out/squire_dagger_{g}_{n}.jpg', quality=88)
        print('blade lengths, shortest and longest:', sorted(LN)[:14], sorted(LN)[-14:])
    json.dump(TP, open('tools/squire_dagger_tips.json', 'w'), separators=(',', ':'))   # the dagger's point in every attack frame, for build_squire_weapons.py
