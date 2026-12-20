"""Clean up built monster sheets in art/mobs:  python3 -I tools/polish_mobart.py art/mobs [type ...]

1. Steady body: in idle and walk rows every frame is shifted sideways so the body's centre of mass
   stays on the row's median (no swaying back and forth while standing or walking in place).
2. Haze: thick patches of half-transparent pixels inside a body (e.g. the space between antler tines
   filled with a faint veil) are cleared, so the ground no longer shows through a grey film.
   Ghosts, flames and other see-through monsters are left alone.
The cell size grows by a small margin so shifted frames never get clipped; meta.json/meta.js are updated.
"""
import sys, os, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd

SEE_THROUGH = {'banshee', 'banshee2', 'wraith', 'wraith2', 'fspirit', 'gwraith', 'iwraith', 'djinn',
               'fimp', 'skull', 'skull2', 'lslime', 'flord', 'salam', 'fhound'}
STEADY = ('idle', 'walk')
ROWS = 5


def dehaze(a):
    """a: HxWx4 uint8. Clear half-transparent blobs that sit away from the opaque body edge."""
    al = a[..., 3]
    solid = al >= 150
    haze = (al > 8) & ~solid
    if not haze.any():
        return a
    # haze pixels more than 2px from any solid pixel are not anti-aliasing
    far = nd.distance_transform_edt(~solid) > 2.5
    lab, k = nd.label(haze)
    if not k:
        return a
    bad = np.zeros(k + 1, bool)
    sz = nd.sum(np.ones_like(al), lab, range(1, k + 1))
    farc = nd.sum(far & haze, lab, range(1, k + 1))
    bad[1:] = (sz > 20) & (farc > 6)
    kill = bad[lab]
    a = a.copy()
    a[kill, 3] = 0
    return a


def centroid_x(al):
    w = al.astype(np.float32)
    s = w.sum()
    if s <= 0:
        return None
    return float((w.sum(0) * np.arange(al.shape[1])).sum() / s)


def polish(path, ent, an, typ):
    n, cw, ch, fx, fy = ent
    pad = max(6, round(cw * .08))
    im = np.array(Image.open(path).convert('RGBA'))
    ncw = cw + 2 * pad
    out = np.zeros((ch * ROWS, ncw * n, 4), np.uint8)
    moved = 0.0
    for r in range(ROWS):
        cells = [im[r * ch:(r + 1) * ch, c * cw:(c + 1) * cw] for c in range(n)]
        if typ not in SEE_THROUGH:
            cells = [dehaze(c) for c in cells]
        shifts = [0] * n
        if an in STEADY:
            cx = [centroid_x(c[..., 3]) for c in cells]
            ok = [x for x in cx if x is not None]
            if ok:
                med = float(np.median(ok))
                shifts = [0 if x is None else int(round(max(-pad, min(pad, med - x)))) for x in cx]
                moved = max(moved, max(abs(s) for s in shifts))
        for c, (cell, s) in enumerate(zip(cells, shifts)):
            x0 = c * ncw + pad + s
            out[r * ch:(r + 1) * ch, x0:x0 + cw] = cell
    tmp = path + '.tmp.webp'
    Image.fromarray(out).save(tmp, 'WEBP', quality=86, method=6)
    os.replace(tmp, path)
    return [n, ncw, ch, round(fx + pad, 1), fy], moved


def main(outdir, only=None):
    mp = os.path.join(outdir, 'meta.json')
    allm = json.load(open(mp))
    for typ in sorted(allm):
        if only and typ not in only:
            continue
        m = allm[typ]
        if m.get('polished'):
            continue
        rep = []
        for an in ('idle', 'walk', 'atk', 'die'):
            if an not in m:
                continue
            m[an], mv = polish(os.path.join(outdir, f'{typ}_{an}.webp'), m[an], an, typ)
            if mv:
                rep.append(f'{an}:{mv:.0f}px')
        m['polished'] = 1
        print(typ, ' '.join(rep))
        # save after every monster so an interrupted run never leaves meta and sheets out of step
        json.dump(allm, open(mp, 'w'), separators=(',', ':'), sort_keys=True)
        open(os.path.join(outdir, 'meta.js'), 'w').write('window.MOBART_META=' + json.dumps(allm, separators=(',', ':'), sort_keys=True) + ';\n')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2:] or None)
