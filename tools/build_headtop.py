"""b433: head line of every painted monster, for name plates (mobart/headtop.js).
For each type and each sheet row (facing S, SW, W, NW, N), reads art/mobs/<type>_idle.webp and _walk.webp, finds the top of the
drawn figure in every frame (alpha > 80), and stores (foot y - top) as a fraction of the stored idle height MOBART_META[type].h,
taking the median of the row's frames so a single tall frame does not lift the plate. Run: python3 tools/build_headtop.py"""
import json, re, os
import numpy as np
from PIL import Image
root = os.path.join(os.path.dirname(__file__), '..')
meta = json.loads(re.search(r'=\s*(\{.*\})', open(os.path.join(root, 'art/mobs/meta.js'), encoding='utf-8').read(), re.S).group(1))
out = {}
for t, M in sorted(meta.items()):
    hs = {}
    for an in ('idle', 'walk'):
        if an not in M: continue
        n, cw, ch, fx, fy = M[an]
        p = os.path.join(root, f'art/mobs/{t}_{an}.webp')
        if not os.path.exists(p): continue
        a = np.array(Image.open(p).convert('RGBA'))[:, :, 3]
        rows = a.shape[0] // ch
        for r in range(rows):
            for k in range(int(n)):
                cell = a[r*ch:(r+1)*ch, k*cw:(k+1)*cw]
                ys = np.where(cell.max(1) > 80)[0]
                if len(ys): hs.setdefault(r, []).append(fy - ys[0])
    if hs: out[t] = [round(float(np.median(hs[r])) / M['h'], 3) for r in sorted(hs)]
with open(os.path.join(root, 'mobart/headtop.js'), 'w', encoding='utf-8') as f:
    f.write('/* b433: head line of each painted monster per facing row (S, SW, W, NW, N) as a fraction of its stored idle height (tools/build_headtop.py). Name plates sit above it. */\n')
    f.write('window.MOBART_HEAD=' + json.dumps(out, separators=(',', ':')) + ';\n')
print(len(out), 'types', min(min(v) for v in out.values()), max(max(v) for v in out.values()))
