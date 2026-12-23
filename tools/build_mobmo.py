"""Natural idle, guard and walk sheets for painted monsters (B-110 draft):  python3 tools/build_mobmo.py [type ...]

Nothing is drawn anew. ONE approved idle picture per facing is taken apart at its joints (shoulder, elbow, hand, weapon, neck, hip, knee, ankle)
and posed like a jointed figure, so the monster stays the same painting while single parts of it move.

  idle   16 frames: six of the quiet movement (0 rest .. 5 full; played there and back) and two small gestures of five frames each
         (look about, shift the weight, heft the weapon ...). The feet never move and the body is never scaled.
  guard   6 frames: knees bent, weapon or claws ready; for a monster that stands in a fight. Then 4 frames that rise out of a blow into it
  walk    8 or 12 frames: the foot on the ground travels back exactly as far as the monster moves forward, the knee is worked out from
         hip and ankle, shoulders turn against the hips, arms swing against the legs, the weight goes over the standing leg
  atk    13 to 15 frames: the painted attack pictures with the movement between them (tools/mobmo_atk.py)
  hit     4 frames, only for the types in HIT and the bronze scorpion (trial)
  die     the painted fall, unchanged

Slimes and ghosts have no joints: they are bent as a whole and their idle (10 frames) runs in a circle.
Reads art/mobs/soft/<type>_*.webp (or art/mobs/ when a type has no soft copy) and art/mobs/meta.json. These are never changed.
Writes art/mobs/mo/<type>.pack (every motion and facing a webp of its own, so the game opens only what it shows) and art/mobs/mo/meta.js.
Outlines of the legs are in tools/mobmo_rigs.py, joints of the arms in tools/mobmo_joints.py, the movements in tools/mobmo_poses.py.
"""
import sys, os, json, io
from multiprocessing import Pool
import numpy as np
import cv2
from scipy import ndimage as nd
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mobmo_rigs import RIGS
from mobmo_joints import JOINTS, SPIDER
import mobmo_poses as PO
import mobmo_atk as AT

cv2.setNumThreads(1)
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC, OUT = os.path.join(ROOT, 'art/mobs'), os.path.join(ROOT, 'art/mobs/mo')
TAU = 2 * np.pi
PAD = 40
# screen pixels per tile walked, for the five painted facings
TRAVEL = [(0, 22.6), (-20.2, 20.2), (-45.2, 0), (-20.2, -20.2), (0, -22.6)]


