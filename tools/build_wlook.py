"""b410 weapon looks: turn the redrawn frame grids into game sheets.

Each source grid (gpt-image-2 edit of one direction of one animation, 4x2 frames in 600 px cells on a flat magenta
or green backdrop) is keyed to transparency, shrunk to 300 px cells, and every frame is moved so its feet and legs sit
exactly where the class's own sheet has them, so the anchors in sprite/hero-sprites.js and the walk timing still fit.
Idle grids carry the two hit frames in cells 7-8. Sources: project files weapon-look/src/{cls}_{g}_{var}_{anim}_{row}.png
Run from the repository root: python3 -I tools/build_wlook.py SRC_DIR [knight_dagger elf_sword ...]
"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

CH = os.environ.get('WLOOK_BASE', 'art/characters/')  # base sheets the frames are lined up with (b444: the pre-b438 sheets, then tools/build_slim.py)
OUT = 'art/characters/'
ANIMS = {'walk': ('walk8', 8), 'idle': ('idle6', 6), 'hit': ('hit2', 2), 'atk': ('attack8', 8), 'die': ('die5', 5)}
VARS = {('knight', 'dagger'): 'dagger', ('knight', '1h'): 'w1h', ('knight', '2h'): 'w2h', ('mage', '1h'): 's1h', ('mage', '2h'): 's2h', ('elf', 'sword'): 'sword'}
BG = {'magenta': (255, 0, 255), 'green': (0, 255, 0)}

def orig_cells(cls, g, anim, row):
    name, cnt = ANIMS[anim]
    im = Image.open(f'{CH}{cls}_{g}_{name}_claude.webp').convert('RGBA'); C = im.width // cnt; out = []
    for k in range(cnt):
        c = im.crop((k*C, row*C, k*C+C, row*C+C))
        if C == 222:
            z = Image.new('RGBA', (300, 300), (0, 0, 0, 0)); z.alpha_composite(c, (39, 78)); c = z
        out.append(c)
    return out

def key(img, bg):
    a = np.asarray(img.convert('RGB')).astype(np.float32)
    R, G, B = a[..., 0], a[..., 1], a[..., 2]
    s = np.minimum(R, B) - G if bg == 'magenta' else G - np.maximum(R, B)
    # the generator's backdrop is not always pure (e.g. 30,207,53 instead of 0,255,0):
    # measure it on the border and scale the key thresholds to it, or a dull backdrop leaves a haze
    edge = np.concatenate([a[:8].reshape(-1, 3), a[-8:].reshape(-1, 3), a[:, :8].reshape(-1, 3), a[:, -8:].reshape(-1, 3)])
    M = np.median(edge, 0).astype(np.float32)
    sb = (min(M[0], M[2]) - M[1]) if bg == 'magenta' else (M[1] - max(M[0], M[2]))
    if sb < 120: M = np.array(BG[bg], np.float32); sb = 255.
    lo, hi = 60 * sb / 255, 170 * sb / 255
    al = np.clip(1 - (s - lo) / (hi - lo), 0, 1)
    col = np.clip((a - (1 - al)[..., None] * M) / np.maximum(al, 1e-3)[..., None], 0, 255)
    if bg == 'magenta':  # leftover pink fringe: pull red/blue down to the green level where they both overshoot it
        sp = np.minimum(col[..., 0], col[..., 2]) - col[..., 1]; f = np.clip(sp - 40, 0, None) * (al < .98)
        col[..., 0] -= f; col[..., 2] -= f
        # steel that picked up the backdrop (pinkish grey blades): pull red/blue back to the green level on greyish pixels
        mx = col.max(-1); mn = col.min(-1); grey = (mx - mn) < 70
        sp = np.minimum(col[..., 0], col[..., 2]) - col[..., 1]; f = np.clip(sp, 0, None) * .9 * grey
        col[..., 0] -= f; col[..., 2] -= f
    else:
        sp = col[..., 1] - np.maximum(col[..., 0], col[..., 2]); f = np.clip(sp - 20, 0, None) * (al < .98)
        col[..., 1] -= f
    return np.dstack([np.clip(col, 0, 255), al * 255]).astype(np.uint8)

def main_figure(cell):
    """keep the figure (plus anything touching it) and drop specks or bits of a neighbour's weapon"""
    a = cell[..., 3] > 25
    lab, n = ndimage.label(ndimage.binary_dilation(a, iterations=3))
    if n > 1:
        sz = ndimage.sum(a, lab, range(1, n + 1)); k = 1 + int(np.argmax(sz))
        keep = lab == k
        cell = cell.copy(); cell[..., 3] = (cell[..., 3] * keep).astype(np.uint8)
    return cell

