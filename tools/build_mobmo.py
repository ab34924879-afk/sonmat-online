"""Natural idle and walk sheets for painted monsters (b566 draft):  python3 tools/build_mobmo.py [type ...]

The painted idle sheet holds four separately drawn poses, so playing them in a loop makes feet, heads and weapons jump, and many
walk sheets show the same leg in front in every frame. This tool draws nothing new: it takes ONE approved idle picture per facing and
bends it a little, so the monster stays exactly the same painting while it breathes, shifts its weight and takes real alternate steps.

  idle  the feet stay on the ground; chest, head, hands, tail or robe move a few percent of the height, by kind of body
  walk  each leg is cut out as its own layer and swings from the hip. While a foot is down it travels back exactly as far as the monster
        moves forward (cyc = tiles per full step cycle), so it does not slide; the far layers are filled in where a nearer one covered them

Reads art/mobs/soft/<type>_idle.webp (or art/mobs/ when a type has no soft copy) and art/mobs/meta.json. These are never changed.
Writes art/mobs/mo/<type>_idle.webp, <type>_walk.webp (rows S SW W NW N, like the originals) and art/mobs/mo/meta.js.
Rigs (which picture, where the legs, head, hands are, in cell pixels of the source sheet) are in tools/mobmo_rigs.py.
"""
import sys, os, json
from multiprocessing import Pool
import numpy as np
import cv2
from scipy import ndimage as nd
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mobmo_rigs import RIGS

cv2.setNumThreads(1)
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC, OUT = os.path.join(ROOT, 'art/mobs'), os.path.join(ROOT, 'art/mobs/mo')
TAU = 2 * np.pi
NI, NW = 10, 8
PAD = 26
# screen pixels per tile walked, for the five painted facings
TRAVEL = [(0, 22.6), (-20.2, 20.2), (-45.2, 0), (-20.2, -20.2), (0, -22.6)]