def sm(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def rot(v, deg):
    c, s = np.cos(np.radians(deg)), np.sin(np.radians(deg))
    return np.array([c * v[0] - s * v[1], s * v[0] + c * v[1]])


def over(a, b):
    """b drawn over a (premultiplied)"""
    return b + a * (1 - b[..., 3:4] / 255)


def bump(c, x, y):
    d = np.hypot((x - c[0]) / c[2], (y - c[1]) / (c[3] if len(c) > 3 else c[2]))
    return sm((1 - d) / .62)


def push(im, D):
    """every pixel p of im goes to p + D(p); D is given on the source picture"""
    h, w = im.shape[:2]
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    D = D.astype(np.float32)
    ux, uy = D[..., 0], D[..., 1]
    for _ in range(4):
        q = cv2.remap(D, x - ux, y - uy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        ux, uy = q[..., 0], q[..., 1]
    return np.clip(cv2.remap(im, x - ux, y - uy, cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=0), 0, 255)


def seg(x, y, a, b):
    """distance to the line a-b and the place along it 0..1"""
    d = np.subtract(b, a).astype(float)
    t = np.clip(((x - a[0]) * d[0] + (y - a[1]) * d[1]) / max(1e-6, d @ d), 0, 1)
    return np.hypot(x - a[0] - t * d[0], y - a[1] - t * d[1]), t


class Chain:
    """a limb: pixels follow the nearest bone, blended round the joints"""

    def __init__(s, joints, shape):
        s.j = [np.array(p, float) for p in joints]
        y, x = np.mgrid[0:shape[0], 0:shape[1]].astype(float)
        s.x, s.y = x, y
        W = np.stack([1 / (seg(x, y, a, b)[0] + 1.2) ** 4 for a, b in zip(s.j, s.j[1:])])
        s.w = W / W.sum(0)

    def field(s, to):
        D = np.zeros(s.x.shape + (2,))
        for i, w in enumerate(s.w):
            a, b, A, B = s.j[i], s.j[i + 1], np.array(to[i], float), np.array(to[i + 1], float)
            u, U = b - a, B - A
            l, L = np.hypot(*u), np.hypot(*U)
            u, U = u / max(l, 1e-6), U / max(L, 1e-6)
            al, ac = (s.x - a[0]) * u[0] + (s.y - a[1]) * u[1], -(s.x - a[0]) * u[1] + (s.y - a[1]) * u[0]
            al = al * L / max(l, 1e-6)
            D[..., 0] += w * (A[0] + al * U[0] - ac * U[1] - s.x)
            D[..., 1] += w * (A[1] + al * U[1] + ac * U[0] - s.y)
        return D


def capsule(x, y, arm):
    m = np.zeros(x.shape, bool)
    if arm.get('poly'):
        p = np.zeros(x.shape, np.uint8)
        cv2.fillPoly(p, [np.int32(arm['poly'])], 1)
        return p > 0
    for a, b, r in zip(arm['j'], arm['j'][1:], arm['r']):
        if r:
            r0, r1 = r if isinstance(r, tuple) else (r, r)
            d, t = seg(x, y, a, b)
            m |= d < r0 + (r1 - r0) * t
    return m


def fill(im, hole, ok, dim):
    """paint the hole where ok from the pixels round it"""
    a = im[..., 3]
    src = ~hole & (a > 200)
    t = hole & ok
    if not t.any() or not src.any():
        return im * ~hole[..., None]
    rgb = np.clip(im[..., :3], 0, 255).astype(np.uint8).copy()
    iy, ix = nd.distance_transform_edt(~src, return_distances=False, return_indices=True)
    # mirrored over the edge, so the hole gets the grain of the skin, cloth or stone beside it
    y, x = np.mgrid[0:a.shape[0], 0:a.shape[1]]
    my, mx = np.clip(2 * iy - y, 0, a.shape[0] - 1), np.clip(2 * ix - x, 0, a.shape[1] - 1)
    good = src[my, mx]
    base = rgb[np.where(good, my, iy), np.where(good, mx, ix)].astype(np.float32)
    soft = cv2.GaussianBlur(base, (0, 0), 1.2)
    out = im * ~hole[..., None]
    out[t, :3] = (.6 * base + .4 * soft)[t] * dim
    out[t, 3] = 255
    return out


def split(im, row, arms, H, lend=None):
    """layers of the picture: arms (with joints), legs (near first) and the body with what they covered painted in"""
    h, w = im.shape[:2]
    y, x = np.mgrid[0:h, 0:w].astype(float)
    solid = im[..., 3] > 200
    taken = np.zeros((h, w), bool)
    for A in sorted(arms, key=lambda A: A['back']):
        A['m'] = capsule(x, y, A) & ~taken
        taken |= A['m']
    armall, front = taken.copy(), np.any([A['m'] for A in arms if not A['back']] or [taken & False], 0)
    legs = []
    for L in row.get('legs', []):
        m = np.zeros((h, w), np.uint8)
        cv2.fillPoly(m, [np.int32(np.round(L['poly']))], 1)
        m = m > 0
        m &= ~armall if 'copy' in L else ~taken
        if 'copy' not in L:
            taken |= m
        legs.append((L, m))
    # soft edge pixels and crumbs beside a part belong to it, not to the body
    lab, n = nd.label(~taken & solid)
    if n > 1:
        size = nd.sum(np.ones_like(x), lab, range(1, n + 1))
        core = np.isin(lab, 1 + np.where(size > h * w * .003)[0])
    else:
        core = lab > 0
    parts = [A['m'] for A in arms] + [m for L, m in legs if 'copy' not in L]
    if parts:
        dl = np.array([nd.distance_transform_edt(~(m & solid)) if (m & solid).any() else np.full((h, w), 1e9) for m in parts])
        near, dm = np.argmin(dl, 0), dl.min(0)
        stray = ~taken & ~core & (im[..., 3] > 0) & (dm < nd.distance_transform_edt(~core)) & (dm < 7)
        for i, m in enumerate(parts):
            m |= stray & (near == i)
        taken |= stray
    first = {id(L): m for L, m in legs}
    out = []
    F = row.get('fill', 9)
    for L, m in legs:
        if 'copy' in L:                       # the same leg once more: takes what its twin has
            m = next(mm for LL, mm in legs if LL['poly'] == L['poly'] and 'copy' not in LL)
        if 'lend' in L:                       # hidden behind the shield: the leg of the neighbour view, set where this one stands
            out.append((L, lend(L['lend'])))
            continue
        lay = im * m[..., None]
        own = m & solid
        if own.any():                         # goes on a little under the body and under an arm that hangs over it
            d, (iy, ix) = nd.distance_transform_edt(~own, return_indices=True)
            hy, hx = np.where(own)
            wide = own.sum() / max(1, hy.max() - hy.min()) * .5
            up = hy < hy.min() + H * .06
            hid = (seg(x, y, L['hip'], (hx[up].mean(), hy[up].mean()))[0] < wide * .95) & ((d < F) & ~taken | front)
            poly = np.zeros((h, w), np.uint8)
            cv2.fillPoly(poly, [np.int32(np.round(L['poly']))], 1)
            hid = ~m & solid & (hid | (poly > 0) & front | (d < 1.6))
            if 'under' in L:                  # the part of the leg a hanging cloth hides
                cv2.fillPoly(poly, [np.int32(np.round(L['under']))], 2)
                hid |= (poly == 2) & ~m
            lay[hid] = im[iy[hid], ix[hid]] * [.82, .82, .82, 1]
        out.append((L, lay))
    for A in arms:
        m = A['m']
        lay = im * m[..., None]
        own = m & solid
        if own.any() and A['back']:
            d, (iy, ix) = nd.distance_transform_edt(~own, return_indices=True)
            hid = ~m & solid & (d < H * (.10 if A['name'] == 'tail' else .03 if 'trim' in row else .06)) & ~front
            lay[hid] = im[iy[hid], ix[hid]] * [.82, .82, .82, 1]
        A['lay'] = lay
    legall = np.any([m for L, m in legs] or [taken & False], 0) & ~armall
    stub = int(row.get('stub', 1))            # so much of a leg stays with the body, so no seam shows where the two part
    body = im * (~legall | nd.binary_dilation(~taken & core, iterations=stub) & ~armall)[..., None]
    body *= (nd.distance_transform_edt(~core) < stub + 3)[..., None]
    tail = np.any([A['m'] for A in arms if A['name'] == 'tail'] or [taken & False], 0)
    armall = armall & ~(tail & nd.binary_dilation(core, iterations=5))
    body += im * (tail & ~armall)[..., None] * (body[..., 3:4] < 1)
    back = np.any([A['m'] for A in arms if A['back']] or [taken & False], 0)
    if front.any():                           # the body behind the arms: painted in wherever it shows on both sides of an arm
        core = body[..., 3] > 200
        core &= ~armall
        r = int(max(A['w'] for A in arms if not A['back']) * 2.8)
        held = solid & ~armall

        def gap(k, n):                        # width of the empty stretch a pixel lies in, along a row
            X = np.arange(n)[None, :]
            return np.minimum.accumulate(np.where(k, X, 10 ** 6)[:, ::-1], 1)[:, ::-1] - np.maximum.accumulate(np.where(k, X, -10 ** 6), 1)
        c = (gap(held, w) < r + 2) | (gap(held.T, h).T < r + 2)
        c = nd.binary_opening(c & (front | held), iterations=2)
        body = fill(body * ~back[..., None], front, (c | (nd.distance_transform_edt(~core) < 1.6)) & solid, .84)
    t = row.get('trim')
    if t:                                     # stone breaks off square: thin splinters left along a cut go
        k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * t + 1, 2 * t + 1))

        def trim(q, k=k):
            m = cv2.morphologyEx((q[..., 3] > 128).astype(np.uint8), cv2.MORPH_OPEN, k)
            lab, n = nd.label(m)
            if n > 1:
                size = nd.sum(m, lab, range(1, n + 1))
                m = np.isin(lab, 1 + np.where(size > size.max() * .06)[0]).astype(np.uint8)
            return q * (cv2.dilate(m, np.ones((5, 5), np.uint8)) > 0)[..., None]
        body, out = trim(body), [(L, trim(q)) for L, q in out]
        for A in arms:
            if A['back']:
                A['lay'] = trim(A['lay'], cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (4 * t + 1, 4 * t + 1)))
    if 'patch' in row:                        # what the near arm hid all along: the same part of the neighbour view, set behind
        for q in row['patch']:
            body = body + lend(q) * (1 - body[..., 3:4] / 255)
    return out, arms, body


