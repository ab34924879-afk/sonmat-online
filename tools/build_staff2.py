"""B-132 the mage's tall staff held with both hands: turn the redrawn frame grids into game sheets.
Each source grid is one direction of one animation, 4x2 frames in 600 px cells on a transparent ground (Idle grids carry the two hit frames in cells 7-8).
Every frame is shrunk to a 300 px cell and moved so its feet sit exactly where the present sheet (mage_{g}_s2h_*) has them, so all anchors still fit.
The present sheets are not touched: the new ones are mage_{g}_s2b_*. An animation is written once all its 8 directions are there.
  python3 -I tools/build_staff2.py SRC_DIR   then tools/build_herobox.py and tools/build_walkcalm.py"""
import os, sys, importlib.util
import numpy as np
from PIL import Image
from scipy import ndimage
sp = importlib.util.spec_from_file_location('wl', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build_wlook.py')); wl = importlib.util.module_from_spec(sp); sp.loader.exec_module(wl)
CH = 'art/characters/'; SRC = sys.argv[1]

def ungrid(p, n):
    im = Image.open(p).convert('RGBA'); a = np.asarray(im).astype(np.float32); haze = ((a[..., 3] > 0) & (a[..., 3] < 250)).mean() > .13; al = np.clip((a[..., 3] - (175 if haze else 60)) / (70 if haze else 170), 0, 1)  # some grids come with a soft halo round the figure
    # shrink with the colour weighted by its cover, so nothing of the clear ground's colour gets into the edge
    pm = [Image.fromarray(a[..., k] / 255 * al).resize((1200, 600), Image.LANCZOS) for k in range(3)]; A = np.clip(np.asarray(Image.fromarray(al).resize((1200, 600), Image.LANCZOS)), 0, 1)
    rgb = np.dstack([np.asarray(c) for c in pm]) / np.maximum(A, 1e-3)[..., None]; o = np.dstack([np.clip(rgb, 0, 1), np.where(A < .03, 0, A)]); o = (o * 255 + .5).astype(np.uint8)
    r = []
    for i in range(n):
        x, y = i % 4 * 300, i // 4 * 300; r.append(wl.main_figure(o[y:y+300, x:x+300].copy()))
    return r

def robe(c):
    """how much each pixel belongs to the cloth: no gold, no skin, no crystal"""
    f = c[..., :3].astype(np.float32); lum = f.mean(-1); return np.clip((f[..., 2] - f[..., 0] + 25) / 15, 0, 1) * np.clip((185 - lum) / 30, 0, 1) * (c[..., 3] > 0)

def tint(frames, olds):
    """the redrawn cloth gets the present sheet's own colour back (a grid can come out greyer)"""
    m = [np.zeros(3), np.zeros(3)]; n = [0, 0]
    for j, L in enumerate((frames, olds)):
        for c in L: w = robe(c) * (c[..., 3] > 200); m[j] += (c[..., :3] * w[..., None]).sum((0, 1)); n[j] += w.sum()
    k = np.clip((m[1] / n[1]) / (m[0] / n[0]), .82, 1.22); r = []
    for c in frames:
        w = robe(c)[..., None]; d = c.copy(); d[..., :3] = np.clip(c[..., :3] * (1 + (k - 1) * w), 0, 255).astype(np.uint8); r.append(d)
    return r, k

for g in 'mf':
    for a, parts in (('idle', [('idle6', 0, 6), ('hit2', 6, 8)]), ('atk', [('attack8', 0, 8)]), ('walk', [('walk8', 0, 8)])):
        L = [f'{SRC}/mage_{g}_2h_{a}_{r}.png' for r in range(8)]; miss = [r for r in range(8) if not os.path.exists(L[r])]
        if miss: print(g, a, 'missing rows', miss); continue
        G = [ungrid(p, 8) for p in L]
        B = [Image.open(f'{CH}mage_{g}_s2h_{n}.webp').convert('RGBA') for n, _, _ in parts]
        for r in range(8):
            G[r], k = tint(G[r], [np.asarray(b.crop((i*300, r*300, i*300+300, r*300+300))) for b in B for i in range(b.width // 300)]); print(g, a, r, k.round(2))
            if a == 'idle' and r == 7: REST = G[r][0]
        for n, i0, i1 in parts:
            base = Image.open(f'{CH}mage_{g}_s2h_{n}.webp').convert('RGBA'); k = i1 - i0; o = Image.new('RGBA', (300 * k, 2400)); mv = []; dh = []
            for r in range(8):
                for i in range(k):
                    old = base.crop((i*300, r*300, i*300+300, r*300+300)); z, s = wl.align(old, G[r][i0+i]); mv.append(max(map(abs, s))); o.paste(Image.fromarray(z, 'RGBA'), (i*300, r*300))
                    e = z[..., 3]; dh.append(int((e[0] > 60).any() or (e[:, 0] > 60).any() or (e[:, -1] > 60).any()))
            if a == 'atk':
                # toward the lower right the staff rests with its crown on the left: the swing starts and ends on that same pose, so the staff does not jump across
                z, _ = wl.align(base.crop((0, 2100, 300, 2400)), REST)
                for i in (0, 7): o.paste(Image.fromarray(z, 'RGBA'), (i*300, 2100))
            f = f'{CH}mage_{g}_s2b_{n}.webp'; o.save(f, 'WEBP', quality=84, method=6); print(f, os.path.getsize(f)//1024, 'KB, largest move', max(mv), 'px, frames on the cell edge', sum(dh))
