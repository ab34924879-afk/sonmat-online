"""지하던전 1층 그림 만들기 (art/dk1). 새로 그린 그림 없음: 이미 있는 손그림을 다듬어 씁니다.
  python3 tools/build_dk1.py <ChatGPT 1층 2차 석판 stone.webp> <오르는 돌문 c2.png> <계단 2차 폴더(31, left, right.webp)>
  slab.webp  낱장으로 떼어 낸 석판 (가장자리가 고르지 않게 깎임, 줄눈은 비어 있어 아래 흙이 보임)
  wall.webp  같은 돌로 쌓은 벽 띠 (갓돌, 돌 세 줄, 받침돌) 아래에 앞쪽 가장자리 띠. 옆으로 이어짐
  moss.webp  이끼 여섯 조각 (필드 숲바닥 그림에서 오려 냄)
  door.webp  위층 계단 돌문
  down*.webp 아래층 계단 (크립트 계단 2차, 보라 등불만 호박색으로)"""
import sys, json, os
import numpy as np
from PIL import Image, ImageFilter
src, door, st = sys.argv[1:4]
OUT = os.path.join(os.path.dirname(__file__), '..', 'art', 'dk1')
rnd = np.random.RandomState(7)

def smooth(h, w, cell):
    a = rnd.rand(h // cell + 3, w // cell + 3).astype('f4')
    return np.asarray(Image.fromarray(a).resize(((w // cell + 3) * cell, (h // cell + 3) * cell), Image.BICUBIC))[:h, :w]

# ---- flagstones: eight courses of the quarried stone (ChatGPT 1층 2차 석판 원화), joints measured on the picture
SEAM = [0,111,224,337,451,561,670,781,895]
JOINT = [[201,458,697,895],[65,317,568,860],[0,232,495,677],[148,405,713],[0,231,572,781],[113,356,632],[0,217,451,732],[285,615,853]]
im = Image.open(src).convert('RGB'); W = 896; K = 1; PAD = 420
raw = np.asarray(im.resize((W, W), Image.LANCZOS)).astype('f4')
g = (raw - raw.mean()) * 1.12 + 84
g *= np.array([1.03, 1.0, .95]); g = np.clip(g, 0, 255)
g = np.concatenate([g, g[:, :PAD]], 1)
al = np.zeros(g.shape[:2], 'f4')
yy, xx = np.mgrid[0:W, 0:W + PAD].astype('f4')
n1 = smooth(W, W + PAD, 16); n2 = smooth(W, W + PAD, 5)
for k in range(8):
    y0, y1 = SEAM[k] * K, SEAM[k + 1] * K; js = JOINT[k]
    for m in range(len(js)):
        x0 = js[m] * K; x1 = (js[m + 1] if m + 1 < len(js) else js[0] + 896) * K
        cx, cy, hw, hh = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2
        r = 14; qx = np.abs(xx - cx) - hw + r; qy = np.abs(yy - cy) - hh + r
        d = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r   # signed distance to the rounded slab
        e = np.clip(-(d + 1 + n1 * 4 + (n2 - .5) * 3), 0, 1)
        q = (slice(int(y0), int(np.ceil(y1))), slice(max(0, int(x0) - 1), int(x1) + 2)); al[q] = np.maximum(al[q], e[q])
Image.fromarray(np.dstack([g, al * 255]).astype('u1'), 'RGBA').save(OUT + '/slab.webp', quality=82, method=6)

# ---- wall: plinth, three courses and a coping of the same stone; nothing repeats within 768 world px
SW, CH = 1536, 31
def row(k, h, f, flip=False):
    b = raw[round(SEAM[k] * K):round(SEAM[k + 1] * K)]
    if flip: b = b[:, ::-1]
    return np.asarray(Image.fromarray(np.clip(b, 0, 255).astype('u1')).resize((round(W * f), h), Image.LANCZOS)).astype('f4')
def course(order, h, f, off):
    r = np.concatenate([row(k, h, f, z % 2) for z, k in enumerate(order)], 1)
    r = np.asarray(Image.fromarray(np.clip(r, 0, 255).astype('u1')).resize((SW, h), Image.LANCZOS)).astype('f4')   # an even number of rows, brought to the full length
    return np.roll(r, off, 1)
def ledge(order, h, f, off):                              # a dressed band: bright edge above, dark line below
    r = (course(order, h, f, off) - 60) * .7 + 92; r[:2] = r[:2] * .4 + np.array([168, 158, 138]) * .6; r[2:4] *= 1.12; r[-3:] *= .45
    return r
t = np.concatenate([ledge([3, 6, 1, 4], 13, .43, 40)] + [(course(o, CH, .286, c * 83 + 31) - raw.mean()) * 1.2 + 80 for c, o in enumerate([[0, 3, 5, 2, 6, 1], [4, 1, 7, 3, 0, 5], [2, 5, 0, 4, 1, 7]])] + [ledge([7, 2, 5, 0], 16, .43, 300)], 0)
H = t.shape[0]; y = np.linspace(0, 1, H)[:, None, None]
t *= 1.12 - .42 * y ** 1.4
def pnoise(h, w, cell):                                  # wraps sideways
    q = rnd.rand(h // cell + 3, w // cell).astype('f4'); q = np.concatenate([q, q[:, :3]], 1)
    return np.asarray(Image.fromarray(q).resize((q.shape[1] * cell, q.shape[0] * cell), Image.BICUBIC))[:h, :w]
big = pnoise(H, SW, 96) * .6 + pnoise(H, SW, 32) * .4; t *= (.84 + .32 * big)[..., None]; t *= np.array([1.05, 1.0, .93])
wall_img = np.clip(t, 0, 255)
# below: the same stone seen on the near side, sinking into the dark (opaque, so no line shows where two pieces meet)
f = np.concatenate([ledge([1, 4, 7, 2], 10, .43, 700)] + [(course(o, 26, .286, 57) - raw.mean()) * 1.1 + 66 for o in ([6, 2, 0, 5, 3, 1],)], 0)
yy2 = np.linspace(0, 1, f.shape[0])[:, None, None]; fade = np.clip(1.05 - yy2 * 1.12, 0, 1) ** 1.2
f = f * fade * np.array([1.03, 1, .97]) + np.array([10, 10, 14]) * (1 - fade)
Image.fromarray(np.concatenate([wall_img, np.clip(f, 0, 255)], 0).astype('u1')).save(OUT + '/wall.webp', quality=86, method=6)

# ---- moss: ragged pads cut out of the field's own forest floor (tex/gd_forest.jpg)
fo = np.asarray(Image.open(os.path.join(os.path.dirname(__file__), '..', 'tex', 'gd_forest.jpg')).convert('RGB').resize((384, 384), Image.LANCZOS)).astype('f4')
pads = np.zeros((96, 6 * 128, 4), 'f4'); ay, ax = np.mgrid[0:96, 0:128].astype('f4')
for k in range(6):
    e = smooth(96, 128, 22) * .55 + smooth(96, 128, 9) * .3 + smooth(96, 128, 4) * .25
    rr = np.hypot((ax - 64) / 60, (ay - 48) / 44); fld = e * 1.25 - rr * .95
    a2 = np.clip((fld - .02) * 9, 0, 1); ox, oy = (k * 61) % 250, (k * 97) % 280
    c = fo[oy:oy + 96, ox:ox + 128]; c = (c - c.mean((0, 1))) * 1.25 + np.array([70, 78, 38]); c *= (.62 + .5 * np.clip(fld * 2.2, 0, 1))[..., None]
    pads[:, k * 128:k * 128 + 128] = np.dstack([np.clip(c, 0, 255), a2 * 255])
Image.fromarray(pads.astype('u1'), 'RGBA').save(OUT + '/moss.webp', quality=84, method=6)

# ---- the way up
d = Image.open(door).convert('RGBA'); A = np.asarray(d).copy()
al = A[..., 3].astype('f4'); al = np.clip((al - 96) * 255 / 120, 0, 255); A[..., 3] = al
d = Image.fromarray(A); box = d.getchannel('A').point(lambda v: 255 * (v > 128)).getbbox()
f = .42; c = d.crop(box); c = c.resize((round(c.width * f), round(c.height * f)), Image.LANCZOS).filter(ImageFilter.UnsharpMask(.8, 60, 2))
c.save(OUT + '/door.webp', quality=88, method=6)
for n, o in (('31', 'down'), ('left', 'downl'), ('right', 'downr')):      # the small lamps burn amber instead of violet
    q = np.asarray(Image.open(f'{st}/{n}.webp').convert('RGBA')).copy(); v = (q[..., 2].astype(int) > q[..., 1] + 22) & (q[..., 2] > q[..., 0])
    q[v] = q[v][:, [2, 0, 1, 3]]; Image.fromarray(q).save(f'{OUT}/{o}.webp', quality=88, method=6)
print(json.dumps({'door': [box, c.size], 'wall': [SW, H]}))
