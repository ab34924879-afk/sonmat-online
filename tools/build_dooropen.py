"""Open-door shop pictures (b503): python3 -I tools/build_dooropen.py work_dir
For the painted 솔빛·여명·바람항 shops (art/field/tbld1.webp: weapon, armour, jewel; tbld2.webp: potion, skill, house) gpt-image-2
repainted each building with its door swung open (work_dir/CAT-K-out.png, request CAT-K-in.png: the frame on magenta, 94% of a
1024 square, centred). Only the door box (+ a feathered margin) is taken from the repaint, registered by the building silhouettes,
and laid over an untouched copy of the original frame, so roof, walls, lantern and signs stay pixel-identical.
Writes art/field/tbld1o.webp and tbld2o.webp with the same frame layout as the originals (frames without a repaint are copied)."""
import sys, json
import numpy as np
from PIL import Image, ImageFilter

DOOR = {('tbld1', 0): (325, 330, 368, 430), ('tbld1', 1): (323, 340, 368, 460), ('tbld1', 2): (299, 340, 344, 450),
        ('tbld2', 0): (70, 260, 115, 370), ('tbld2', 1): (64, 310, 114, 410)}

def key(a):
    a = a.astype(np.int16); m = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
    return np.clip((170 - m) / 90.0, 0, 1)

def bbox(m):
    ys, xs = np.nonzero(m); return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1

def main(wd):
    meta = json.load(open('art/field/meta.json'))
    for cat in ('tbld1', 'tbld2'):
        sheet = Image.open(f'art/field/{cat}.webp').convert('RGBA'); out_sheet = sheet.copy()
        for k, (x, y, w, h, ax, ay) in enumerate(meta[cat]):
            if (cat, k) not in DOOR: continue
            S = 1024; sc = min(S / w, S / h) * .94; nw, nh = int(w * sc), int(h * sc); ox, oy = (S - nw) // 2, (S - nh) // 2
            inn = np.array(Image.open(f'{wd}/{cat}-{k}-in.png').convert('RGB')); out = np.array(Image.open(f'{wd}/{cat}-{k}-out.png').convert('RGB'))
            bi, bo = bbox(key(inn) > .5), bbox(key(out) > .5)
            sx = (bi[2] - bi[0]) / (bo[2] - bo[0]); sy = (bi[3] - bi[1]) / (bo[3] - bo[1])
            a_ = (nw / w) / sx; c_ = bo[0] + (ox - bi[0]) / sx; e_ = (nh / h) / sy; f_ = bo[1] + (oy - bi[1]) / sy
            rgba = np.dstack([out, (key(out) * 255).astype(np.uint8)])
            P = Image.fromarray(rgba, 'RGBA').transform((w, h), Image.AFFINE, (a_, 0, c_, 0, e_, f_), resample=Image.BICUBIC)
            fr = sheet.crop((x, y, x + w, y + h))
            x0, y0, x1, y1 = DOOR[(cat, k)]; m = 14
            mask = Image.new('L', (w, h), 0); mask.paste(255, (x0 - m, y0 - m, x1 + m, y1 + 4))
            mask = mask.filter(ImageFilter.GaussianBlur(5))
            # never paint outside the original silhouette
            ma = np.minimum(np.array(mask), np.array(fr)[..., 3])
            P2 = np.array(P); P2[..., 3] = np.array(fr)[..., 3]
            merged = Image.composite(Image.fromarray(P2, 'RGBA'), fr, Image.fromarray(ma.astype(np.uint8), 'L'))
            out_sheet.paste(merged, (x, y))
            print(cat, k, 'scale', round(sx, 3), round(sy, 3))
        out_sheet.save(f'art/field/{cat}o.webp', 'WEBP', quality=92, method=6)

if __name__ == '__main__': main(sys.argv[1])