def feet(L, lay, H, side):
    """hip, knee, ankle, toe of a leg from its outline"""
    a = lay[..., 3] > 128
    ys, xs = np.where(a)
    if not len(ys):
        return None
    fy = ys.max()
    s = ys > fy - H * .07
    x0, x1 = xs[s].min(), xs[s].max()
    hip = np.array(L['hip'], float)
    ax = x0 + (x1 - x0) * (.5 + .22 * side)    # the ankle sits over the heel, and the heel is on the right in every side view
    ank = np.array([ax, fy - H * .085])
    toe = np.array([x0 + (x1 - x0) * (.5 - .45 * side), fy - H * .01])
    kn = L.get('knee')
    if kn is None:
        my = hip[1] + (ank[1] - hip[1]) * .52
        r = np.abs(ys - my) < H * .025
        kx = xs[r].mean() if r.any() else (hip[0] + ank[0]) / 2
        kn = (.35 * (hip[0] + (ank[0] - hip[0]) * .52) + .65 * kx - side * H * .012, my)
    return [hip, np.array(kn, float), ank, toe]


def knee(h0, k0, a0, h, a, side, back):
    """the knee for a hip at h and an ankle at a, keeping the length of thigh and shin as far as the view allows"""
    def parts(p, q, l1, l2):
        d = np.maximum(1e-6, np.hypot(*(q - p)))
        t = np.clip((l1 * l1 - l2 * l2 + d * d) / (2 * d), .15 * d, .85 * d)
        return d, t, np.sqrt(max(0., l1 * l1 - t * t))
    l1, l2 = np.hypot(*(k0 - h0)), np.hypot(*(a0 - k0))
    d0 = a0 - h0
    n0 = np.array([d0[1], -d0[0]]) / np.hypot(*d0)
    b0 = (k0 - h0) @ n0
    t0 = ((k0 - h0) @ d0) / (d0 @ d0)
    d, t, b = parts(h, a, l1 * 1.02, l2 * 1.02)
    u = (a - h) / d
    n = np.array([u[1], -u[0]])               # points to the right when the leg hangs down; the front is left
    want = b if back else -b
    bend = b0 + (want - b0) * side * .8
    tt = t0 * d + (t - t0 * d) * side
    return h + u * tt + n * bend


def step(ph, duty):
    """foot along the way (+1 front .. -1 back), its lift 0..1 and the turn of the foot (toe down < 0)"""
    ph %= 1
    if ph < duty:
        q = ph / duty
        return 1 - 2 * q, 0., (1 - q / .15 if q < .15 else 0.) * .5 - (sm((q - .72) / .28) * .75)
    s = (ph - duty) / (1 - duty)
    return -1 + 2 * float(sm(s)), float(np.sin(np.pi * s) ** .8), float(-.75 + 1.25 * sm(s * 1.15))


def outline(shape, pts):
    """1 inside the outline (cell coordinates), soft over a pixel"""
    g = np.zeros(shape[:2], np.float32)
    cv2.fillPoly(g, [np.int32(np.round(np.add(pts, PAD)))], 1)
    return cv2.GaussianBlur(g, (0, 0), .6)[..., None]


