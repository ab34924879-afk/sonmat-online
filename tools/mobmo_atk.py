"""The fight frames for tools/build_mobmo.py: ready, wind up, blow, follow through and gather, and being struck.

The painted attack pictures stay the keys (and the blow still lands on the same key, see fieldfx/feel2.js). Between two keys the same picture goes on moving:
the body coils back over the hips while the weapon is raised, goes down into the blow, and settles. Where the painted sheet starts and ends in a plain
standing pose, the jointed figure of build_mobmo.py takes over, so guard -> wind up and blow -> guard join up.

ATK[type]: one list per key 0..5, each entry one column of the sheet
  ('p', painted frame, turn back in degrees (< 0 = into the blow), hips down, forward)      shares of the height
  ('r', 'prep' | 'rec', 0..1)                                                              posed by mobmo_poses.py
SWAP: painted frames with a slip of the brush (a second club, a hand on the back) shown by their neighbour instead, {(row, frame): (row, frame)}
"""
import numpy as np

SIDE = [-.45, .85, 1, .85, .45]               # how much a turn over the hips shows in each painted facing, and to which side


def keys(s, back=5., fwd=5., drop=.03, end='rig', two=0):
    """s: the key on which the blow lands"""
    K = [[('r', 'prep', 0), ('r', 'prep', 1)]]
    for k in range(1, s):
        a, b = back * (k - 1) / max(1, s - 1), back * k / max(1, s - 1)
        up = k == s - 1
        K.append([('p', k, a * .4, .3 * drop, 0), ('p', k, b, -.012 if up else .3 * drop, -.02 if up else -.008)])
    if two:                                   # a heavy club is already on its way down before the blow and does not stop where it lands
        K[-1] += [K[-1][-1], ('p', s, -.3 * fwd, .4 * drop, .01)]
        K.append([('p', s + 1, -fwd, 1.2 * drop, .02), ('p', s + 1, -.8 * fwd, 1.3 * drop, .02), ('p', s + 1, -.5 * fwd, drop, .015)])
    else:
        K.append([('p', s, -fwd, drop, .03), ('p', s, -.7 * fwd, 1.15 * drop, .032), ('p', s, -.25 * fwd, .5 * drop, .015)])
    for k in range(s + 1, 6):
        if k == 5 and end == 'rig':
            K.append([('r', 'rec', 0), ('r', 'rec', .3)])
        else:
            K.append([('p', k, -.3 * fwd, .5 * drop, .01), ('p', k, .1 * back, .2 * drop, 0)])
    return K


def low(s, drop, fwd, rise=.02):
    """four legs, eight legs or none: no turn over the hips, they gather and spring"""
    K = []
    for k in range(s):
        a, b = k / s, (k + 1) / s
        K.append([('p', k, 0, drop * a, -fwd * .5 * a), ('p', k, 0, drop * b, -fwd * .5 * b)])
    K.append([('p', s, 0, -rise, fwd), ('p', s, 0, .5 * drop, fwd), ('p', s, 0, .3 * drop, .5 * fwd)])
    for k in range(s + 1, 6):
        K.append([('p', k, 0, .3 * drop, .2 * fwd), ('p', k, 0, 0, 0)])
    return K


ATK = {
    'orc': keys(4, 10, 10, .035),
    'ogre': keys(4, 8, 7, .035, end='paint', two=1),
    'sgolem': keys(4, 6, 7, .045),
    'goblin': keys(4, 6, 6, .025, end='paint'),
    'skel': keys(3, 4, 3, .018),
    'gwolf': low(3, .05, .06),
    'spider': low(3, .10, .10, .03),
    'mushr': low(4, .05, .03),
    'slime': low(3, .12, .05, .06),
    'wraith': low(4, .02, .05),
}
SWAP = {'ogre': {(2, 1): (2, 2), (4, 5): (4, 4), (0, 5): (1, 5)}, 'orc': {(1, 3): (1, 2)}, 'goblin': {(2, 3): (1, 3), (0, 4): (1, 4)}}
# seen from behind, the orc strikes with an empty fist: the cleaver of the neighbour view goes into it. (row, frame), from, outline in the cell, moved by
LEND = {'orc': [((4, 3), (3, 3), [(45, 3), (68, 3), (68, 25), (50, 25)], -2, -16),
                ((4, 4), (2, 4), [(20, 96), (27, 106), (56, 86), (47, 76)], -20, -24)]}


def tone(P, ref):
    """the attack sheets were painted a little darker than the standing pose: one gain per facing brings them to its colours, so nothing flickers"""
    a, b = [q[q[..., 3] > 200][:, :3] for q in (np.concatenate(P, 1), ref)]
    return np.append(np.clip(b.mean(0) / a.mean(0), .92, 1.18), 1).astype(np.float32)


