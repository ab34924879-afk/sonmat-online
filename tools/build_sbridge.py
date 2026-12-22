"""Cut the painted stone footbridge into game layers: python3 tools/build_sbridge.py raw.png art/field
raw.png is the painted-over guide of sbridge_guide.py on flat magenta. Writes sbridge.webp (the whole bridge, then thin parapet
slices that are drawn again over whoever stands behind them) and sbridge.js (window.SBRIDGE_META: cell rects and offsets in game px)."""
import sys, json, os
import numpy as np
from PIL import Image, ImageDraw
from sbridge_guide import W, H, K, L, IN, OUT, RH, CX, CY, HW, HH, z, p
S = 2          # stored px per game px
STEP = .48     # slice length along the bridge, tiles

def key(path):
    a = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    m = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
    al = 1 - np.clip((m - 24) / 200.0, 0, 1)
    fg = np.clip((a - (1 - al[..., None]) * np.array([255, 0, 255], np.float32)) / np.maximum(al[..., None], 1e-3), 0, 255)
    # leftover pink on soft edges: red and blue never above what grey stone or green moss would have
    lim = fg[..., 1] * 1.12 + 6
    fg[..., 0] = np.minimum(fg[..., 0], lim); fg[..., 2] = np.minimum(fg[..., 2], fg[..., 1] * 1.04 + 4)
    al[al < .08] = 0
    return np.dstack([fg, al * 255])

def feather(a):
    """the first and last flagstones break up into the path instead of ending on a ruler line"""
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    # screen -> (t, s) on the deck plane (the ends are at height ~0)
    u, v = (xx - CX) / K / HW, (yy - CY) / K / HH
    t, s = (u + v) / 2, (v - u) / 2
    rng = np.random.default_rng(5)
    n = np.asarray(Image.fromarray((rng.random((26, 38)) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)) / 255.0
    edge = L / 2 - np.abs(s)
    f = np.clip((edge - .05 - n * .55) / .16, 0, 1)
    on = (np.abs(t) < IN - .02) & (np.abs(s) > L / 2 - .8)
    # the near parapet stands up in front of this strip of the deck: leave its stones whole
    ss = np.linspace(-L / 2 - .3, L / 2 + .3, 60)
    m = Image.new('L', (W, H), 0)
    ImageDraw.Draw(m).polygon([p(IN, q, z(q) + RH + 1) for q in ss] + [p(OUT + .3, q, -14) for q in ss[::-1]], fill=255)
    on &= np.asarray(m) == 0
    a[..., 3] = np.where(on, a[..., 3] * f, a[..., 3])

def main(raw, out):
    a = key(raw); feather(a)
    im = Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA')
    # premultiplied resize keeps the edges clean
    pm = a.copy(); pm[..., :3] *= pm[..., 3:] / 255
    w, h = round(W * S / K), round(H * S / K)
    ch = [np.asarray(Image.fromarray(pm[..., k]).resize((w, h), Image.LANCZOS)) for k in range(4)]
    al = np.clip(ch[3], 0, 255); rgb = np.stack([c * 255 / np.maximum(al, 1) for c in ch[:3]], -1)
    sm = Image.fromarray(np.dstack([rgb, al]).clip(0, 255).astype(np.uint8), 'RGBA')
    k = S / K
    q = lambda t, s, hh: tuple(v * k for v in p(t, s, hh))
    cells = []
    def cut(poly=None):
        c = sm
        if poly:
            m = Image.new('L', sm.size, 0); ImageDraw.Draw(m).polygon(poly, fill=255)
            c = Image.composite(sm, Image.new('RGBA', sm.size), m)
        bb = c.getchannel('A').point(lambda v: 255 if v > 6 else 0).getbbox()
        return (c.crop(bb), bb) if bb else None
    body = cut(); parts = [(body, None)]
    n = round(L / STEP)
    for side in (-1, 1):
        for i in range(n):
            s0, s1 = -L / 2 + i * STEP, -L / 2 + (i + 1) * STEP
            if side < 0 and abs((s0 + s1) / 2) < 3: continue   # only water behind the far parapet there
            e0, e1 = (s0 - 1.2 if i == 0 else s0 - .03), (s1 + 1.2 if i == n - 1 else s1 + .03)
            t0, t1 = (IN, OUT) if side > 0 else (-OUT, -IN)
            if side > 0: poly = [q(t0, e0, z(s0) + RH + 1.5), q(t0, e1, z(s1) + RH + 1.5), q(t1 + .5, e1, z(s1) + RH - 6), q(t1 + .5, e1, -14), q(t1 + .5, e0, -14), q(t1 + .5, e0, z(s0) + RH - 6)]
            else: poly = [q(t0 - .2, e0, z(s0) + RH + 5), q(t0 - .2, e1, z(s1) + RH + 5), q(t1, e1, z(s1) + RH), q(t1, e1, z(s1)), q(t1, e0, z(s0)), q(t1, e0, z(s0) + RH)]
            c = cut(poly)
            if c: parts.append((c, [side, round((s0 + s1) / 2, 3)]))
    aw = max(c.width for (c, _), _ in parts); x = y = rh = 0; pos = []
    for (c, _), _ in parts:
        if x + c.width > aw: x, y, rh = 0, y + rh + 2, 0
        pos.append((x, y)); x += c.width + 2; rh = max(rh, c.height)
    atlas = Image.new('RGBA', (aw, y + rh))
    for ((c, bb), tag), (px, py) in zip(parts, pos):
        atlas.paste(c, (px, py))
        cells.append([px, py, c.width, c.height, round((bb[0] - CX * k) / S, 2), round((bb[1] - CY * k) / S, 2)] + (tag or []))
    atlas.save(os.path.join(out, 'sbridge.webp'), quality=92, method=6)
    open(os.path.join(out, 'sbridge.js'), 'w').write('window.SBRIDGE_META=' + json.dumps({'S': S, 'cells': cells}, separators=(',', ':')) + ';\n')
    print(atlas.size, len(cells), os.path.getsize(os.path.join(out, 'sbridge.webp')))

main(sys.argv[1], sys.argv[2])
