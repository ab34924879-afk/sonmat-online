"""Painted village garden beds (b493): python3 -I tools/build_garden.py raw_dir out.webp out_meta.json
raw_dir holds gpt-image-2 sheets painted on flat magenta (#FF00FF), three props per sheet, left to right:
  beds1.png: flower bed 2x1 (stone), lavender bed 2x1 (stone), vegetable plot 3x2 (wattle)
  beds2.png: flower bed 2x2 (stone), lavender bed 2x2 (stone), flower bed 2x1 (wooden planks)
Each prop is keyed, then fitted onto its exact isometric footprint (2:1, 64x32 tiles) with a transform that keeps
verticals vertical: the lowest left, lowest right and bottom corners of the painted base land on the footprint corners.
Frames are stored at 2x (the game's offscreen scale). Anchor = the footprint's back corner (tile x=0,y=0)."""
import sys, json
import numpy as np
from PIL import Image
from scipy import ndimage

S2 = 2
PROPS = [('beds1.png', [('bed_flower_21', 2, 1), ('bed_lav_21', 2, 1), ('plot_32', 3, 2)]),
         ('beds2.png', [('bed_flower_22', 2, 2), ('bed_lav_22', 2, 2), ('bed_wood_21', 2, 1)])]

def key(path):
    a = np.array(Image.open(path).convert('RGB')).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = np.minimum(r, b) - g                         # magenta excess
    alpha = np.clip((190 - m) / 110.0, 0, 1)
    spill = (m > 30) & (alpha < 1)                    # pull magenta out of soft edges
    k = np.minimum(r, b) - np.maximum(g, 0)
    r2 = np.where(spill, r - k * (1 - alpha) * .9, r); b2 = np.where(spill, b - k * (1 - alpha) * .9, b)
    out = np.dstack([r2, g, b2, alpha * 255]).clip(0, 255).astype(np.uint8)
    msk = out[..., 3] > 24
    lab, n = ndimage.label(msk)
    if n:
        sz = ndimage.sum(msk, lab, range(1, n + 1))
        out[np.isin(lab, np.nonzero(sz < 400)[0] + 1), 3] = 0
    return out

def split(rgba, n):
    al = rgba[..., 3] > 24
    cols = al.any(0)
    runs, x = [], 0
    W = len(cols)
    while x < W:
        if cols[x]:
            s = x
            while x < W and cols[x]: x += 1
            runs.append([s, x])
        else: x += 1
    while len(runs) > n:                               # merge the closest gap
        gi = min(range(len(runs) - 1), key=lambda i: runs[i + 1][0] - runs[i][1])
        runs[gi] = [runs[gi][0], runs[gi + 1][1]]; del runs[gi + 1]
    out = []
    for s, e in runs:
        sub = rgba[:, s:e]
        rows = (sub[..., 3] > 24).any(1)
        y0, y1 = np.argmax(rows), len(rows) - np.argmax(rows[::-1])
        out.append(sub[y0:y1])
    return out

def fit(sub, w, h):
    al = sub[..., 3] > 128
    H, W = al.shape
    ys, xs = np.nonzero(al)
    xl, xr = xs.min(), xs.max()
    yl = ys[xs <= xl + 2].max(); yr = ys[xs >= xr - 2].max()      # lowest pixel at the far left / right
    yb = ys.max(); xb = int(np.median(xs[ys >= yb - 2]))         # bottom corner
    iso = lambda x, y: ((x - y) * 32 * S2, (x + y) * 16 * S2)
    src = np.array([[xl, yl], [xb, yb], [xr, yr]], float)
    dst = np.array([iso(0, h), iso(w, h), iso(w, 0)], float)
    A = np.c_[src[:, 0], np.ones(3)]
    sx, tx = np.linalg.lstsq(A, dst[:, 0], rcond=None)[0]
    sy, k, ty = np.linalg.solve(np.c_[src[:, 1], src[:, 0], np.ones(3)], dst[:, 1])
    # output box: all source corners mapped
    corners = np.array([[0, 0], [W, 0], [0, H], [W, H]], float)
    X = corners[:, 0] * sx + tx; Y = corners[:, 1] * sy + corners[:, 0] * k + ty
    ox, oy = np.floor(X.min()) - 2, np.floor(Y.min()) - 2
    ow, oh = int(np.ceil(X.max() - ox)) + 2, int(np.ceil(Y.max() - oy)) + 2
    # inverse map: out (u,v) -> src: x=(u+ox-tx)/sx, y=(v+oy-ty-k*x)/sy
    # PIL affine wants src = a*u+b*v+c, d*u+e*v+f ; supersample 2x then shrink for clean edges
    ss = 2
    a_ = 1 / sx / ss; c_ = (ox - tx) / sx
    d_ = -k / sx / sy / ss; e_ = 1 / sy / ss; f_ = (oy - ty - k * (ox - tx) / sx) / sy
    img = Image.fromarray(sub, 'RGBA')
    big = img.transform((ow * ss, oh * ss), Image.AFFINE, (a_, 0, c_, d_, e_, f_), resample=Image.BICUBIC)
    outi = big.resize((ow, oh), Image.LANCZOS)
    return outi, (-ox, -oy)

def main(raw, outp, metap):
    frames, meta, x = [], {}, 0
    for fn, props in PROPS:
        subs = split(key(raw + '/' + fn), len(props))
        for sub, (name, w, h) in zip(subs, props):
            im, (ax, ay) = fit(sub, w, h)
            frames.append(im); meta[name] = [x, 0, im.width, im.height, round(ax, 1), round(ay, 1), w, h]; x += im.width + 2
    sheet = Image.new('RGBA', (x, max(f.height for f in frames)))
    for f, (name, v) in zip(frames, meta.items()): sheet.paste(f, (v[0], 0))
    sheet.save(outp, 'WEBP', quality=92, method=6)
    json.dump(meta, open(metap, 'w'))
    print(meta)

if __name__ == '__main__': main(*sys.argv[1:4])
