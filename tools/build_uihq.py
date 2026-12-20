"""b398 HQ UI: turn the painted source sheets (gpt-image-2, flat magenta or black backdrops)
into the small web assets under ui/hq/. Usage: python3 tools/build_uihq.py <src dir>"""
import sys, os
import numpy as np
from PIL import Image
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(__file__), '..', 'ui', 'hq')
os.makedirs(OUT, exist_ok=True)
def load(n): return Image.open(os.path.join(SRC, n + '.png')).convert('RGB')
def key_magenta(im):
    a = np.asarray(im).astype(np.int32)
    R, G, B = a[..., 0], a[..., 1], a[..., 2]
    m = np.minimum(R, B) - G                      # magenta-ness; gold, ruby, sapphire and dark wells stay low
    al = 1 - np.clip((m - 60) / 150.0, 0, 1)
    mag = np.array([255, 0, 255])
    with np.errstate(divide='ignore', invalid='ignore'):
        c = (a - (1 - al[..., None]) * mag) / np.maximum(al[..., None], 1e-3)
    c = np.clip(c, 0, 255)
    out = np.dstack([c, al * 255]).astype(np.uint8)
    out[al < 0.02] = 0
    return Image.fromarray(out, 'RGBA')
def bbox_crop(im, pad=2):
    bb = im.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox()
    x0, y0, x1, y1 = bb
    return im.crop((max(0, x0 - pad), max(0, y0 - pad), min(im.width, x1 + pad), min(im.height, y1 + pad)))
def save(im, name, q=88):
    p = os.path.join(OUT, name); im.save(p, 'WEBP', quality=q, method=6); print(name, im.size, os.path.getsize(p))
def hseam(im, w=64):
    """make a strip tile left-right: cross-fade its last w columns into the first ones"""
    a = np.asarray(im).astype(np.float32); n = a.shape[1]
    t = np.linspace(0, 1, w)[None, :, None]
    head = a[:, :w] * t + a[:, n - w:] * (1 - t)
    a2 = np.concatenate([head, a[:, w:n - w]], 1)
    return Image.fromarray(np.clip(a2, 0, 255).astype(np.uint8), im.mode)
def seam2(im, w=48):
    im = hseam(im, w); im = hseam(im.transpose(Image.Transpose.ROTATE_90), w).transpose(Image.Transpose.ROTATE_270); return im

# window corners: one painted top-left ornament, mirrored for the other three
c = bbox_crop(key_magenta(load('corner')).crop((20, 20, 640, 660)))
c = c.resize((80, round(80 * c.height / c.width)), Image.LANCZOS)
save(c, 'corner-tl.webp'); save(c.transpose(Image.Transpose.FLIP_LEFT_RIGHT), 'corner-tr.webp')
save(c.transpose(Image.Transpose.FLIP_TOP_BOTTOM), 'corner-bl.webp'); save(c.transpose(Image.Transpose.ROTATE_180), 'corner-br.webp')

H = 64  # frame height in px for the bar frames below

# hotkey socket and skill frame
s = bbox_crop(key_magenta(load('socket')), 0).resize((128, 128), Image.LANCZOS); save(s, 'socket.webp')
f = bbox_crop(key_magenta(load('skframe')), 0).resize((128, 128), Image.LANCZOS); save(f, 'skill-frame.webp', 90)

# empty-slot silhouettes: 4x4 sheet of pale gold engravings on black -> alpha from brightness
e = np.asarray(load('eqicons')).astype(np.float32)
lum = e.max(2); al = np.clip((lum - 18) / 120, 0, 1)
col = np.clip(e / np.maximum(lum[..., None], 1) * 255 * 0.92, 0, 255)
sheet = Image.fromarray(np.dstack([col, al * 255]).astype(np.uint8), 'RGBA')
cells = Image.new('RGBA', (4 * 96, 4 * 96))
for r in range(4):
    for k in range(4):
        cc = sheet.crop((k * 256, r * 256, k * 256 + 256, r * 256 + 256))
        bb = cc.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox()
        cc = cc.crop(bb); sc = 84 / max(cc.size); cc = cc.resize((max(1, round(cc.width * sc)), max(1, round(cc.height * sc))), Image.LANCZOS)
        cells.paste(cc, (k * 96 + (96 - cc.width) // 2, r * 96 + (96 - cc.height) // 2), cc)
save(cells, 'slot-icons.webp', 90)

# panel leather and dock wood: seamless, small
L = load('leather').resize((384, 384), Image.LANCZOS); save(seam2(L, 40), 'panel-bg.webp', 80)
D = load('dock').crop((0, 0, 1536, 545)).resize((768, 272), Image.LANCZOS); save(hseam(D, 48), 'dock-bg.webp', 80)

# liquids: red top half, blue bottom half; strips that repeat sideways
q = load('liquid')
for nm, box in (('hp', (0, 6, 1536, 500)), ('mp', (0, 522, 1536, 1016))):
    t = q.crop(box).resize((640, 96), Image.LANCZOS); save(hseam(t, 80), f'{nm}-liquid.webp', 82)

# b398 one-sided bar frame: ornate cap on the outer end only (HP: left, MP: mirrored), plain rounded end beside the crest
b1 = bbox_crop(key_magenta(load('barcap1')), 0)
b1 = b1.resize((round(b1.width * H / b1.height), H), Image.LANCZOS)
save(b1, 'bar-hp.webp', 90); save(b1.transpose(Image.Transpose.FLIP_LEFT_RIGHT), 'bar-mp.webp', 90)

# plain frame (both ends rounded, no cap) for phones: cut from the HP frame's plain end and rails, rows 10..54
w = b1.width; end = b1.crop((w - 16, 10, w, 55)); mid = b1.crop((200, 10, 216, 55))
pl = Image.new('RGBA', (96, 45)); pl.paste(end.transpose(Image.Transpose.FLIP_LEFT_RIGHT), (0, 0))
for x in range(16, 80, 16): pl.paste(mid, (x, 0))
pl.paste(end, (80, 0)); save(pl, 'bar-plain.webp', 90)

# b405 round phone buttons: gilt ring with four rubies (centre left open for each button's own jewel colour)
r = bbox_crop(key_magenta(load('ring')), 0).resize((160, 160), Image.LANCZOS); save(r, 'btn-ring.webp', 90)
# joystick: base ring with a smoky glass centre made see-through, and a gold star knob
st = bbox_crop(key_magenta(load('stick')), 0).resize((240, 240), Image.LANCZOS)
a = np.asarray(st).copy(); yy, xx = np.mgrid[:240, :240]; d = np.hypot(xx - 119.5, yy - 119.5) / 120
inner = d < 0.80; a[..., 3] = np.where(inner, (a[..., 3] * np.clip(0.2 + (d - 0.6) * 2.2, 0.2, 1)).astype(np.uint8), a[..., 3])
save(Image.fromarray(a, 'RGBA'), 'stick-base.webp', 85)
k = bbox_crop(key_magenta(load('knob')), 0).resize((128, 128), Image.LANCZOS); save(k, 'stick-knob.webp', 90)