class Fig:
    """one facing of a jointed monster"""

    def __init__(s, typ, R, r, row, im, H, foot, tv):
        s.R, s.r, s.row, s.H, s.foot, s.tv, s.im = R, r, row, H, foot, np.array(tv, float), im
        ln = np.hypot(*tv)
        s.ux, s.uy = tv[0] / ln, tv[1] / ln
        s.side = abs(s.ux)
        s.f = s.tv / R['tilepx']                                                  # forward, 1 = the length of a side step
        s.y, s.x = np.mgrid[0:im.shape[0], 0:im.shape[1]].astype(float)
        P = PAD
        s.arms = [dict(A, j=[(x + P, y + P) for x, y in A['j']], poly=[(x + P, y + P) for x, y in A['poly'] or []], w=max(max(q) if isinstance(q, tuple) else q for q in A['r'])) for A in (JOINTS.get(typ) or [[]] * 5)[r]]
        s.legs, s.arms, s.body = split(im, row, s.arms, H, R.get('lender'))
        if 'base' in row:                         # the hips end in a rounded stone, not in the cut of a thigh
            s.body = s.body * outline(im.shape, [(-P, -P), *row['base'], (im.shape[1], -P)])
        for A in s.arms:
            A['c'] = Chain(A['j'], im.shape[:2])
        L2 = []
        for L, lay in s.legs:
            if 'copy' in L:
                c = L['copy']
                lay = cv2.warpAffine(lay, np.float32([[1, 0, c[0]], [0, 1, c[1]]]), (lay.shape[1], lay.shape[0])) * np.float32([.8, .8, .8, 1])
                L = dict(L, hip=(L['hip'][0], L['hip'][1]))
            if 'keep' in L:                       # dark slivers of what stood beside the leg go
                lay = lay * outline(im.shape, L['keep'])
            if 'slant' in L:                      # the thigh of a borrowed leg leans in to this hip, the foot stays
                y0, k = L['slant'][0] + P, L['slant'][1]
                lay = cv2.remap(lay, np.float32(s.x - k * np.maximum(0, y0 - s.y)), np.float32(s.y), cv2.INTER_LINEAR)
            j = feet(L, lay, H, s.side)
            if j is not None:
                L2.append(dict(L, lay=lay, j=j, c=Chain(j, im.shape[:2])))
        s.legs = L2
        s.top, s.cx, s.chest = row['top'], row['cx'], row['chest']
        s.hipy = np.mean([L['j'][0][1] for L in L2]) if L2 else row['chest'] + H * .2
        # which leg an arm goes with: the one on its side of the body
        real = [L for L in L2 if 'drop' not in L]
        for A in s.arms:
            if not real:
                A['ph'] = 0
            elif s.r == 2:
                A['ph'] = real[-1 if A['back'] else 0]['ph']
            else:
                A['ph'] = min(real, key=lambda L: (L['j'][0][0] - A['j'][0][0]) ** 2)['ph']

    def torso(s, p):
        """how the body moves at any point: hips, spine, shoulders, neck and head, and loose parts"""
        H, N = s.H, s.row.get('nodes', {})
        pel, lean, twist = p.get('pel', (0, 0)), p.get('lean', 0), p.get('twist', 0)
        tilt, br, head = p.get('tilt', 0), p.get('chest', 0), p.get('head', (0, 0, 0))

        def f(x, y):
            u = sm((s.hipy + H * .04 - y) / max(1., s.hipy + H * .04 - s.top - H * .08))     # 0 at the hips, 1 at the shoulders
            low = np.clip((s.foot - y) / max(1., s.foot - s.hipy), 0, 1) if s.R['kind'] == 'quad' else 1
            dx = pel[0] * H * low + s.f[0] * lean * H * u
            dy = pel[1] * H * low + s.f[1] * lean * H * u * .6
            dy = dy + tilt * (x - s.cx) * (2 * u - 1) * (1 - .55 * s.side)                    # shoulders tip against the hips
            for A in s.arms:                                                                  # a shoulder goes with its arm
                if A['name'] == 'tail':
                    continue
                c = A['j'][0]
                w = bump((c[0], c[1], H * .17, H * .2), x, y)
                k = np.cos(TAU * A['ph'])
                dx = dx - s.f[0] * twist * k * H * w
                dy = dy - s.f[1] * twist * k * H * w - br * .9 * H * w
            if br:                                                                            # ribs widen, nothing else
                w = np.exp(-((y - s.chest) / (H * .11)) ** 2)
                dx = dx + np.clip((x - s.cx) / (H * .22), -1, 1) * br * 1.1 * H * w
            for name, vals in p.get('node', {}).items():
                for i, c in enumerate(N.get(name, [])):
                    v = vals[i % len(vals)] if isinstance(vals, list) else vals
                    w = bump(c, x, y)
                    dx, dy = dx + v[0] * H * w, dy + v[1] * H * w
            for c in N.get('head', []) + N.get('cap', []):                                    # the head turns on the neck
                ry = c[3] if len(c) > 3 else c[2]
                nx, ny = c[0] + s.R.get('neck', .35) * c[2] * s.side, c[1] + ry * .8
                w = sm((1.12 - np.hypot((x - c[0]) / (c[2] * 1.15), (y - c[1]) / (ry * 1.15))) / .5)
                a = np.radians(head[0])
                dx = dx + w * ((x - nx) * (np.cos(a) - 1) - (y - ny) * np.sin(a) + head[1] * H)
                dy = dy + w * ((x - nx) * np.sin(a) + (y - ny) * (np.cos(a) - 1) + head[2] * H)
            return dx, dy
        return f

    def render(s, p, walking):
        H, t = s.H, s.torso(p)
        at = lambda q: np.array(t(np.float64(q[0]), np.float64(q[1])), float)
        fr = np.zeros_like(s.im)
        legs = [L for L in s.legs if ('drop' not in L if walking else 'copy' not in L)]
        for A in s.arms:
            if A['back']:
                fr = over(fr, push(A['lay'], s.arm(A, p, at)))
        for i, L in reversed(list(enumerate(legs))):
            hip, kn, ank, toe = L['j']
            d, pitch = p['foot'](L, i) if 'foot' in p else ((0, 0), 0)
            hd = at(hip) + s.f * p.get('hips', 0) * H * np.cos(TAU * (p.get('p', 0) + L['ph']))
            H1, A1 = hip + hd, ank + np.array(d, float)
            K1 = knee(hip, kn, ank, H1, A1, s.side, L.get('hind'))
            if s.side < .5:
                K1 = kn + (hd + A1 - ank) / 2 + np.array([0, -.35 * max(0., ank[1] - A1[1])])
            T1 = A1 + rot(toe - ank, pitch * s.side)
            fr = over(fr, push(L['lay'], L['c'].field([H1, K1, A1, T1])))
        D = np.stack(t(s.x, s.y), -1)
        fr = over(fr, push(s.body, D))
        for A in s.arms:
            if not A['back']:
                fr = over(fr, push(A['lay'], s.arm(A, p, at)))
        return fr

    def arm(s, A, p, at):
        """shoulder follows the body; elbow and hand go forward/up by shares of the height; the weapon turns in the hand"""
        q = p.get('arm', {}).get(A['name']) or {}
        if callable(q):
            q = q(A)
        H = s.H
        fw, up, turn, out = q.get('fw', 0), q.get('up', 0), q.get('turn', 0), q.get('out', 0)
        j = A['j']
        j = [np.array(v, float) for v in j]
        sd = at(j[0])
        sgn = np.sign(j[0][0] - s.cx) or 1
        mv = s.f * fw * H + np.array([0, -up * H]) + np.array([sgn * out * H * (1 - .6 * s.side), 0])
        to = [j[0] + sd, None, None]
        E = j[1] + sd + mv * .42 + np.array([sgn * abs(up) * .25 * H * (1 - s.side), 0])
        hd = j[2] + sd * .9 + mv
        l1, l2 = np.hypot(*(j[1] - j[0])), np.hypot(*(j[2] - j[1]))
        for v, o, l in ((E, to[0], l1),):                   # bones keep their length, a little shorter when they point at the viewer
            d = np.hypot(*(v - o))
            v[:] = o + (v - o) / max(d, 1e-6) * np.clip(d, l * .84, l * 1.03)
        d = np.hypot(*(hd - E))
        hd = E + (hd - E) / max(d, 1e-6) * np.clip(d, l2 * .8, l2 * 1.04)
        to[1], to[2] = E, hd
        if len(j) > 3:
            to.append(hd + rot(j[3] - j[2], turn * (1 if s.r < 4 else -1)))
        return A['c'].field(to)


