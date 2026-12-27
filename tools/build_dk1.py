"""지하던전 1층 그림 만들기 (art/dk1). 새로 그린 그림 없음: 이미 있는 손그림을 다듬어 씁니다.
  python3 tools/build_dk1.py <ChatGPT 1층 2차 석판 stone.webp> <계단 2차 폴더(31, 32, rail, left, right.webp)>
  slab.webp  낱장으로 떼어 낸 석판 (가장자리가 고르지 않게 깎임, 줄눈은 비어 있어 아래 흙이 보임)
  wall.webp  같은 돌로 쌓은 벽 띠 (갓돌, 돌 세 줄, 받침돌) 아래에 앞쪽 가장자리 띠. 옆으로 이어짐
  moss.webp  이끼 여섯 조각 (필드 숲바닥 그림에서 오려 냄)
  up.webp    위층 계단 (크립트 계단 2차의 오르는 계단을 이 층의 돌로, 문 안에는 위로 이어지는 계단과 바깥빛), uprail.webp 가까운 쪽 난간
  down*.webp 아래층 계단 (크립트 계단 2차, 보라 등불만 호박색으로)"""
import sys, json, os
import numpy as np
from PIL import Image, ImageFilter
src, st = sys.argv[1:3]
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
def soft(a, r): return np.asarray(Image.fromarray(np.clip(a, 0, 255).astype('u1')).filter(ImageFilter.GaussianBlur(r))).astype('f4')
def grain(h, w):                                          # tooled stone: fine grit, small pits and chips, as dense as the field's grass and earth
    a = rnd.rand(h, w).astype('f4') - .5; a = a + np.roll(a, 1, 1); a = (a + np.roll(a, 1, 0)) * .75    # two source pixels wide: it is shown at about half size and must survive that
    b = smooth(h, w, 3) - .5; c2 = smooth(h, w, 7); pit = np.clip(b - .27, 0, 1) * 5
    return (a * 40 + b * 34) * (.55 + .9 * c2) - pit * 40
g = (raw - raw.mean()) * 1.1; g = g + (g + 128 - soft(g + 128, 2.6)) * 1.9 + (g + 128 - soft(g + 128, 9)) * .6 + 100
g *= np.array([1.03, 1.0, .95]); g = np.clip(g, 0, 255)
g += grain(W, W)[..., None]; g = np.concatenate([g, g[:, :PAD]], 1); lit = np.zeros(g.shape[:2], 'f4')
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
        q = (slice(int(y0), int(np.ceil(y1))), slice(max(0, int(x0) - 1), int(x1) + 2)); new = e[q] > al[q]; al[q] = np.maximum(al[q], e[q])
        # the worn rim: a bright chipped edge on the far sides, a dark one toward the viewer
        dd = d + 1 + n1 * 4 + (n2 - .5) * 3; w2 = np.clip(1 - np.abs(dd + 2.6) / 2.4, 0, 1); side = np.where(qx > qy, np.where(xx < cx, 1, -1), np.where(yy < cy, 1, -1))
        lit[q] = np.where(new, (w2 * side)[q], lit[q])
g += (np.where(lit > 0, lit * 52, lit * 34) * (.45 + .9 * n2))[..., None]
Image.fromarray(np.dstack([np.clip(g, 0, 255), al * 255]).astype('u1'), 'RGBA').save(OUT + '/slab.webp', quality=84, method=6)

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
t = t * 1.12 + (t - soft(t, 1.8)) * 1.6 + grain(H, SW)[..., None] * .55; wall_img = np.clip(t, 0, 255)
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

# ---- the way up: the climbing stair of 크립트 계단 2차, in the stone of this floor, with daylight and more steps rising behind the arch
from PIL import ImageDraw
amber = lambda q: (q[..., 2].astype(int) > q[..., 1] + 22) & (q[..., 2] > q[..., 0])
q = np.asarray(Image.open(f'{st}/32.webp').convert('RGBA')).copy(); v = amber(q); q[v] = q[v][:, [2, 0, 1, 3]]
UH, UW = q.shape[:2]; c = q[..., :3].astype('f4'); a = q[..., 3]; lum = c.mean(2, keepdims=True); lamp = v[..., None]
stone = np.asarray(Image.fromarray(raw.astype('u1')).convert('L').resize((640, 640), Image.LANCZOS)).astype('f4')[:UH, :UW]
stone = stone - soft(stone, 9); stone = np.clip(stone / stone.std(), -2.2, 2.2)[..., None] + grain(UH, UW)[..., None] * .06
new = (lum + (c - lum) * .38) * np.array([1.06, 1.0, .91]); new = (new - 70) * 1.12 + 82 + stone * 9 * np.clip(lum / 90, .25, 1)
yy3, xx3 = np.mgrid[0:UH, 0:UW].astype('f4')
def mask(pts, blur=0):
    m = Image.new('L', (UW * 2, UH * 2)); ImageDraw.Draw(m).polygon([(x * 2, y * 2) for x, y in pts], fill=255); m = m.resize((UW, UH), Image.LANCZOS)
    return np.asarray(m.filter(ImageFilter.GaussianBlur(blur)) if blur else m).astype('f4')[..., None] / 255
