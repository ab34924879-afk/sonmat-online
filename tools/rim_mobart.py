"""Give built monster sheets a soft dark rim:  python3 -I tools/rim_mobart.py art/mobs [type ...]

A thin (about one game pixel) half-transparent dark edge is painted behind every frame, so a monster
stays readable on ground of a similar colour (a mummy on sand, a white wolf on snow) on a small phone.
It is baked once into the sheets, so it costs nothing while the game runs.
See-through monsters (ghosts, flames) are skipped. Marks meta 'rim' so a sheet is never rimmed twice.
"""
import sys, os, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd

SEE_THROUGH = {'banshee', 'banshee2', 'wraith', 'wraith2', 'fspirit', 'gwraith', 'iwraith', 'djinn',
               'fimp', 'skull', 'skull2', 'lslime', 'flord', 'salam', 'fhound'}
ROWS = 5
COL = np.array([22, 16, 12], np.float32)
STRENGTH = .55


def rim_cell(c):
    a = c[..., 3].astype(np.float32) / 255
    grown = nd.grey_dilation(a, footprint=np.array([[0, 1, 1, 1, 0], [1, 1, 1, 1, 1], [1, 1, 1, 1, 1], [1, 1, 1, 1, 1], [0, 1, 1, 1, 0]], bool))
    grown = nd.uniform_filter(grown, 2)
    ra = np.clip(grown * STRENGTH, 0, 1)
    out_a = a + ra * (1 - a)
    rgb = c[..., :3].astype(np.float32)
    w = np.where(out_a > 0, a / np.maximum(out_a, 1e-6), 0)[..., None]
    out = np.empty_like(c)
    out[..., :3] = np.clip(rgb * w + COL * (1 - w), 0, 255).astype(np.uint8)
    out[..., 3] = np.clip(out_a * 255, 0, 255).astype(np.uint8)
    return out


def main(outdir, only=None):
    mp = os.path.join(outdir, 'meta.json')
    allm = json.load(open(mp))
    for typ in sorted(allm):
        m = allm[typ]
        if (only and typ not in only) or m.get('rim') or typ in SEE_THROUGH:
            continue
        for an in ('idle', 'walk', 'atk', 'die'):
            if an not in m:
                continue
            n, cw, ch = m[an][:3]
            p = os.path.join(outdir, f'{typ}_{an}.webp')
            im = np.array(Image.open(p).convert('RGBA'))
            for r in range(ROWS):
                for k in range(n):
                    sl = (slice(r * ch, (r + 1) * ch), slice(k * cw, (k + 1) * cw))
                    im[sl] = rim_cell(im[sl])
            tmp = p + '.tmp.webp'
            Image.fromarray(im).save(tmp, 'WEBP', quality=86, method=6)
            os.replace(tmp, p)
        # re-read before writing so several workers on different monsters never undo each other
        allm = json.load(open(mp))
        allm[typ]['rim'] = 1
        print(typ, flush=True)
        json.dump(allm, open(mp, 'w'), separators=(',', ':'), sort_keys=True)
        open(os.path.join(outdir, 'meta.js'), 'w').write('window.MOBART_META=' + json.dumps(allm, separators=(',', ':'), sort_keys=True) + ';\n')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2:] or None)
