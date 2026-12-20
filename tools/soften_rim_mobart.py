"""Thin out the dark rim baked into monster sheets:  python3 -I tools/soften_rim_mobart.py art/mobs type [type ...]

tools/rim_mobart.py painted a half-transparent dark edge (colour 22,16,12, at most 55% opacity) round every frame. On big PC
screens it reads as a thick black sticker outline. The rim's own pixels are easy to find again (that exact dark colour, at most
~142 alpha, outside the body), so they are made fainter here; the body and its own colours are never touched.
Marks meta 'rim' as 'soft' so a sheet is never softened twice.
"""
import sys, os, json
import numpy as np
from PIL import Image

COL = np.array([22, 16, 12])
OUTER = .3   # rim pixels outside the body keep 30% of their opacity
EDGE = .7    # dark pixels on the body's soft edge keep 70%


def soften(path):
    im = np.array(Image.open(path).convert('RGBA')).astype(np.int32)
    a = im[..., 3]
    d = np.abs(im[..., :3] - COL).sum(-1)
    outer = (a > 0) & (a <= 142) & (d < 15)
    edge = (a > 142) & (a < 220) & (d < 15)
    a2 = a.astype(np.float32)
    a2[outer] *= OUTER
    a2[edge] *= EDGE
    im[..., 3] = np.clip(np.round(a2), 0, 255)
    Image.fromarray(im.astype(np.uint8)).save(path, 'WEBP', quality=86, method=6)
    return int(outer.sum()), int(edge.sum())


def main(d, types):
    mp = os.path.join(d, 'meta.json')
    meta = json.load(open(mp))
    for t in types:
        if meta.get(t, {}).get('rim') == 'soft':
            print('skip', t, '(already soft)')
            continue
        for an in ('idle', 'walk', 'atk', 'die'):
            p = os.path.join(d, f'{t}_{an}.webp')
            if os.path.exists(p):
                print(t, an, soften(p))
        meta[t]['rim'] = 'soft'
    json.dump(meta, open(mp, 'w'), separators=(',', ':'))
    open(os.path.join(d, 'meta.js'), 'w').write('window.MOBART_META=' + json.dumps(meta, separators=(',', ':')) + ';\n')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2:])
