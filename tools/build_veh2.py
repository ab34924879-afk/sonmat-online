"""Build the sharper ship and airship views and the innkeeper: python3 -I tools/build_veh2.py <rawdir> <artdir>
rawdir: <kind>_<view>.png (the b445 views repainted larger on flat green, same pose in the same place) and daon.png (transparent).
Each vessel raw holds its b445 cell enlarged UP times and centred, so the b445 cell and deck anchor (art/veh/meta.js) carry over.
Writes veh/ship2.webp, air2.webp, meta2.js (window.VEHART_META2) and npc/npc2.webp, meta2.js (window.NPCART_META2)."""
import sys, os, json
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from slice_sheet import foot

S = 2.5                       # stored px per game px (b445: 1.25)
UP = {'ship': 3, 'air': 4}    # raw px per b445 stored px
PAD = 5                       # b445 px kept around the old cell (outlines may reach a little further)

def key(im):
    a = np.asarray(im.convert('RGB')).astype(np.float32)
    R, G, B = a[..., 0], a[..., 1], a[..., 2]
    spill = G - np.maximum(R, B)
    al = 1 - np.clip((spill - 12) / 190.0, 0, 1)
    fg = np.clip((a - (1 - al[..., None]) * np.array([0, 255, 0], np.float32)) / np.maximum(al[..., None], .05), 0, 255)
    fg[..., 1] = np.minimum(fg[..., 1], np.maximum(fg[..., 0], fg[..., 2]))
    al[al < .08] = 0
    return Image.fromarray(np.dstack([fg, al * 255]).astype(np.uint8), 'RGBA')

def fit(im, w, h):
    """Downscale with premultiplied alpha so no edge colour bleeds in."""
    return im.convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA')

def match(im, ref):
    """Pull the average colour and saturation back to the b445 picture, so the vessel sits in the same palette."""
    def stat(p):
        a = np.asarray(p).astype(np.float32)
        px = a[a[..., 3] > 200][:, :3]
        l = px @ np.array([.3, .59, .11], np.float32)
        return px, l, np.abs(px - l[:, None]).mean()
    al = im.getchannel('A')
    _, _, s1 = stat(im)
    px0, _, s0 = stat(ref)
    im = ImageEnhance.Color(im.convert('RGB')).enhance(min(1, s0 / s1))
    im.putalpha(al)
    px, _, _ = stat(im)
    gain = np.clip(px0.mean(0) / px.mean(0), .85, 1.1)
    a = np.asarray(im).astype(np.float32)
    a[..., :3] = np.clip(a[..., :3] * gain, 0, 255)
    return Image.fromarray(a.astype(np.uint8), 'RGBA')

def main(raw, art):
    old = json.loads(open(os.path.join(art, 'veh/meta.js')).read().split('=', 1)[1].strip().rstrip(';'))
    f, meta = S / old['S'], {'S': S}
    for kind, up in UP.items():
        x, pics, cells = 0, [], {}
        was = Image.open(os.path.join(art, f'veh/{kind}.webp')).convert('RGBA')
        for nm, (ox, _, w, h, ax, ay) in old[kind].items():
            r = key(Image.open(os.path.join(raw, f'{kind}_{nm}.png')))
            x0, y0 = (r.width - w * up) // 2 - PAD * up, (r.height - h * up) // 2 - PAD * up
            c = r.crop((x0, y0, x0 + (w + 2 * PAD) * up, y0 + (h + 2 * PAD) * up))
            c = match(fit(c, round((w + 2 * PAD) * f), round((h + 2 * PAD) * f)), was.crop((ox, 0, ox + w, h)))
            cells[nm] = [x, 0, c.width, c.height, round((ax + PAD) * f, 1), round((ay + PAD) * f, 1)]
            pics.append((c, x))
            x += c.width + 2
        atlas = Image.new('RGBA', (x, max(p.height for p, _ in pics)))
        for p, px in pics:
            atlas.paste(p, (px, 0))
        o = os.path.join(art, f'veh/{kind}2.webp')
        atlas.save(o, 'WEBP', quality=86, method=6)
        meta[kind] = cells
        print(kind, atlas.size, os.path.getsize(o))
    open(os.path.join(art, 'veh/meta2.js'), 'w').write('window.VEHART_META2=' + json.dumps(meta, separators=(',', ':')) + ';\n')
    # the innkeeper: 64 game px tall at 3 px per game px, like the other villagers
    d = Image.open(os.path.join(raw, 'daon.png')).convert('RGBA')
    a = np.asarray(d).copy()
    a[..., 3] = np.clip((a[..., 3].astype(np.float32) - 90) * 255 / 120, 0, 255).astype(np.uint8)   # solid figure, no soft halo
    d = Image.fromarray(a, 'RGBA')
    d = d.crop(d.getchannel('A').getbbox())
    h = 192
    d = fit(d, round(d.width * h / d.height), h)
    al = d.getchannel('A')
    d = ImageEnhance.Contrast(ImageEnhance.Brightness(ImageEnhance.Color(d.convert('RGB')).enhance(1.08)).enhance(1.1)).enhance(1.14)
    d.putalpha(al)
    # one stored px of dark line around him: he stands in front of a lit wall, and the villagers' sheets have a heavier line
    b = Image.new('RGBA', (d.width + 4, d.height + 4))
    b.paste(d, (2, 2))
    line = Image.new('RGBA', b.size, (34, 22, 18, 0))
    line.putalpha(b.getchannel('A').filter(ImageFilter.MaxFilter(3)))
    d = Image.alpha_composite(line, b)
    fx, fy = foot(d)
    o = os.path.join(art, 'npc/npc2.webp')
    d.save(o, 'WEBP', quality=90, method=6)
    m = {'S': 3, 'names': ['여관지기 다온'], 'cells': [[0, 0, d.width, d.height, round(fx, 1), round(fy, 1)]]}
    open(os.path.join(art, 'npc/meta2.js'), 'w').write('window.NPCART_META2=' + json.dumps(m, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print('daon', d.size, os.path.getsize(o))

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
