"""손맛 온라인 · 영웅 체형 다듬기 (b428). Re-shapes every drawn hero sheet once, offline, at full sheet resolution.

Each frame is warped around the body's own centre line, feet fixed:
  - head and neck smaller (about 14% shorter and narrower, so the face keeps its shape),
  - shoulders, chest, waist and hips narrower (core scale 0.85 to 0.88),
  - legs longer (thighs and shins stretched 12%, boots kept),
  - arms, shield, cape and weapons outside the body core move in with the body and lose about 5% side bulk,
  - total figure height within about 1% of the old one, so the figure is not simply shrunk.
The vertical stretch is smooth, so swords and staffs stay straight. Same knots for every class, direction and animation,
so frames do not change size from one to the next. Game code, anchors, hit boxes and numbers are untouched.

usage: python3 tools/build_slim.py SRC_DIR OUT_DIR [--w 0.88] [--l 1.08] [names...]
       SRC_DIR holds the original sheets (e.g. a checkout of art/characters before b428); OUT_DIR gets the re-shaped ones.
Needs numpy, Pillow and opencv-python-headless."""
import sys, os, re, argparse
import numpy as np
from PIL import Image
import cv2

AX = [114, 113, 113, 110, 107, 102, 110, 117]  # torso x per direction row in 222 px cells (sprite/hero-sprites.js)
FOOT, BH = 202, 194  # feet line in 222 px cells, figure height
DIE_T = [1, .8, .45, .15, 0]  # death sheet: full re-shape while standing, none once lying on the ground


def smooth_knots(K, u):
    xs = np.array([k[0] for k in K]); vs = np.array([k[1] for k in K])
    u = np.clip(u, xs[0], xs[-1])
    i = np.clip(np.searchsorted(xs, u, side='right') - 1, 0, len(xs) - 2)
    t = np.clip((u - xs[i]) / (xs[i + 1] - xs[i]), 0, 1)
    t = t * t * (3 - 2 * t)
    return vs[i] + (vs[i + 1] - vs[i]) * t


def profiles(W, L):
    ls = (L - 1) / .08
    VK = [[0, 1], [.05, 1], [.1, 1 + .12 * ls], [.38, 1 + .12 * ls], [.47, 1], [.78, 1], [.83, 1 - .08 * ls], [.87, 1 - .14 * ls], [1.2, 1 - .14 * ls]]
    ws = (1 - W) / .12
    HK = [[0, .96], [.06, .95], [.2, .92], [.38, .9], [.47, .87], [.55, .85], [.66, .87], [.76, .88], [.84, .87], [.9, .86], [1.2, .86]]
    N = 2400
    us = (np.arange(N) + .5) / N * 1.2
    F = np.concatenate([[0], np.cumsum(smooth_knots(VK, us) * 1.2 / N)])
    grid = np.arange(N + 1) / N * 1.2

    def src_u(up):  # output height fraction -> source height fraction
        out = np.interp(up, F, grid)
        out = np.where(up <= 0, up, out)
        return np.where(up >= F[-1], 1.2 + (up - F[-1]), out)

    def s_at(u):
        return 1 - (1 - smooth_knots(HK, u)) * ws
    OUT = 1 - .05 * ws
    return src_u, s_at, OUT, F