def sm(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def breath(t):
    """0..1..0 over one cycle: in a little quicker than out, with a short rest when empty"""
    t = t % 1
    return float(sm(t / .4) if t < .4 else 1 - sm((t - .4) / .5))


def warp(im, dx, dy):
    """im: premultiplied float32 RGBA; every pixel is moved by (dx, dy)"""
    h, w = im.shape[:2]
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    ux, uy = dx(x, y), dy(x, y)
    for _ in range(3):
        ux, uy = dx(x - ux, y - uy), dy(x - ux, y - uy)
    return np.clip(cv2.remap(im, (x - ux).astype(np.float32), (y - uy).astype(np.float32), cv2.INTER_CUBIC,
                             borderMode=cv2.BORDER_CONSTANT, borderValue=0), 0, 255)


def over(a, b):
    """b drawn over a"""
    return b + a * (1 - b[..., 3:4] / 255)


def bump(c, x, y):
    d = np.hypot((x - c[0]) / c[2], (y - c[1]) / (c[3] if len(c) > 3 else c[2]))
    return sm((1 - d) / .62)


def leg_layers(im, row):
    """[(layer, leg)] far to near, and what is left of the body"""
    h, w = im.shape[:2]
    masks = []
    if 'paths' in row:                       # thin legs: each pixel outside the body goes to the nearest leg line
        y, x = np.mgrid[0:h, 0:w]
        body = np.zeros((h, w), bool)
        for cx, cy, rx, ry in row['body']:
            body |= ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1
        ds = []
        for L in row['paths']:
            m = np.ones((h, w), np.uint8)
            cv2.polylines(m, [np.int32(np.round(L['line']))], False, 0, 1)
            ds.append(cv2.distanceTransform(m, cv2.DIST_L2, 5))
        near = np.argmin(ds, 0)
        legs = row['paths']
        ok = ~body & (np.min(ds, 0) < 8) & (y > row.get('ymin', -99))
        masks = [(near == i) & ok for i in range(len(legs))]
    else:
        legs = row.get('legs', [])
        taken = np.zeros((h, w), bool)
        for L in legs:
            m = np.zeros((h, w), np.uint8)
            cv2.fillPoly(m, [np.int32(np.round(L['poly']))], 1)
            m = (m > 0) & (~taken if 'copy' not in L else True)
            taken |= m
            masks.append(m)
    legall = np.any(masks, 0) if masks else np.zeros((h, w), bool)
    if masks:                                # soft edge pixels and crumbs beside a leg belong to that leg, not to the body
        a = im[..., 3]
        lab, n = nd.label(~legall & (a > 200))
        if n > 1:
            size = nd.sum(np.ones_like(a), lab, range(1, n + 1))
            main_ = np.isin(lab, 1 + np.where(size > a.size * .004)[0])
        else:
            main_ = lab > 0
        db = nd.distance_transform_edt(~main_)
        dl = [nd.distance_transform_edt(~(m & (a > 200))) if m.any() else np.full((h, w), 1e9) for m in masks]
        near = np.argmin(dl, 0)
        stray = ~legall & ~main_ & (a > 0) & (np.min(dl, 0) < db) & (np.min(dl, 0) < (3 if 'paths' in row else 8))
        masks = [m if 'copy' in L else m | (stray & (near == i)) for i, (m, L) in enumerate(zip(masks, legs))]
        legall = np.any(masks, 0)
    out = []
    for L, m in zip(legs, masks):
        lay = im * m[..., None]
        own = m & (im[..., 3] > 200)
        if own.any():
            d, (iy, ix) = nd.distance_transform_edt(~own, return_indices=True)
            solid = im[..., 3] > 200           # under the body as far as needed, under another leg only a little
            hidden = ~m & solid & ((d < row.get('fill', 9)) & ~legall | (d < im.shape[0] / 110) & legall)
            lay[hidden] = im[iy[hidden], ix[hidden]] * [.8, .8, .8, 1]
        if 'drop' not in L:                    # drop: a far leg that is mostly hidden; a copy of the near one takes its place
            out.append((lay, L))
    # a pixel's worth of the leg stays with the body too, so no seam shows where the two part
    keep = ~legall | nd.binary_dilation(~legall & (im[..., 3] > 200)) if masks else ~legall
    return out, im * keep[..., None]


def step(ph, duty):
    """foot along the way (+1 front .. -1 back) and its lift 0..1"""
    ph %= 1
    if ph < duty:
        return 1 - 2 * ph / duty, 0.
    s = (ph - duty) / (1 - duty)
    return -1 + 2 * float(sm(s)), float(np.sin(np.pi * s))


def body_idle(R, row, H, t, foot):
    """displacement of the whole picture while standing"""
    k = R['idle']
    b, s, s2 = breath(t), np.sin(TAU * t), np.sin(TAU * (t - .18))
    top, cx = row['top'], row['cx']
    N = row.get('nodes', {})
    a, wide, sway = k.get('rise', 0) * H, k.get('wide', 0), k.get('sway', 0) * H
    kind = R['kind']

    def up(y):
        return sm((foot - H * .07 - y) / max(1., (foot - H * .07 - top)) * 1.15)

    def dx(x, y):
        u = up(y)
        if kind == 'blob':
            v = np.clip((foot - y) / H, 0, 1)
            return -(x - cx) * k['squash'] * .55 * s * (1 - .5 * v) + sway * s2 * v * v
        if kind == 'spirit':
            v = np.clip((y - top - H * .3) / (H * .7), 0, 1)
            d = k['wave'] * H * v ** 1.4 * np.sin(TAU * t - (y - top) / H * 4.2) + sway * s2 * (1 - v)
        else:
            chest = np.exp(-((y - row['chest']) / (H * .2)) ** 2)
            d = (x - cx) * wide * b * chest + sway * s * u
        for n, A in k.get('move', {}).items():
            for c in N.get(n, []):
                d = d + A[0] * H * np.sin(TAU * (t * A[3] - A[2] - (c[4] if len(c) > 4 else 0))) * bump(c, x, y)
        return d

    def dy(x, y):
        if kind == 'blob':
            v = np.clip((foot - y) / H, 0, 1)
            return H * k['squash'] * s * v
        if kind == 'spirit':
            d = np.full_like(y, k['float'] * H * s)
        else:
            d = -a * b * up(y)
        for n, A in k.get('move', {}).items():
            for c in N.get(n, []):
                d = d + A[1] * H * np.sin(TAU * (t * A[3] - A[2] - (c[4] if len(c) > 4 else 0))) * bump(c, x, y)
        return d
    return dx, dy


def render_idle(R, row, im, H, foot):
    return [warp(im, *body_idle(R, row, H, k / NI, foot)) for k in range(NI)]


def render_walk(R, row, im, H, foot, tv):
    W = R['walk']
    kind, out = R['kind'], []
    layers, body = leg_layers(im, row) if kind not in ('blob', 'spirit') else ([], im)
    top, cx = row['top'], row['cx']
    N = row.get('nodes', {})
    ln = np.hypot(*tv)
    ux, uy = tv[0] / ln, tv[1] / ln
    for k in range(NW):
        p = k / NW
        s = np.sin(TAU * p)
        if kind == 'blob':                    # gather, stretch forward, land: one push per cycle, the rim stays on the ground
            sq = np.sin(TAU * p)
            hop = W['hop'] * H * max(0., np.sin(TAU * (p - .08))) ** 1.5
            dx = lambda x, y: -(x - cx) * W['squash'] * .6 * -sq + ux * W['lean'] * H * np.sin(TAU * (p + .1)) * np.clip((foot - y) / H, 0, 1)
            dy = lambda x, y: -H * W['squash'] * sq * np.clip((foot - y) / H, 0, 1) - hop
            out.append(warp(im, dx, dy))
            continue
        if kind == 'spirit':                  # glides: leans in, the robe streams behind and ripples faster
            def dx(x, y):
                v = np.clip((y - top - H * .3) / (H * .7), 0, 1)
                d = -ux * W['trail'] * H * v ** 1.6 + ux * W['lean'] * H * (1 - v) + W['wave'] * H * v ** 1.3 * np.sin(TAU * p - (y - top) / H * 5)
                for c in N.get('hand', []):
                    d = d + ux * .02 * H * np.sin(TAU * p - 1) * bump(c, x, y)
                return d

            def dy(x, y):
                v = np.clip((y - top - H * .3) / (H * .7), 0, 1)
                return np.full_like(y, W['float'] * H * s) - uy * .02 * H * v
            out.append(warp(im, dx, dy))
            continue
        bob = W['bob'] * H * np.cos(2 * TAU * p)
        roll = W['roll'] * H * np.sin(TAU * (p - W['duty'] / 2) + np.pi / 2) * row.get('rs', 1) * (1 - .6 * abs(ux))
        fr = np.zeros_like(im)
        for lay, L in reversed(layers):
            e, lift = step(p + L['ph'], W['duty'])
            ex, ey = tv[0] * W['A'] * e, tv[1] * W['A'] * W.get('flat', 1) * e - lift * W['lift'] * H
            px, py = L['hip']
            fy = L['foot']
            if 'line' in L:
                (tx, ty) = L['line'][-1]
                LL = np.hypot(tx - px, ty - py)
                amt = lambda x, y, px=px, py=py, LL=LL: sm(np.hypot(x - px, y - py) / LL)
            else:
                amt = lambda x, y, py=py, fy=fy: np.clip((y - py) / (fy - py), 0, 1.05)
            kn = W.get('knee', .5) * lift * W['lift'] * H * 1.6
            fx = lambda x, y: ex * amt(x, y) + roll * (1 - np.minimum(1, amt(x, y))) + ux * kn * np.sin(np.pi * np.clip(amt(x, y), 0, 1))
            f2 = lambda x, y: ey * amt(x, y) ** 1.2 + bob * (1 - np.minimum(1, amt(x, y)))
            if 'copy' in L:                   # the far leg of a side view hides behind the near one: the same leg, set back and darker
                cdx, cdy = L['copy']
                lay = cv2.warpAffine(lay, np.float32([[1, 0, cdx], [0, 1, cdy]]), (lay.shape[1], lay.shape[0])) * np.float32([.8, .8, .8, 1])
            fr = over(fr, warp(lay, fx, f2))

        def dx(x, y):
            u = sm((foot - y) / max(1., foot - top))
            d = roll * (1 + .5 * u) + ux * W['lean'] * H * u
            for n, A in W.get('move', {}).items():
                for c in N.get(n, []):
                    d = d + (ux * A[0] + A[4]) * H * np.sin(TAU * (p * A[3] - A[2] - (c[4] if len(c) > 4 else 0))) * bump(c, x, y)
            return d

        def dy(x, y):
            d = np.full_like(y, bob)
            for n, A in W.get('move', {}).items():
                for c in N.get(n, []):
                    d = d + (uy * A[0] + A[1]) * H * np.sin(TAU * (p * A[3] - A[2] - (c[4] if len(c) > 4 else 0))) * bump(c, x, y)
            return d
        out.append(over(fr, warp(body, dx, dy)))
    return out


def pack(rows, fx, fy, path):
    """one tight cell for the whole sheet, the foot point kept"""
    a = np.max([np.max([f[..., 3] for f in r], 0) for r in rows], 0) > 6
    ys, xs = np.where(a)
    x0, x1, y0, y1 = xs.min() - 1, xs.max() + 2, ys.min() - 1, ys.max() + 2
    x0, y0 = max(0, x0), max(0, y0)
    w, h, n = int(x1 - x0), int(y1 - y0), len(rows[0])
    sheet = np.zeros((h * 5, w * n, 4), np.uint8)
    for r, fs in enumerate(rows):
        for k, f in enumerate(fs):
            c = f[y0:y1, x0:x1]
            al = c[..., 3:4]
            rgb = np.where(al > 0, c[..., :3] * 255 / np.maximum(al, 1), 0)
            q = np.concatenate([np.clip(rgb, 0, 255), al], -1).round().astype(np.uint8)
            q[q[..., 3] < 4] = 0
            sheet[r * h:r * h + q.shape[0], k * w:k * w + q.shape[1]] = q
    Image.fromarray(sheet).save(path, 'WEBP', quality=80, method=4)
    return [n, w, h, round(float(fx - x0), 1), round(float(fy - y0), 1)]


def build(typ, M):
    R, m = RIGS[typ], M[typ]
    n, cw, ch, fx, fy = m['idle']
    p = os.path.join(SRC, 'soft' if m.get('rim') == 'soft' else '', f'{typ}_idle.webp')
    sheet = np.asarray(Image.open(p).convert('RGBA'))
    sc = R['px'] / m['h']                     # source pixels -> game pixels
    idle, walk = [], []
    for r, row in enumerate(R['rows']):
        k = row.get('k', 0)
        cell = sheet[r * ch:(r + 1) * ch, k * cw:(k + 1) * cw].astype(np.float32).copy()
        for x0, y0, x1, y1 in row.get('erase', []):
            cell[y0:y1, x0:x1] = 0
        if 'crease' in row:                   # a darker gap where the head would melt into the shoulder at game size
            g = np.zeros((ch, cw), np.float32)
            cv2.polylines(g, [np.int32(row['crease'])], False, 1, 5, cv2.LINE_AA)
            cell[..., :3] *= 1 - .62 * cv2.GaussianBlur(g, (0, 0), 1.3)[..., None]
        cell[..., :3] *= cell[..., 3:4] / 255
        im = cv2.copyMakeBorder(cell, PAD, PAD, PAD, PAD, cv2.BORDER_CONSTANT, value=(0, 0, 0, 0))
        q = shift(row)
        H, foot = float(m['h']), fy + PAD
        tv = [v / sc for v in TRAVEL[r]]
        idle.append(render_idle(R, q, im, H, foot))
        walk.append(render_walk(R, q, im, H, foot, tv))
    W = R['walk']
    return {'idle': pack(idle, fx + PAD, fy + PAD, f'{OUT}/{typ}_idle.webp'), 'walk': pack(walk, fx + PAD, fy + PAD, f'{OUT}/{typ}_walk.webp'),
            'per': R['idle']['per'], 'cyc': round(W.get('cyc') or 2 * W['A'] / W['duty'], 3), 'fam': R['fam']}


def shift(row):
    """cell coordinates -> padded coordinates"""
    P = PAD
    q = dict(row, top=row['top'] + P, cx=row['cx'] + P, chest=row.get('chest', 0) + P)
    q['nodes'] = {n: [(c[0] + P, c[1] + P) + tuple(c[2:]) for c in cs] for n, cs in row.get('nodes', {}).items()}
    q['ymin'] = row.get('ymin', -99 - P) + P
    q['body'] = [(a + P, b + P, c, d) for a, b, c, d in row.get('body', [])]
    for key in ('legs', 'paths'):
        if key in row:
            q[key] = []
            for L in row[key]:
                L = dict(L)
                for f in ('poly', 'line'):
                    if f in L:
                        L[f] = [(x + P, y + P) for x, y in L[f]]
                pts = L.get('poly') or L['line']
                L['foot'] = max(y for _, y in pts) - (3 if 'poly' in L else 0)
                L['hip'] = (L['hip'][0] + P, L['hip'][1] + P) if 'hip' in L else L['line'][0]
                q[key].append(L)
    return q


def main():
    M = json.load(open(os.path.join(SRC, 'meta.json')))
    os.makedirs(OUT, exist_ok=True)
    mp = os.path.join(OUT, 'meta.js')
    D = json.loads(open(mp).read().split('=', 1)[1].rstrip(';\n')) if os.path.exists(mp) else {}
    types = sys.argv[1:] or list(RIGS)
    with Pool(min(4, os.cpu_count() or 1)) as pool:
        for t, d in zip(types, pool.starmap(build, [(t, M) for t in types], 1)):
            D[t] = d
            print(t, d)
    open(mp, 'w').write('window.MOBMO_META=' + json.dumps(D, separators=(',', ':'), sort_keys=True) + ';\n')


if __name__ == '__main__':
    main()
