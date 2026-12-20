"""b408 calm walk: measure every drawn walk sheet and write the per-frame fixes into sprite/walkcalm.js.

For each direction row the head top and head line are measured per frame. The fix puts them on one smooth curve:
the average, plus a softened rise-and-fall twice per stride (40%) and a softened sway once per stride (45%);
the frame-to-frame wobble of hand-drawn frames is dropped. Each frame gets a height scale about the feet (s)
and a sideways shift in sheet pixels (dx). Run from the repository root: python3 tools/build_walkcalm.py
"""
import glob, json, math, os
import numpy as np
from PIL import Image

def fit(v, a1, a2):
    n = len(v); out = []
    co = np.fft.rfft(v)
    keep = np.zeros_like(co); keep[0] = co[0]; keep[1] = co[1] * a1; keep[2] = co[2] * a2
    return np.fft.irfft(keep, n)

def row_fix(a, C, n, r, band=False):
    fy = 202 + (C - 222)
    tops, cxs = [], []
    for k in range(n):
        c = a[r*C:(r+1)*C, k*C:(k+1)*C]
        if band:  # b410 weapon sheets: measure the head inside a band over the hips, so a raised blade or staff top is not taken for the head
            lo = c[fy - 70:fy - 40]; w0 = (lo > 110).sum(0); mx = (w0 * np.arange(C)).sum() / max(1, w0.sum())
            c = c.copy(); c[:, :max(0, int(mx) - 22)] = 0; c[:, int(mx) + 22:] = 0
        rows = np.where((c > 110).sum(1) >= 3)[0]
        t = int(rows[0]); hd = max(6, round((fy - t) * .15))
        blk = c[t:t+hd].astype(float); blk[blk <= 60] = 0
        w = blk.sum(0); cx = (w * np.arange(C)).sum() / w.sum() if w.sum() else C/2
        tops.append(t); cxs.append(cx)
    ht = np.array([fy - t for t in tops], float)
    tH = fit(ht, .2, .4); tX = fit(np.array(cxs), .45, .25)
    s = np.clip(tH / ht, .95, 1.05); dx = np.clip(tX - np.array(cxs), -7, 7)
    return [[round(float(s[k]), 4), round(float(dx[k]), 1)] for k in range(n)]

out = {}
for p in sorted(glob.glob('art/characters/*_walk8_claude.webp')):
    im = Image.open(p).convert('RGBA'); a = np.array(im)[:, :, 3]
    C = im.size[0] // 8
    out[os.path.basename(p)] = [row_fix(a, C, 8, r) for r in range(8)]
for p in sorted(glob.glob('art/characters/*_*_*_walk8.webp')):  # b410 weapon sheets
    im = Image.open(p).convert('RGBA'); a = np.array(im)[:, :, 3]
    out[os.path.basename(p)] = [row_fix(a, 300, 8, r, True) for r in range(8)]
js = ('/* b408 calm walk: per-frame fixes for the drawn walk sheets, made by tools/build_walkcalm.py (do not edit by hand).\n'
      '   WALKCALM[sheet][row][frame] = [height scale about the feet, sideways shift in sheet px] */\n'
      'window.WALKCALM=' + json.dumps(out, separators=(',', ':')) + ';\n')
open('sprite/walkcalm.js', 'w').write(js)
print('wrote sprite/walkcalm.js', len(js), 'bytes,', len(out), 'sheets')