def spider_layers(im, row, legs, H):
    """each leg is the pixels nearest to its own line"""
    h, w = im.shape[:2]
    y, x = np.mgrid[0:h, 0:w].astype(float)
    solid = im[..., 3] > 200
    body = np.zeros((h, w), bool)
    for cx, cy, rx, ry in row['body']:
        body |= ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1
    d = np.array([np.minimum(seg(x, y, a, b)[0], seg(x, y, b, c)[0]) for _, (a, b, c) in legs])
    near, ok = np.argmin(d, 0), ~body & (d.min(0) < 6)
    out = []
    for i, (ph, j) in enumerate(legs):
        m = ok & (near == i)
        lay = im * m[..., None]
        own = m & solid
        if own.any():
            e, (iy, ix) = nd.distance_transform_edt(~own, return_indices=True)
            hid = ~m & solid & (e < 4) & body
            lay[hid] = im[iy[hid], ix[hid]] * [.8, .8, .8, 1]
        out.append(dict(ph=ph, j=[np.array(p, float) for p in j], lay=lay, c=Chain(j, (h, w))))
    legall = ok
    return out, im * (~legall | nd.binary_dilation(~legall & solid))[..., None]


class Bug(Fig):
    def __init__(s, typ, R, r, row, im, H, foot, tv):
        s.R, s.r, s.row, s.H, s.foot, s.tv, s.im = R, r, row, H, foot, np.array(tv, float), im
        ln = np.hypot(*tv)
        s.ux, s.uy, s.side = tv[0] / ln, tv[1] / ln, abs(tv[0] / ln)
        s.f = s.tv / R['tilepx']
        s.y, s.x = np.mgrid[0:im.shape[0], 0:im.shape[1]].astype(float)
        s.arms = []
        s.legs, s.body = spider_layers(im, row, [(ph, [(x + PAD, y + PAD) for x, y in j]) for ph, j in SPIDER[r]], H)
        s.top, s.cx, s.chest, s.hipy = row['top'], row['cx'], row['chest'], foot

    def render(s, p, walking):
        t = lambda x, y: s.node(p, x, y)
        fr = np.zeros_like(s.im)
        for i, L in sorted(enumerate(s.legs), key=lambda q: q[1]['j'][2][1]):
            a, b, c = L['j']
            d, up = p['foot'](L, i) if 'foot' in p else ((0, 0), 0)
            d = np.array(d, float)
            A1 = a + np.array(t(a[0], a[1]))
            C1 = c + d + np.array([0, -up * s.H])
            B1 = b + (A1 - a) * .6 + d * .45 + np.array([0, -up * s.H * 1.25])     # the knee rises first, the tip follows
            fr = over(fr, push(L['lay'], L['c'].field([A1, B1, C1])))
        return over(fr, push(s.body, np.stack(np.broadcast_arrays(*t(s.x, s.y)), -1)))

    def node(s, p, x, y):
        dx, dy = p.get('pel', (0, 0))[0] * s.H + 0 * x, p.get('pel', (0, 0))[1] * s.H + 0 * y
        for name, v in p.get('node', {}).items():
            for c in s.row['nodes'].get(name, []):
                w = bump(c, x, y)
                dx, dy = dx + v[0] * s.H * w, dy + v[1] * s.H * w
        return dx, dy


