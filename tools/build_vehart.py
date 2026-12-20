"""Build the painted ship and airship views: python3 -I tools/build_vehart.py <rawdir> <outdir>
rawdir: veh_ship.png and veh_air.png (five views each on flat magenta: bow down, lower-left/right, left/right, -, up)
and veh_ne.png (the same ship and airship with the bow to the upper-right), veh_air_s.png (the airship bow-down view
repainted so the helm sits at the stern, out of sight). The magenta is unmixed out (thin rigging
keeps its own colour), each view is scaled to game px and stored at S px per game px, with its deck anchor
(the spot that sits on the game's deck point: the ship's mast foot, the airship's gondola centre).
Writes <outdir>/ship.webp, air.webp and meta.js (window.VEHART_META)."""
import sys, os, json, tempfile
import numpy as np
from PIL import Image, ImageEnhance
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from slice_sheet import split_row

S = 1.25
def key(path):
    a = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    m = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
    al = 1 - np.clip((m - 30) / 215.0, 0, 1)
    fg = np.clip((a - (1 - al[..., None]) * np.array([255, 0, 255], np.float32)) / np.maximum(al[..., None], 1e-3), 0, 255)
    o = np.dstack([fg.astype(np.uint8), (al * 255).astype(np.uint8)])
    o[..., 3][o[..., 3] < 16] = 0
    return Image.fromarray(o, 'RGBA')

def cut(raw, f, n):
    tmp = os.path.join(tempfile.mkdtemp(), 'k.png')
    key(os.path.join(raw, f)).save(tmp)
    v = split_row(tmp, n)
    assert len(v) == n, (f, len(v))
    return v

# view name: (sheet, index in the sheet, game px per sheet px, deck anchor in sheet px of that view)
SHIP_K, AIR_K = 0.85, 0.56
VIEWS = {
    'ship': {'S': ('veh_ship.png', 0, SHIP_K, (86, 319)), 'SW': ('veh_ship.png', 1, SHIP_K, (157, 295)),
             'W': ('veh_ship.png', 2, SHIP_K, (187, 308)), 'N': ('veh_ship.png', 4, SHIP_K, (88, 237)),
             'NE': ('veh_ne.png', 0, SHIP_K * 401 / 688, (317, 458))},
    'air': {'S': ('veh_air_s.png', 0, AIR_K * 468 / 1476, (218, 1189)), 'SE': ('veh_air.png', 1, AIR_K, (156, 306)),
            'E': ('veh_air.png', 2, AIR_K, (223, 245)), 'N': ('veh_air.png', 4, AIR_K, (70, 377)),
            'NE': ('veh_ne.png', 1, AIR_K * 410 / 585, (343, 390))},
}
COUNT = {'veh_ship.png': 5, 'veh_air.png': 5, 'veh_ne.png': 2, 'veh_air_s.png': 1}

def main(raw, out):
    sheets = {f: cut(raw, f, n) for f, n in COUNT.items()}
    meta = {'S': S}
    for kind, views in VIEWS.items():
        pics, cells, x = [], {}, 0
        for nm, (f, i, k, (ax, ay)) in views.items():
            o = sheets[f][i]
            s = k * S
            r = o.resize((max(1, round(o.width * s)), max(1, round(o.height * s))), Image.LANCZOS)
            al = r.getchannel('A')
            r = ImageEnhance.Contrast(ImageEnhance.Color(r.convert('RGB')).enhance(1.04)).enhance(1.04)
            r.putalpha(al)
            cells[nm] = [x, 0, r.width, r.height, round(ax * s, 1), round(ay * s, 1)]
            pics.append((r, x))
            x += r.width + 2
        atlas = Image.new('RGBA', (x, max(p.height for p, _ in pics)))
        for p, px in pics:
            atlas.paste(p, (px, 0))
        atlas.save(os.path.join(out, kind + '.webp'), 'WEBP', quality=88, method=6)
        meta[kind] = cells
        print(kind, atlas.size, os.path.getsize(os.path.join(out, kind + '.webp')))
    open(os.path.join(out, 'meta.js'), 'w').write('window.VEHART_META=' + json.dumps(meta, separators=(',', ':')) + ';\n')

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
