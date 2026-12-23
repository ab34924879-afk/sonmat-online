"""art/mobs/bscorp_die.webp: in the south-west row two steps of the fall landed in one cell and the last cell holds only crumbs, so for a moment
two scorpions show and then none. This cuts the row again into its five steps, each on the same foot point, and writes a separate sheet
(art/mobs/mo/bscorp_die.webp; the painted original is not touched). Usage: python3 tools/fix_mob_die.py"""
import json
import os
import re
import numpy as np
from PIL import Image

HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
N, CW, CH, FX, FY = 5, 477, 163, 284.1, 160.0
CUTS = [(180, 420), (657, 890), (970, 1166), (1204, 1408), (1590, 1830)]     # where each step really lies along the row
MID = [292, 292, 292, 290, 287]                                              # and where its middle belongs in the cell, read off the row above
im = np.array(Image.open(os.path.join(HERE, 'art/mobs/soft/bscorp_die.webp')).convert('RGBA'))
out = im.copy()
out[CH:2 * CH] = 0
for k, (a, b) in enumerate(CUTS):
    p = im[CH:2 * CH, a:b]
    xs = np.where((p[..., 3] > 60).any(0))[0]
    p = p[:, xs[0]:xs[-1] + 1]
    x = k * CW + (round(MID[k] - p.shape[1] / 2) if k > 1 else a + xs[0] - k * CW)
    out[CH:2 * CH, x:x + p.shape[1]] = p
cells = out.reshape(5, CH, N, CW, 4)
xs = np.where((cells[..., 3] > 8).any((0, 1, 2)))[0]
x0, x1 = max(0, xs[0] - 2), xs[-1] + 3
Image.fromarray(cells[:, :, :, x0:x1].reshape(5 * CH, -1, 4)).save(os.path.join(HERE, 'art/mobs/mo/bscorp_die.webp'), quality=90, method=6)
print([N, int(x1 - x0), CH, round(FX - x0, 1), FY])
