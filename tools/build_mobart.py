"""Build one monster's painted sprite sheets from generated grids.
python3 -I tools/build_mobart.py <srcdir> <type> <stored_idle_height_px> <outdir>
srcdir holds idle.png, walk.png, atk.png, die.png: transparent grids of 5 rows (S, SW, W, NW, N) x n frames.
Writes <outdir>/<type>_<anim>.webp (5 rows, equal cells, foot of every frame at the same point) and updates <outdir>/meta.json + meta.js."""
import sys, os, json
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from slice_sheet import foot
from scipy import ndimage

ANIMS = {'idle': 4, 'walk': 6, 'atk': 6, 'die': 5}
ROWS = 5

def rows_of(a, n=ROWS):
    """Split the grid into n row bands at the emptiest horizontal lines near the equal-split positions."""
    m = a[..., 3] > 24
    prof = m.sum(1).astype(float)
    H = a.shape[0]
    ys = np.nonzero(prof)[0]
    top, bot = ys.min(), ys.max() + 1
    cuts = [top]
    for k in range(1, n):
        c = top + (bot - top) * k // n
        lo, hi = c - (bot - top) // (n * 3), c + (bot - top) // (n * 3)
        cuts.append(lo + int(np.argmin(prof[lo:hi])))
    cuts.append(bot)
    return [(cuts[k], cuts[k + 1]) for k in range(n)]

def frames_of(band, n):
    """Cut one row band into n frames: components merged, then split at the emptiest columns if too few."""
    m = band[..., 3] > 24
    lab, _ = ndimage.label(ndimage.binary_dilation(m, iterations=6))
    objs = []
    for k, sl in enumerate(ndimage.find_objects(lab), 1):
        if (m[sl] & (lab[sl] == k)).sum() < 150:
            continue
        objs.append([sl[1].start, sl[1].stop, [k]])
    objs.sort()
    # merge tiny fragments into their nearest neighbour until there are at most n
    while len(objs) > n:
        w = [o[1] - o[0] for o in objs]
        i = int(np.argmin(w))
        j = i - 1 if i > 0 and (i == len(objs) - 1 or objs[i][0] - objs[i - 1][1] < objs[i + 1][0] - objs[i][1]) else i + 1
        a_, b_ = sorted([i, j])
        objs[a_] = [objs[a_][0], max(objs[a_][1], objs[b_][1]), objs[a_][2] + objs[b_][2]]
        del objs[b_]
    prof = m.sum(0).astype(float)
    while len(objs) < n:
        i = max(range(len(objs)), key=lambda q: objs[q][1] - objs[q][0])
        x0, x1, ks = objs[i]
        c = (x0 + x1) // 2
        lo, hi = c - (x1 - x0) // 6, c + (x1 - x0) // 6
        cut = lo + int(np.argmin(prof[lo:hi]))
        objs[i:i + 1] = [[x0, cut, ks], [cut, x1, ks]]
    out = []
    for x0, x1, ks in objs:
        keep = np.isin(lab[:, x0:x1], ks) & m[:, x0:x1]
        c = band[:, x0:x1].copy()
        c[~keep] = 0
        ys, xs = np.nonzero(c[..., 3] > 24)
        out.append(Image.fromarray(c[ys.min():ys.max() + 1, xs.min():xs.max() + 1]))
    return out

def sig(img, n=20):
    """Small normalised luminance+alpha picture of a figure, for comparing facings."""
    a = np.array(img.convert('RGBA').resize((n, n), Image.BILINEAR)).astype(float)
    al = a[..., 3] / 255.0
    lum = (a[..., 0] * .3 + a[..., 1] * .59 + a[..., 2] * .11) * al
    v = np.concatenate([lum.ravel() / 255.0, al.ravel() * .5])
    v = v - v.mean()
    return v / (np.linalg.norm(v) or 1)

def fix_facings(rows, views, tag):
    """A frame drawn facing the wrong way (it matches another row's turnaround view far better) is replaced by the
    nearest frame of its own row that does match. Returns the number replaced."""
    if not views:
        return 0
    V = [sig(v) for v in views]
    bad = 0
    for r, row in enumerate(rows):
        sc = [[float(np.dot(sig(f), v)) for v in V] for f in row]
        ok = [abs(int(np.argmax(s_)) - r) < 2 for s_ in sc]
        good = [k for k, o in enumerate(ok) if o]
        if not good:
            continue
        for k, o in enumerate(ok):
            if not o:
                j = min(good, key=lambda g: abs(g - k))
                row[k] = row[j]
                bad += 1
                print('  fix', tag, 'row', r, 'frame', k, '->', j)
    return bad

def main(src, typ, px, outdir):
    px = int(px)
    grids = {}
    for an, n in ANIMS.items():
        p = os.path.join(src, an + '.png')
        if not os.path.exists(p):
            print('skip', an)
            continue
        a = np.array(Image.open(p).convert('RGBA'))
        grids[an] = [frames_of(a[y0:y1], n) for (y0, y1) in rows_of(a)]
    tp = os.path.join(src, 'turn.png')
    views = frames_of(np.array(Image.open(tp).convert('RGBA')), ROWS) if os.path.exists(tp) else None
    for an in ('idle', 'walk'):
        if an in grids:
            fix_facings(grids[an], views, an)
    # one scale for the whole monster: the S-facing idle (or walk) figure is px tall
    ref = grids.get('idle') or grids.get('walk')
    sc = px / float(np.median([f.height for f in ref[0]]))
    meta = {}
    mp = os.path.join(outdir, 'meta.json')
    allm = json.load(open(mp)) if os.path.exists(mp) else {}
    for an, rows in grids.items():
        fr = [[f.resize((max(1, round(f.width * sc)), max(1, round(f.height * sc))), Image.LANCZOS) for f in row] for row in rows]
        feet = [[foot(f, .1) for f in row] for row in fr]
        # cell: room left/right of the foot and above it, the same for every frame
        L = max(fx for row in feet for fx, fy in row)
        R = max(f.width - fx for row, rf in zip(fr, feet) for f, (fx, fy) in zip(row, rf))
        U = max(fy for row in feet for fx, fy in row)
        D = max(f.height - fy for row, rf in zip(fr, feet) for f, (fx, fy) in zip(row, rf))
        cw, ch = int(np.ceil(L + R)) + 2, int(np.ceil(U + D)) + 2
        n = len(fr[0])
        sheet = Image.new('RGBA', (cw * n, ch * ROWS))
        for r, (row, rf) in enumerate(zip(fr, feet)):
            for k, (f, (fx, fy)) in enumerate(zip(row, rf)):
                sheet.paste(f, (k * cw + int(round(L - fx)) + 1, r * ch + int(round(U - fy)) + 1), f)
        sheet.save(os.path.join(outdir, f'{typ}_{an}.webp'), 'WEBP', quality=86, method=6)
        meta[an] = [n, cw, ch, round(L + 1, 1), round(U + 1, 1)]
        print(typ, an, n, (cw, ch), os.path.getsize(os.path.join(outdir, f'{typ}_{an}.webp')))
    meta['h'] = px
    allm[typ] = meta
    json.dump(allm, open(mp, 'w'), separators=(',', ':'), sort_keys=True)
    open(os.path.join(outdir, 'meta.js'), 'w').write('window.MOBART_META=' + json.dumps(allm, separators=(',', ':'), sort_keys=True) + ';\n')

if __name__ == '__main__':
    main(*sys.argv[1:5])
