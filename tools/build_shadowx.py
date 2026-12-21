"""Where the feet really stand, per hero sheet and facing row:  python3 -I tools/build_shadowx.py art/characters sprite/shadowx.js

The sheets put the hero's anchor (AX per row, y 202) at the pelvis line. In the diagonal rows the drawn feet sit a few pixels to one side
of it, so a ground shadow drawn at the anchor looked shifted off the feet while walking (SW and NE most, up to ~9 game px).
For each sheet and row this takes the mean x of the lowest ~24 sheet px of the figure over all frames (both feet, with the calm-walk
sideways shift of sprite/walkcalm.js that the game applies) and stores its offset
from the anchor in game px (figure 54 px tall = 194 sheet px). Used only to place the soft ground shadow; the hero is not moved.
Walk, attack and hit sheets keep one value per frame (the game eases the shadow toward it, so it follows the stride without jumping).
Die sheets are left out (the shadow fades there anyway).
"""
import sys, os, re, json
import numpy as np
from PIL import Image

AX = [114, 113, 113, 110, 107, 102, 110, 117]
K = 54 / 194
SETS = re.compile(r'^(elf_[mf]|knight_[mf]|mage_[mf]|squire_[mf])_.*(walk8|idle6|attack8|hit2).*\.webp$')


def cell(name):
    if name.startswith('knight_m_') and name.endswith('_claude.webp') and ('walk8' in name or 'idle6' in name or 'hit2' in name):
        return 222
    return 300


def walkcalm(path='sprite/walkcalm.js'):
    try:
        t = open(path).read()
        return json.loads(t[t.index('window.WALKCALM=') + 16:].rstrip().rstrip(';'))
    except Exception:
        return {}


def main(src, out):
    T = {}
    WC = walkcalm()
    for f in sorted(os.listdir(src)):
        if not SETS.match(f):
            continue
        C = cell(f)
        n = int(re.search(r'(walk|idle|attack|hit)(\d)', f).group(2))
        a = np.array(Image.open(os.path.join(src, f)).convert('RGBA'))[..., 3]
        d = (C - 222) / 2
        row = []
        for r in range(8):
            xs = []
            for k in range(n):
                c = a[r * C:(r + 1) * C, k * C:(k + 1) * C]
                ys, xx = np.nonzero(c > 128)
                if not len(ys):
                    continue
                sel = ys >= ys.max() - 24
                dx = WC[f][r][k][1] if f in WC else 0   # the game shifts calm-walk frames sideways by this much
                xs.append(xx[sel].mean() + dx)
            if ('walk' in f or 'attack' in f or 'hit' in f) and len(xs) == n:   # walk/attack/hit: one value per frame, so the shadow follows the feet through the stride and the attack step
                row.append([round(float((x - (AX[r] + d)) * K), 1) for x in xs])
            else:
                row.append(round(float((np.mean(xs) - (AX[r] + d)) * K), 1) if xs else 0)
        T[f] = row
    open(out, 'w').write('/* b446 ground-shadow x per hero sheet and row, game px from the anchor (tools/build_shadowx.py) */\nwindow.SHADOWX=' + json.dumps(T, separators=(',', ':')) + ';\n')
    print(len(T), 'sheets')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