def sm(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def cells(sheet, m, pad, lend=None):
    """the painted frames, padded. A weapon that was cut off at the upper edge of its cell and landed at the foot of the row above is put back"""
    from scipy import ndimage as nd
    n, w, h = m[:3]
    A = [[np.zeros((h + 2 * pad, w + 2 * pad, 4), np.float32) for _ in range(n)] for _ in range(5)]
    for r in range(5):
        for k in range(n):
            A[r][k][pad:pad + h, pad:pad + w] = sheet[r * h:(r + 1) * h, k * w:(k + 1) * w]
    for r in range(4):
        for k in range(n):
            c, nx = A[r][k], A[r + 1][k]
            lab, q = nd.label(c[..., 3] > 110, np.ones((3, 3)))
            for i in range(1, q + 1):
                ys, xs = np.where(lab == i)
                if ys.max() < pad + h - 6 or ys.min() < pad + h * .85:
                    continue
                m = nd.binary_dilation(lab == i, iterations=3) & ~nd.binary_dilation((lab > 0) & (lab != i), iterations=2)
                x0, x1 = xs.min() - 4, xs.max() + 5
                top = np.where((nx[pad:pad + 14, x0:x1, 3] > 128).any(1))[0]
                if len(xs) > 12 and len(top):         # set down on what is left of it
                    dy = pad + top[0] + 1 - ys.max()
                    ly, lx = np.where(m)
                    lay = np.zeros_like(nx)
                    lay[ly + dy, lx] = c[ly, lx]
                    nx[:] = lay + nx * (1 - lay[..., 3:4] / 255)
                c[m] = 0
    if lend:
        import cv2
        for (r, k), (r2, k2), poly, dx, dy in lend:
            g = np.zeros(A[r2][k2].shape[:2], np.uint8)
            cv2.fillPoly(g, [np.int32(poly) + pad], 1)
            lay = np.roll(A[r2][k2] * (g > 0)[..., None], (dy, dx), (0, 1))
            A[r][k] = A[r][k] + lay * (1 - A[r][k][..., 3:4] / 255)
    return A


def bend(im, H, foot, side, ux, turn, drop, fwd, stand, push):
    """the same painted frame, a little further on. The feet stay where they are"""
    h, w = im.shape[:2]
    y, x = np.mgrid[0:h, 0:w].astype(float)
    a = im[..., 3] > 128
    if stand:
        b = a & (y > foot - H * .07) & (y < foot + 3)
        xs = np.where(b.any(0))[0]
        x0, x1 = (xs.min(), xs.max()) if len(xs) else (w * .4, w * .6)
        up = sm((foot - y - .16 * H) / (.34 * H))
        off = np.maximum(x0 - x, x - x1)
        up = np.maximum(up, sm((off - .04 * H) / (.2 * H)) * sm((foot - y) / (.1 * H)))
        leg = np.maximum(np.clip((foot - y) / (.42 * H), 0, 1), sm((off - .04 * H) / (.2 * H)) * sm((foot - y) / (.1 * H)))
        px, py = (x0 + x1) / 2, foot - .42 * H
        t = np.radians(turn * side) * up
        # what is far from the hips (head, weapon) goes a little further than the hips
        t = t * (1 + .35 * np.clip(np.hypot(x - px, y - py) / H - .45, 0, .8))
        dx = (x - px) * (np.cos(t) - 1) - (y - py) * np.sin(t) + ux * fwd * H * up
        dy = (x - px) * np.sin(t) + (y - py) * (np.cos(t) - 1) + drop * H * leg
    else:
        up = np.clip((foot - y) / H, 0, 1.2)
        dx, dy = ux * fwd * H * up ** 1.3, drop * H * up
    return push(im, np.stack([dx, dy], -1))


# bronze scorpion, in cell pixels: the claws; everything above the back is tail
CLAWS = [[(72, 137, 30), (145, 137, 30)], [(59, 130, 30), (127, 137, 30)], [(48, 100, 28), (79, 138, 28)], [(56, 82, 28), (34, 125, 28)], []]


def scorpion(im, r, H, foot, ux, uy, pad, push, bump):
    """a machine: the plates jump back as one, the tail whips the other way and rattles out, the claws snap shut. The feet stay"""
    y, x = np.mgrid[0:im.shape[0], 0:im.shape[1]].astype(float)
    out = []
    for body, tail, claw in ((-.050, .075, 1), (-.036, -.060, .8), (-.014, .034, .4), (-.004, -.012, .1)):
        up = sm((foot - y) / (.42 * H))
        t = np.clip((pad + 92 - y) / 80, 0, 1.1) ** 1.6
        sx = ux if abs(ux) > .3 else .6
        dx, dy = ux * body * H * up + sx * tail * H * t, uy * body * H * up + .018 * H * claw * up + abs(tail) * .25 * H * t
        for i, (cx, cy, cr) in enumerate(CLAWS[r]):
            b = bump((cx + pad, cy + pad, cr), x, y)
            dx, dy = dx - ux * .03 * claw * H * b, dy - (.045 if i else .06) * claw * H * b
        out.append(push(im, np.stack([dx, dy], -1)))
    return out