steps = mask([(152, 474), (276, 272), (386, 318), (258, 526)], 1.2)      # lighter with every step, the light comes from above
new *= 1 + steps * (.04 + .5 * np.clip((480 - yy3) / 210, 0, 1) ** 1.5)[..., None]
# inside the arch
slope = 45 / 92; arch = [(302, 273), (302, 197), (305, 184), (312, 174), (322, 168), (334, 167), (346, 171), (358, 178), (370, 189), (380, 203), (388, 221), (393, 242), (393, 316)]
sky = np.zeros_like(new); t = np.clip((yy3 - (xx3 - 302) * slope - 165) / 100, 0, 1)[..., None]
sky[:] = np.array([206, 200, 172]) * (1 - t) + np.array([70, 66, 60]) * t
inn = Image.fromarray(np.clip(sky, 0, 255).astype('u1')); dr = ImageDraw.Draw(inn)
for k in range(6):                                                       # six more steps going up, narrower and brighter
    y0 = 274 - k * 13; x0, x1 = 300 + k * 4, 395 - k * 4; b = 1 + k * .13
    P = lambda x, y: (x, y + (x - 302) * slope)
    dr.polygon([P(x0, y0), P(x1, y0), P(x1, y0 - 8), P(x0, y0 - 8)], fill=tuple(int(min(255, z * b)) for z in (74, 69, 60)))
    dr.polygon([P(x0, y0 - 8), P(x1, y0 - 8), P(x1 - 4, y0 - 13), P(x0 + 4, y0 - 13)], fill=tuple(int(min(255, z * b)) for z in (142, 135, 116)))
    dr.line([P(x0, y0 - 8), P(x1, y0 - 8)], fill=tuple(int(min(255, z * b)) for z in (176, 166, 140)), width=1)
inn = np.asarray(inn.filter(ImageFilter.GaussianBlur(.5))).astype('f4')
inn *= (1 - .45 * np.clip(1 - (xx3 - 302) / 12, 0, 1) - .25 * np.clip(1 - (393 - xx3) / 9, 0, 1))[..., None]
m = mask(arch); keep = np.where(v[..., None], 1.0, 0.0); m = m * (1 - keep * (yy3 < 185)[..., None]); new = new * (1 - m) + inn * m
new = np.where(lamp & (m < .5), c, new); new = np.clip(new * .86, 0, 255)
up = Image.fromarray(np.dstack([new, a]).astype('u1'), 'RGBA'); solid = Image.fromarray(np.where(a > 225, 255, 0).astype('u1'))
# moss and creepers on the damp side: the foot, the copings, the right pier
layer = Image.new('RGBA', up.size); mp = Image.fromarray(pads.astype('u1'), 'RGBA')
def tuft(x, y, w, h, k, rot=0):
    z = mp.crop((k * 128, 0, k * 128 + 128, 96)).resize((w, h), Image.LANCZOS).rotate(rot, expand=True, resample=Image.BICUBIC); layer.alpha_composite(z, (int(x - z.width / 2), int(y - z.height / 2)))
for x, y, w, h, k, ro in [(440, 200, 44, 26, 0, -20), (452, 232, 26, 52, 1, 0), (446, 276, 20, 48, 2, 0), (452, 322, 18, 40, 3, 0), (290, 92, 50, 20, 4, 0), (262, 150, 34, 22, 5, 15), (258, 186, 18, 44, 1, 0), (420, 160, 34, 16, 2, 0),
                          (452, 470, 40, 40, 3, 25), (420, 492, 60, 26, 0, 25), (372, 514, 60, 26, 4, 25), (330, 538, 54, 24, 5, 25), (400, 440, 30, 26, 1, 25), (250, 262, 34, 18, 2, 55), (205, 338, 30, 16, 4, 55), (404, 318, 30, 16, 5, 55), (345, 408, 32, 16, 0, 55),
                          (128, 492, 40, 20, 1, 0), (278, 552, 44, 20, 2, 0), (160, 466, 26, 14, 3, 0), (236, 418, 26, 12, 4, 25), (372, 300, 24, 12, 5, 25)]: tuft(x, y, w, h, k, ro)
la = np.asarray(layer).copy(); la[..., 3] = np.minimum(la[..., 3], np.asarray(solid)); la[mask(arch)[..., 0] > .2, 3] = 0; la[..., 3] = np.where(v, 0, la[..., 3])
la[..., :3] = np.clip(la[..., :3] * (.75 + .5 * np.clip(lum / 130, 0, 1)), 0, 255); up.alpha_composite(Image.fromarray(la, 'RGBA'))
up.save(OUT + '/up.webp', quality=88, method=6)
r2 = np.asarray(up).copy(); r2[..., 3] = np.minimum(r2[..., 3], np.asarray(Image.open(f'{st}/rail.webp').convert('RGBA'))[..., 3]); Image.fromarray(r2, 'RGBA').save(OUT + '/uprail.webp', quality=88, method=6)
for n, o in (('31', 'down'), ('left', 'downl'), ('right', 'downr')):      # the small lamps burn amber instead of violet
    q = np.asarray(Image.open(f'{st}/{n}.webp').convert('RGBA')).copy(); v = (q[..., 2].astype(int) > q[..., 1] + 22) & (q[..., 2] > q[..., 0])
    q[v] = q[v][:, [2, 0, 1, 3]]; Image.fromarray(q).save(f'{OUT}/{o}.webp', quality=88, method=6)
print(json.dumps({'wall': [SW, H]}))