def warp_cell(cell, C, row, src_u, s_at, OUT, t=1.0):
    """cell: HxWx4 float32 premultiplied. Returns the re-shaped cell."""
    d = (C - 222) / 2
    fy, ax, B = FOOT + 2 * d, AX[row] + d, BH
    a = cell[..., 3]
    y0, y1 = int(round(fy - B * .72)), int(round(fy - B * .5))
    hw = int(round(B * .16))
    xa, xb = max(0, int(round(ax - hw))), min(C, int(round(ax + hw)) + 1)
    band = a[y0:y1 + 1, xa:xb]
    m = band.sum()
    cx = (band.sum(0) * np.arange(xa, xb)).sum() / m if m > 0 else ax
    R = B * .17
    yy, xx = np.mgrid[0:C, 0:C].astype(np.float32)
    u = (fy - yy) / B
    us = src_u(u)
    ys = fy - us * B
    s = s_at(us)
    dp = xx - cx
    aa = np.abs(dp)
    sR = s * R
    xs = cx + np.sign(dp) * np.where(aa <= sR, aa / s, R + (aa - sR) / OUT)
    if t < 1:  # falling and lying frames: ease back to the drawn shape so a lying body is not squeezed shorter
        xs = xx + (xs - xx) * t; ys = yy + (ys - yy) * t
    out = cv2.remap(cell, xs.astype(np.float32), ys.astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    return np.clip(out, 0, 1), cx


def do_sheet(path, out_path, src_u, s_at, OUT, quality):
    name = os.path.basename(path)
    n = int(re.search(r'(\d)(?:_claude)?\.webp$', name).group(1))
    im = np.asarray(Image.open(path).convert('RGBA')).astype(np.float32) / 255
    C = im.shape[1] // n
    assert im.shape[0] == C * 8, (name, im.shape)
    pm = im.copy(); pm[..., :3] *= pm[..., 3:4]
    res = np.zeros_like(pm)
    for r in range(8):
        for k in range(n):
            cell = pm[r * C:(r + 1) * C, k * C:(k + 1) * C]
            t = DIE_T[k] if '_die' in name else 1.0
            res[r * C:(r + 1) * C, k * C:(k + 1) * C], _ = warp_cell(np.ascontiguousarray(cell), C, r, src_u, s_at, OUT, t)
    a = res[..., 3:4]
    rgb = np.where(a > 1e-4, res[..., :3] / np.maximum(a, 1e-4), 0)
    out = np.concatenate([np.clip(rgb, 0, 1), a], -1)
    Image.fromarray((out * 255 + .5).astype(np.uint8), 'RGBA').save(out_path, 'WEBP', quality=quality, method=6, alpha_quality=100)


# ---- b448 second pass (knights and mages only): width only, no height change ----
# Heads, height, faces, hair, feet and weapons stay as they are. Per height band: the body core is narrowed by CORE,
# the band just outside it (arms, sleeves, pauldrons, robe sides) by SIDE, and anything farther out (blades, staffs,
# shield rims) is only moved in with the body, never narrowed.
PASS2 = {
    # knight: waist 7% narrower, chest a little, shoulders and pauldrons kept, arm and leg armour about 4-5% slimmer
    'knight': dict(R=.15, R2=.33,
                   CORE=[[0, 1], [.05, .97], [.2, .96], [.36, .955], [.46, .94], [.54, .93], [.63, .955], [.72, 1], [.86, 1], [1.2, 1]],
                   SIDE=[[0, 1], [.05, .97], [.2, .955], [.38, .955], [.5, .95], [.64, .955], [.72, 1], [1.2, 1]]),
    # mage: robe sides and sleeves about 7% narrower, waist a little more (shaped, not skin-tight), hem length and trims kept
    'mage': dict(R=.17, R2=.36,
                 CORE=[[0, 1], [.04, .95], [.15, .935], [.32, .935], [.45, .925], [.54, .915], [.63, .95], [.72, .99], [.8, 1], [1.2, 1]],
                 SIDE=[[0, 1], [.04, .95], [.15, .93], [.32, .93], [.45, .925], [.56, .925], [.66, .95], [.74, 1], [1.2, 1]]),
}


def warp_pass2(cell, C, row, P, t=1.0):
    d = (C - 222) / 2
    fy, ax, B = FOOT + 2 * d, AX[row] + d, BH
    a = cell[..., 3]
    y0, y1 = int(round(fy - B * .72)), int(round(fy - B * .5))
    hw = int(round(B * .16))
    xa, xb = max(0, int(round(ax - hw))), min(C, int(round(ax + hw)) + 1)
    band = a[y0:y1 + 1, xa:xb]
    m = band.sum()
    cx = (band.sum(0) * np.arange(xa, xb)).sum() / m if m > 0 else ax
    R, R2 = B * P['R'], B * P['R2']
    yy, xx = np.mgrid[0:C, 0:C].astype(np.float32)
    u = (fy - yy) / B
    s = smooth_knots(P['CORE'], u); o = smooth_knots(P['SIDE'], u)
    dp = xx - cx; aa = np.abs(dp)
    sR = s * R; e2 = sR + o * (R2 - R)  # where the side band ends after narrowing
    src = np.where(aa <= sR, aa / s, np.where(aa <= e2, R + (aa - sR) / o, R2 + (aa - e2)))
    xs = cx + np.sign(dp) * src
    if t < 1:
        xs = xx + (xs - xx) * t
    out = cv2.remap(cell, xs.astype(np.float32), yy, cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    return np.clip(out, 0, 1)


def do_sheet2(path, out_path, quality):
    name = os.path.basename(path)
    P = PASS2[name.split('_')[0]]
    n = int(re.search(r'(\d)(?:_claude)?\.webp$', name).group(1))
    im = np.asarray(Image.open(path).convert('RGBA')).astype(np.float32) / 255
    C = im.shape[1] // n
    pm = im.copy(); pm[..., :3] *= pm[..., 3:4]
    res = np.zeros_like(pm)
    for r in range(8):
        for k in range(n):
            # width-only pass: the same strength on every frame, death included, so no frame mixes old and new widths
            t = 1.0
            res[r * C:(r + 1) * C, k * C:(k + 1) * C] = warp_pass2(np.ascontiguousarray(pm[r * C:(r + 1) * C, k * C:(k + 1) * C]), C, r, P, t)
    a = res[..., 3:4]
    rgb = np.where(a > 1e-4, res[..., :3] / np.maximum(a, 1e-4), 0)
    out = np.concatenate([np.clip(rgb, 0, 1), a], -1)
    Image.fromarray((out * 255 + .5).astype(np.uint8), 'RGBA').save(out_path, 'WEBP', quality=quality, method=6, alpha_quality=100)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('src'); ap.add_argument('out')
    ap.add_argument('--w', type=float, default=.88); ap.add_argument('--l', type=float, default=1.08)
    ap.add_argument('--q', type=int, default=88)
    ap.add_argument('--pass2', action='store_true', help='b448 width-only pass for knight and mage sheets that already had the b438 pass')
    ap.add_argument('names', nargs='*')
    a = ap.parse_args()
    if a.pass2:
        os.makedirs(a.out, exist_ok=True)
        names = a.names or sorted(f for f in os.listdir(a.src) if f.endswith('.webp') and f.split('_')[0] in PASS2)
        for f in names:
            do_sheet2(os.path.join(a.src, f), os.path.join(a.out, f), a.q); print('ok', f)
        return
    src_u, s_at, OUT, F = profiles(a.w, a.l)
    print('height kept: %.3f' % float(np.interp(1, np.arange(len(F)) / (len(F) - 1) * 1.2, F)))
    os.makedirs(a.out, exist_ok=True)
    names = a.names or sorted(f for f in os.listdir(a.src) if f.endswith('.webp'))
    for f in names:
        do_sheet(os.path.join(a.src, f), os.path.join(a.out, f), src_u, s_at, OUT, a.q)
        print('ok', f)


if __name__ == '__main__':
    main()