def whole(R, row, im, H, foot, tv, what, t):
    """slimes and ghosts: the whole picture bends"""
    h, w = im.shape[:2]
    y, x = np.mgrid[0:h, 0:w].astype(float)
    top, cx, N = row['top'], row['cx'], row.get('nodes', {})
    ln = np.hypot(*tv)
    ux, uy = tv[0] / ln, tv[1] / ln
    s, s2 = np.sin(TAU * t), np.sin(TAU * (t - .18))
    if R['kind'] == 'blob':
        v = np.clip((foot - y) / H, 0, 1)
        if what == 'walk':                    # gather, stretch forward, land: the rim stays on the ground until the push
            k = R['walk']
            hop = k['hop'] * H * max(0., np.sin(TAU * (t - .08))) ** 1.5
            dx = (x - cx) * k['squash'] * .6 * s + ux * k['lean'] * H * np.sin(TAU * (t + .1)) * v
            dy = -H * k['squash'] * s * v - hop
        else:                                 # the belly gives, the rim on the ground does not move
            k = R[what]
            dx = -(x - cx) * k['squash'] * .9 * s * v * (1 - v) * 2.2 + k['sway'] * H * s2 * v * v * 1.6 + ux * k.get('lean', 0) * H * v * v
            dy = H * k['squash'] * s * v * v + k.get('low', 0) * H * v
            for c in N.get('leaf', []):
                b = bump(c, x, y)
                dx, dy = dx + .035 * H * np.sin(TAU * (t - .3)) * b, dy + .03 * H * np.sin(TAU * (2 * t - .3)) * b
    else:
        v = np.clip((y - top - H * .3) / (H * .7), 0, 1)
        k = R['walk' if what == 'walk' else what]
        if what == 'walk':                    # glides: leans in, the robe streams behind and ripples faster
            dx = -ux * k['trail'] * H * v ** 1.6 + ux * k['lean'] * H * (1 - v) + k['wave'] * H * v ** 1.3 * np.sin(TAU * t - (y - top) / H * 5)
            dy = k['float'] * H * s - uy * .02 * H * v
        else:
            dx = k['wave'] * H * v ** 1.4 * np.sin(TAU * t - (y - top) / H * 4.2) + k['sway'] * H * s2 * (1 - v) + ux * k.get('lean', 0) * H * (1 - v)
            dy = k['float'] * H * s + 0 * y
        for i, c in enumerate(N.get('hand', [])):
            b, q = bump(c, x, y), np.sin(TAU * (t - .2 - .45 * i))
            dx, dy = dx + (.016 * q + ux * k.get('hand', 0)) * H * b, dy + (.028 * q - k.get('hand', 0)) * H * b
        for c in N.get('head', []):
            b = bump(c, x, y)
            dx, dy = dx + .016 * H * np.sin(TAU * (t - .35)) * b, dy + .008 * H * np.sin(TAU * (2 * t)) * b
    return push(im, np.stack(np.broadcast_arrays(dx, dy), -1))


def strip(fs, fx, fy, q):
    """one motion in one facing: its frames side by side in cells just big enough, the foot point kept. -> [frames, w, h, foot x, y], the picture as webp"""
    a = np.max([f[..., 3] for f in fs], 0) > 6
    ys, xs = np.where(a)
    x0, x1, y0, y1 = max(0, xs.min() - 1), min(a.shape[1], xs.max() + 2), max(0, ys.min() - 1), min(a.shape[0], ys.max() + 2)
    out = []
    for f in fs:
        c = f[y0:y1, x0:x1]
        al = c[..., 3:4]
        c = np.concatenate([np.clip(np.where(al > 0, c[..., :3] * 255 / np.maximum(al, 1), 0), 0, 255), al], -1).round().astype(np.uint8)
        c[c[..., 3] < 4] = 0
        out.append(c)
    b = io.BytesIO()
    Image.fromarray(np.concatenate(out, 1)).save(b, 'WEBP', quality=q, method=5)
    return [len(fs), int(x1 - x0), int(y1 - y0), round(float(fx - x0), 1), round(float(fy - y0), 1)], b.getvalue()


def clean(f):
    """crumbs left in the air beside a cut go"""
    lab, n = nd.label(f[..., 3] > 90, np.ones((3, 3)))
    if n > 1:
        size = nd.sum(np.ones(lab.shape), lab, range(1, n + 1))
        bad = np.isin(lab, 1 + np.where(size < size.max() * .014)[0])
        if bad.any():
            f = f * ~(nd.binary_dilation(bad, iterations=2) & ~nd.binary_dilation((lab > 0) & ~bad))[..., None]
    return f


def pack(five, typ):
    """art/mobs/mo/<type>.pack: every strip as its own webp, one after another. meta: per motion five rows [frames, w, h, foot x, y, from, bytes]"""
    D, blob = {}, b''
    for an in five[0]:
        D[an] = []
        for r in range(5):
            m, b = five[r][an]
            D[an].append(m + [len(blob), len(b)])
            blob += b
    open(f'{OUT}/{typ}.pack', 'wb').write(blob)
    return D


