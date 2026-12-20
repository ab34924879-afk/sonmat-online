"""Cut a generated sheet (transparent PNG, objects in one row) into separate objects.
Used for field props and monster animation strips. Run with python3 -I."""
import numpy as np
from PIL import Image
from scipy import ndimage

def components(a, alpha_t=24, merge=10, min_area=300):
    m = a[..., 3] > alpha_t
    lab, n = ndimage.label(ndimage.binary_dilation(m, iterations=merge))
    boxes = []
    for k, sl in enumerate(ndimage.find_objects(lab), 1):
        sub = m[sl] & (lab[sl] == k)
        if sub.sum() < min_area:
            continue
        boxes.append((sl[1].start, sl[1].stop, k))
    boxes.sort()
    return m, lab, boxes

def split_row(path, count=None, alpha_t=24, merge=10, min_area=300):
    """Return a list of RGBA crops, left to right. With count, merged neighbours are cut at the emptiest columns."""
    a = np.array(Image.open(path).convert('RGBA'))
    m, lab, boxes = components(a, alpha_t, merge, min_area)
    spans = [(x0, x1, [k]) for x0, x1, k in boxes]
    if count and len(spans) < count:
        prof = m.sum(0).astype(float)
        while len(spans) < count:
            i = max(range(len(spans)), key=lambda q: spans[q][1] - spans[q][0])
            x0, x1, ks = spans[i]
            need = count - len(spans) + 1
            parts = min(need, max(2, round((x1 - x0) / (min(s[1] - s[0] for s in spans) or 1))))
            cuts = []
            for p in range(1, parts):
                c = x0 + (x1 - x0) * p // parts
                lo, hi = c - (x1 - x0) // (parts * 3), c + (x1 - x0) // (parts * 3)
                cuts.append(lo + int(np.argmin(prof[lo:hi])))
            edges = [x0] + cuts + [x1]
            spans[i:i + 1] = [(edges[q], edges[q + 1], ks) for q in range(len(edges) - 1)]
    out = []
    for x0, x1, ks in spans:
        keep = np.isin(lab[:, x0:x1], ks) & m[:, x0:x1]
        ys = np.nonzero(keep.any(1))[0]
        if not len(ys):
            continue
        y0, y1 = ys.min(), ys.max() + 1
        c = a[y0:y1, x0:x1].copy()
        c[~keep[y0:y1]] = 0
        xs = np.nonzero(c[..., 3].any(0))[0]
        out.append(Image.fromarray(c[:, xs.min():xs.max() + 1]))
    return out

def foot(img, band=0.06):
    """Foot point: centre of the opaque pixels in the lowest band, and the lowest opaque row."""
    a = np.array(img)[..., 3] > 60
    ys = np.nonzero(a.any(1))[0]
    yb = ys.max()
    h = max(2, int(img.height * band))
    rows = a[max(0, yb - h):yb + 1]
    xs = np.nonzero(rows)[1]
    return float(xs.mean()), float(yb)
