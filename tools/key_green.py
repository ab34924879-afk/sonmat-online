"""Green-screen key for generated sheets: python3 -I tools/key_green.py in.png out.png [rows]
gpt-image-2 can't paint on a transparent background, so props are painted on flat #00FF00 and keyed here.
Alpha falls off with how much green outweighs red and blue; the green spill on soft edges is pulled back.
rows=N: the sheet holds N objects stacked top to bottom; they are laid side by side (one row) for slice_sheet."""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

def key(path):
    a = np.array(Image.open(path).convert('RGB')).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    d = g - np.maximum(r, b)                       # green excess
    alpha = np.clip((150 - d) / 90.0, 0, 1)        # d>=150 fully keyed, d<=60 fully kept
    alpha[(g < 120)] = np.maximum(alpha[(g < 120)], 1.0 * (d[(g < 120)] < 100))
    spill = d > 0
    g2 = np.where(spill, np.maximum(r, b) + np.minimum(d, 0), g)
    out = np.dstack([r, g2, b, (alpha * 255)]).clip(0, 255).astype(np.uint8)
    # drop specks: keep components of meaningful size
    m = out[..., 3] > 24
    lab, n = ndimage.label(m)
    if n:
        sz = ndimage.sum(m, lab, range(1, n + 1))
        small = np.isin(lab, np.nonzero(sz < 60)[0] + 1)
        out[small, 3] = 0
    return Image.fromarray(out, 'RGBA')

def rows_to_row(img, n):
    al = np.array(img)[..., 3] > 24
    prof = al.sum(1)
    H = img.height
    cuts = []
    for k in range(1, n):
        c = H * k // n
        lo, hi = c - H // (n * 3), c + H // (n * 3)
        cuts.append(lo + int(np.argmin(prof[lo:hi])))
    edges = [0] + cuts + [H]
    parts = [img.crop((0, edges[k], img.width, edges[k + 1])) for k in range(n)]
    W = sum(p.width for p in parts) + 40 * (n - 1)
    row = Image.new('RGBA', (W, max(p.height for p in parts)))
    x = 0
    for p in parts:
        row.paste(p, (x, 0)); x += p.width + 40
    return row

if __name__ == '__main__':
    im = key(sys.argv[1])
    if len(sys.argv) > 3:
        im = rows_to_row(im, int(sys.argv[3]))
    im.save(sys.argv[2])