def ungrid(path, bg, cnt):
    img = Image.open(path).convert('RGB').resize((2400, 1200), Image.LANCZOS)
    k = Image.fromarray(key(img, bg), 'RGBA').resize((1200, 600), Image.LANCZOS)
    return [main_figure(np.asarray(k.crop(((i % 4)*300, (i//4)*300, (i % 4)*300+300, (i//4)*300+300)))) for i in range(cnt)]

def _pre(M):
    ys = np.where(M.sum(1) >= 3)[0]; b = ys[-1]; h = b - ys[0]; band = M[b - int(h*.2):b+1]
    return b, (band.sum(0) * np.arange(M.shape[1])).sum() / max(1, band.sum())

def align(orig, gen, R=8):
    A = np.asarray(orig)[..., 3] > 100; B = gen[..., 3] > 100
    ys = np.where(A.any(1))[0]
    if len(ys) == 0 or not B.any(): return gen, (0, 0)
    y0 = ys[-1] - int((ys[-1] - ys[0]) * .33); Al = A.copy(); Al[:y0] = 0
    ba, ca = _pre(A); bb, cb = _pre(B); DX, DY = int(round(ca - cb)), int(ba - bb)
    best = (-1e9, DX, DY)
    for dy in range(DY - R, DY + R + 1):
        Bs = np.roll(B, dy, 0)
        for dx in range(DX - R, DX + R + 1):
            Bt = np.roll(Bs, dx, 1)
            sc = (Al & Bt).sum() - .5 * ((~Al[y0:]) & Bt[y0:]).sum()
            if sc > best[0]: best = (sc, dx, dy)
    _, dx, dy = best
    out = np.zeros_like(gen)
    ys0, ys1 = max(0, dy), min(300, 300 + dy); xs0, xs1 = max(0, dx), min(300, 300 + dx)
    out[ys0:ys1, xs0:xs1] = gen[ys0 - dy:ys1 - dy, xs0 - dx:xs1 - dx]
    return out, (dx, dy)

def build(src, cls, g, var):
    bg = 'green' if cls == 'mage' else 'magenta'; tag = VARS[(cls, var)]
    sheets = {a: Image.new('RGBA', (300 * ANIMS[a][1], 2400), (0, 0, 0, 0)) for a in ANIMS}
    shifts = []
    for row in range(8):
        for a in ('walk', 'idle', 'atk', 'die'):
            p = f'{src}/{cls}_{g}_{var}_{a}_{row}.png'
            if a == 'idle':
                fr = ungrid(p, bg, 8); parts = [('idle', fr[:6]), ('hit', fr[6:8])]
            else:
                parts = [(a, ungrid(p, bg, ANIMS[a][1]))]
            for an, frames in parts:
                o = orig_cells(cls, g, an, row)
                for k, f in enumerate(frames):
                    z, s = align(o[k], f); shifts.append(max(abs(s[0]), abs(s[1])))
                    sheets[an].alpha_composite(Image.fromarray(z, 'RGBA'), (k * 300, row * 300))
    for a, im in sheets.items():
        fn = f'{OUT}{cls}_{g}_{tag}_{ANIMS[a][0]}.webp'
        im.save(fn, 'WEBP', quality=84, method=6)
        print(fn, os.path.getsize(fn) // 1024, 'KB')
    print(cls, g, var, 'largest frame move', max(shifts), 'px')

if __name__ == '__main__':
    src = sys.argv[1]; only = sys.argv[2:]  # optional: cls_var names to build, e.g. knight_dagger elf_sword
    for (cls, var) in VARS:
        if only and f'{cls}_{var}' not in only: continue
        for g in 'mf':
            if all(os.path.exists(f'{src}/{cls}_{g}_{var}_{a}_{r}.png') for a in ('walk', 'idle', 'atk', 'die') for r in range(8)):
                build(src, cls, g, var)
