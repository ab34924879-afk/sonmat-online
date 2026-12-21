"""Painted shop interiors (b503): python3 -I tools/build_shopint.py work_dir out_dir kind [kind...]
work_dir holds, per kind, the game's own code-drawn interior layers captured at 2x (KIND-B.png floor+back walls+wares,
KIND-C.png counter and front pieces) and gpt-image-2's repaint of them (KIND-out.png, 1024x1024 on flat magenta; the
request was KIND-in.png = B over C on magenta, scaled to fit 94..96% of the square and centred).
The repaint is keyed, registered back onto the captured canvas by matching the room silhouettes' bounding boxes, and
cut with the original layer masks, so the new picture sits exactly where the old one did:
  out_dir/KIND-b.webp = repaint inside B's shape, out_dir/KIND-c.webp = repaint inside C's shape (drawn over the keeper)."""
import sys
import numpy as np
from PIL import Image

def key(a):
    a = a.astype(np.int16); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = np.minimum(r, b) - g
    return np.clip((170 - m) / 90.0, 0, 1)

def bbox(mask):
    ys, xs = np.nonzero(mask); return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1

def main(wd, od, kinds):
    for k in kinds:
        B = Image.open(f'{wd}/{k}-B.png').convert('RGBA'); C = Image.open(f'{wd}/{k}-C.png').convert('RGBA')
        W, H = B.size
        out = np.array(Image.open(f'{wd}/{k}-out.png').convert('RGB'))
        inn = np.array(Image.open(f'{wd}/{k}-in.png').convert('RGB'))
        ai, ao = key(inn) > .5, key(out) > .5
        bi, bo = bbox(ai), bbox(ao)
        # in-square -> canvas: same fit as when the request was made
        S = 1024; sc = min(S / W, S / H) * .96; nw, nh = int(W * sc), int(H * sc); ox, oy = (S - nw) // 2, (S - nh) // 2
        # out bbox -> in bbox -> canvas
        sx = (bi[2] - bi[0]) / (bo[2] - bo[0]); sy = (bi[3] - bi[1]) / (bo[3] - bo[1])
        # canvas px c -> in px: i = ox + c*nw/W ; in px -> out px: o = bo0 + (i - bi0)/s
        fx = nw / W; fy = nh / H
        a_ = fx / sx; c_ = bo[0] + (ox - bi[0]) / sx
        e_ = fy / sy; f_ = bo[1] + (oy - bi[1]) / sy
        rgba = np.dstack([out, (key(out) * 255).astype(np.uint8)])
        P = Image.fromarray(rgba, 'RGBA').transform((W, H), Image.AFFINE, (a_, 0, c_, 0, e_, f_), resample=Image.BICUBIC)
        Pa = np.array(P).astype(np.float32)
        for nm, L in (('b', B), ('c', C)):
            la = np.array(L)[..., 3].astype(np.float32) / 255
            res = Pa.copy()
            # where the repaint is keyed thin but the layer is solid, fall back to the old pixels so no hole opens
            old = np.array(L).astype(np.float32)
            pa = Pa[..., 3:4] / 255
            res[..., :3] = Pa[..., :3] * pa + old[..., :3] * (1 - pa)
            res[..., 3] = la * 255
            Image.fromarray(res.clip(0, 255).astype(np.uint8), 'RGBA').save(f'{od}/{k}-{nm}.webp', 'WEBP', quality=90, method=6)
        print(k, W, H, 'scale', round(sx, 3), round(sy, 3))

if __name__ == '__main__': main(sys.argv[1], sys.argv[2], sys.argv[3:])