def painted(typ, m, an):
    """the painted cells of one motion, premultiplied and padded; the foot point"""
    sheet = np.asarray(Image.open(os.path.join(SRC, 'soft' if m.get('rim') == 'soft' else '', f'{typ}_{an}.webp')).convert('RGBA')).astype(np.float32).copy()
    if typ == 'bscorp' and an == 'die':       # cut again, see tools/fix_mob_die.py
        sheet = np.asarray(Image.open(f'{OUT}/bscorp_die.webp').convert('RGBA')).astype(np.float32).copy()
        m = dict(m, die=[5, 239, 163, 113.1, 160])
    sheet[..., :3] *= sheet[..., 3:4] / 255
    return AT.cells(sheet, m[an], PAD, AT.LEND.get(typ) if an == 'atk' else None), m[an][3] + PAD, m[an][4] + PAD


def size(im, k, fx, fy):
    """the same frame at the body size of the standing pose, the foot point kept"""
    if k == 1:
        return im
    M = np.float32([[k, 0, fx - k * fx], [0, k, fy - k * fy]])
    return np.clip(cv2.warpAffine(im, M, (im.shape[1], im.shape[0]), flags=cv2.INTER_CUBIC), 0, 255)


# painted smaller in the attack and falling sheets than when standing: brought to the same body size [attack, fall]
BIG = {'slime': (1.13, 1.06), 'mushr': (1.07, 1), 'spider': (1.22, 1.15), 'ogre': (1.07, 1), 'sgolem': (1.03, 1), 'skel': (1.04, 1), 'goblin': (1.04, 1), 'orc': (1.05, 1)}


def fight(typ, m, r, G, po, ref):
    """the attack strip of one facing (columns as in AT.ATK) and the painted fall"""
    H = float(m['h'])
    A, fx, fy = painted(typ, m, 'atk')
    ux, uy = np.array(TRAVEL[r]) / np.hypot(*TRAVEL[r])
    ix, iy = m['idle'][3] + PAD, m['idle'][4] + PAD
    big = BIG.get(typ, (1, 1))
    T = AT.tone(A[r], ref)
    P, R = [], []
    for col in [c for k in AT.ATK[typ] for c in k]:
        if col[0] == 'r':
            f = clean(G.render(getattr(po, col[1])(G, col[2]), False))
            R.append(f)
            P.append(None)
        else:
            q, k = AT.SWAP.get(typ, {}).get((r, col[1]), (r, col[1]))
            im = np.clip(size(A[q][k], big[0], fx, fy) * T, 0, 255)
            P.append(AT.bend(im, H, fy, AT.SIDE[r], ux, *col[2:], G is not None and G.R['kind'] == 'biped' and typ != 'mushr', push))
    # both kinds on one canvas, foot on foot
    h = max(A[0][0].shape[0], *(f.shape[0] for f in R)) if R else A[0][0].shape[0]
    w = max(A[0][0].shape[1], *(f.shape[1] for f in R)) if R else A[0][0].shape[1]
    W, Hh, X, Y = 2 * w, 2 * h, w, h + h // 2
    out, i = [], 0

    def put(f, x, y):
        return cv2.warpAffine(f, np.float32([[1, 0, X - x], [0, 1, Y - y]]), (W, Hh), flags=cv2.INTER_LINEAR if (x % 1 or y % 1) else cv2.INTER_NEAREST)
    for f in P:
        if f is None:
            out.append(put(R[i], round(ix), round(iy)))
            i += 1
        else:
            out.append(put(f, round(fx), round(fy)))
    D, dx, dy = painted(typ, m, 'die')
    return strip(out, X, Y, 86), strip([np.clip(size(f, big[1], dx, dy) * T, 0, 255) for f in D[r]], dx, dy, 86)


def facing(a):
    typ, M, r = a
    R, m = RIGS[typ], M[typ]
    n, cw, ch, fx, fy = m['idle']
    p = os.path.join(SRC, 'soft' if m.get('rim') == 'soft' else '', f'{typ}_idle.webp')
    sheet = np.asarray(Image.open(p).convert('RGBA'))
    sc = R['px'] / m['h']                     # source pixels -> game pixels
    def lender(q):
        r2, i, dx, dy = q                     # facing, which leg (or an outline), where to
        z = shift(R['rows'][r2])
        c = sheet[r2 * ch:(r2 + 1) * ch, :cw].astype(np.float32).copy()
        c[..., :3] *= c[..., 3:4] / 255
        c = cv2.copyMakeBorder(c, PAD, PAD, PAD, PAD, cv2.BORDER_CONSTANT, value=(0, 0, 0, 0))
        g = np.zeros(c.shape[:2], np.uint8)
        cv2.fillPoly(g, [np.int32(z['legs'][i]['poly'] if isinstance(i, int) else np.add(i, PAD))], 1)
        return cv2.warpAffine(c * (g > 0)[..., None], np.float32([[1, 0, dx], [0, 1, dy]]), (c.shape[1], c.shape[0]))
    R = dict(R, tilepx=45.2 / sc, lender=lender)
    row = R['rows'][r]
    k = row.get('k', 0)
    cell = sheet[r * ch:(r + 1) * ch, k * cw:(k + 1) * cw].astype(np.float32).copy()
    for x0, y0, x1, y1 in row.get('erase', []):
        cell[y0:y1, x0:x1] = 0
    if 'crease' in row:                       # a darker gap where the head would melt into the shoulder at game size
        g = np.zeros((ch, cw), np.float32)
        cv2.polylines(g, [np.int32(row['crease'])], False, 1, 5, cv2.LINE_AA)
        cell[..., :3] *= 1 - .55 * cv2.GaussianBlur(g, (0, 0), 1.3)[..., None]
    cell[..., :3] *= cell[..., 3:4] / 255
    im = cv2.copyMakeBorder(cell, PAD, PAD, PAD, PAD, cv2.BORDER_CONSTANT, value=(0, 0, 0, 0))
    q = shift(row)
    H, foot = float(m['h']), fy + PAD
    tv = [v / sc for v in TRAVEL[r]]
    if R['kind'] in ('blob', 'spirit'):
        out = {w: strip([whole(R, q, im, H, foot, tv, w, i / n) for i in range(n)], fx + PAD, foot, 84) for w, n in (('idle', 10), ('guard', 8), ('walk', R.get('nw', 8)))}
        out['atk'], out['die'] = fight(typ, m, r, None, None, im)
        return out
    G = (Bug if R['kind'] == 'bug' else Fig)(typ, R, r, q, im, H, foot, tv)
    po = PO.POSES[typ]
    nw = R.get('nw', 8)
    idle = [po.idle(G, i / 5, 0) for i in range(6)] + [po.idle(G, 0, g) for g in (.14, .4, .7, .92, 1, -.14, -.4, -.7, -.92, -1)]
    S = {'idle': [G.render(p, False) for p in idle], 'guard': [G.render(po.guard(G, i / 5), False) for i in range(6)],
         'walk': [G.render(po.walk(G, i / nw, step), True) for i in range(nw)]}
    if R['kind'] == 'biped' and typ != 'mushr':
        S['guard'] += [G.render(po.rec(G, i / 4), False) for i in range(4)]
    if typ in HIT:
        S['hit'] = [G.render(po.hit(G, i), False) for i in range(4)]
    if R['kind'] == 'biped':
        S = {w: [clean(f) for f in v] for w, v in S.items()}
    out = {w: strip(v, fx + PAD, foot, 84) for w, v in S.items()}
    out['atk'], out['die'] = fight(typ, m, r, G, po, im)
    return out


HIT = ('sgolem', 'ogre', 'skel')              # trial of a struck pose of their own: stone, giant, shield (and bscorp: machine)


def machine(M):
    """the bronze scorpion keeps its painted sheets; only a struck pose is added, and the mended fall"""
    m, five = M['bscorp'], []
    I, ix, iy = painted('bscorp', m, 'idle')
    D, dx, dy = painted('bscorp', m, 'die')
    for r in range(5):
        ux, uy = np.array(TRAVEL[r]) / np.hypot(*TRAVEL[r])
        five.append({'hit': strip(AT.scorpion(I[r][0], r, float(m['h']), iy, ux, uy, PAD, push, bump), ix, iy, 84), 'die': strip(D[r], dx, dy, 88)})
    return dict(pack(five, 'bscorp'), fam='machine')


def shift(row):
    """cell coordinates -> padded coordinates"""
    P = PAD
    q = dict(row, top=row['top'] + P, cx=row['cx'] + P, chest=row.get('chest', 0) + P)
    q['nodes'] = {n: [(c[0] + P, c[1] + P) + tuple(c[2:]) for c in cs] for n, cs in row.get('nodes', {}).items()}
    q['body'] = [(a + P, b + P, c, d) for a, b, c, d in row.get('body', [])]
    if 'legs' in row:
        q['legs'] = [dict(L, poly=[(x + P, y + P) for x, y in L['poly']], hip=(L['hip'][0] + P, L['hip'][1] + P),
                          **({'under': [(x + P, y + P) for x, y in L['under']]} if 'under' in L else {})) for L in row['legs']]
    return q


def main():
    M = json.load(open(os.path.join(SRC, 'meta.json')))
    os.makedirs(OUT, exist_ok=True)
    mp = os.path.join(OUT, 'meta.js')
    D = json.loads(open(mp).read().split('=', 1)[1].rstrip(';\n')) if os.path.exists(mp) else {}
    types = sys.argv[1:] or list(RIGS) + ['bscorp']
    if 'bscorp' in types:
        types.remove('bscorp')
        D['bscorp'] = machine(M)
    with Pool(min(4, os.cpu_count() or 1)) as pool:
        res = pool.map(facing, [(t, M, r) for t in types for r in range(5)], 1)
        for i, t in enumerate(types):
            R, d = RIGS[t], pack(res[i * 5:i * 5 + 5], t)
            W, K, c = R['walk'], [], 0
            for k in AT.ATK[t]:               # first column and number of columns of each of the six keys
                K.append([c, len(k)])
                c += len(k)
            D[t] = dict(d, key=K, per=R['idle']['per'], cyc=round(W.get('cyc') or 2 * W['A'] / W['duty'], 3), fam=R['fam'], **({'loop': 1} if R['kind'] in ('blob', 'spirit') else {}))
            px = {a: round(sum(q[0] * q[1] * q[2] for q in d[a]) * 4 / 1e6, 1) for a in d}
            print(t, px, round(sum(px.values()), 1), 'MB open,', round(os.path.getsize(f'{OUT}/{t}.pack') / 1e6, 2), 'MB file')
    open(mp, 'w').write('window.MOBMO_META=' + json.dumps(D, separators=(',', ':'), sort_keys=True) + ';\n')


if __name__ == '__main__':
    main()
