"""들어가는 살림집 그림 (world/homes.js): python3 -I tools/build_homes.py <raw_dir>
raw_dir: 이미지 모델이 자홍색 바탕에 그린 원본. {집}-room.png 방(art/shop/big/potion-b.webp의 방 틀을 그대로 두고 가구만 바꾼 것),
2차/{집}-door.png·-ajar.png 원래 집 그림에서 문만 활짝·반쯤 연 것, 2차/stub.png 낮은 앞벽. 방은 바닥 마름모를 게임 칸에 맞추고, 문은 문 둘레만 떼어 원래 그림 위에 얹는다(나머지는 원본 픽셀 그대로).
art/homes/{집}-room.webp, {집}-open.webp, {집}-ajar.webp, front.webp 를 만든다."""
import sys, json, os, numpy as np
from PIL import Image, ImageFilter
RAW, RAW2 = sys.argv[1], sys.argv[1] + '/2차'; K = 3; W, H = 266 * K, 250 * K
M = json.load(open('art/field/meta.json')); x, y, w, h = M['tbld2'][2][:4]
HOUSE = {'house1': Image.open('art/town/house1.webp').convert('RGBA'), 'house2': Image.open('art/town/house2.webp').convert('RGBA'),
         'cottage': Image.open('art/field/tbld2.webp').convert('RGBA').crop((x, y, x + w, y + h))}
DOOR = {'house1': (34, 436, 146, 612), 'house2': (30, 200, 130, 340), 'cottage': (26, 236, 122, 392)}  # 원본 그림 속 문 상자

def key(im):
    a = np.asarray(im.convert('RGB')).astype(np.float32); m = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
    al = np.clip((170 - m) / 90, 0, 1); f = np.maximum(al, .1)[..., None]
    c = np.clip((a - (1 - f) * np.array([255, 0, 255])) / f, 0, 255); s = np.maximum(np.minimum(c[..., 0], c[..., 2]) - c[..., 1] - 60, 0) * (al < 1)
    c[..., 0] -= s; c[..., 2] -= s
    return np.dstack([c, al * 255])

def bbox(m): ys, xs = np.nonzero(m); return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1

def warp(a, size, m):
    """premultiplied, area-true enough for the 1.0~1.6x reductions used here"""
    p = a.copy(); p[..., :3] *= p[..., 3:] / 255; im = Image.fromarray(p.clip(0, 255).astype(np.uint8), 'RGBA')
    b = (m[2], m[5], m[2] + m[0] * size[0], m[5] + m[4] * size[1]); X0, Y0 = int(np.floor(min(0, b[0]))), int(np.floor(min(0, b[1])))
    pad = Image.new('RGBA', (max(im.width, int(b[2]) + 2) - X0, max(im.height, int(b[3]) + 2) - Y0)); pad.paste(im, (-X0, -Y0))
    o = np.asarray(pad.resize(size, Image.LANCZOS, box=(b[0] - X0, b[1] - Y0, b[2] - X0, b[3] - Y0))).astype(np.float32); al = o[..., 3:]
    return np.dstack([np.where(al > 0, o[..., :3] * 255 / np.maximum(al, 1), 0), al]).clip(0, 255).astype(np.uint8)

os.makedirs('art/homes', exist_ok=True)
for k, o in HOUSE.items():
    a = key(Image.open(f'{RAW if k == "house1" else RAW2}/{k}-room.png')); s = a[..., 3] > 128; x0, y0, x1, y1 = bbox(s)
    side = np.mean([np.nonzero(s[:, c])[0].max() for c in (x0 + 4, x1 - 5)])
    sx = (x1 - x0) / (224 * K); sy = (y1 - side) / (56 * K)              # 방 바닥: 폭 224px, 옆 모서리에서 앞 모서리까지 56px
    r = warp(a, (W, H), (sx, 0, (x0 + x1) / 2 - W / 2 * sx, 0, sy, y1 - (H - 8 * K) * sy))
    Image.fromarray(r, 'RGBA').save(f'art/homes/{k}-room.webp', quality=90, method=6); print(k, 'room', round(sx, 3), round(sy, 3), 'wall', round((side - y0 - (y1 - side)) / sy / K, 1))
    for n, out_name in (('door', 'open'), ('ajar', 'ajar')):
        d = key(Image.open(f'{RAW2}/{k}-{n}.png')); b = bbox(d[..., 3] > 128); q = bbox(np.asarray(o)[..., 3] > 128)
        sx, sy = (b[2] - b[0]) / (q[2] - q[0]), (b[3] - b[1]) / (q[3] - q[1])
        p = warp(d, o.size, (sx, 0, b[0] - q[0] * sx, 0, sy, b[1] - q[1] * sy)); oa = np.asarray(o)
        m = Image.new('L', o.size, 0); m.paste(255, DOOR[k]); m = np.asarray(m.filter(ImageFilter.GaussianBlur(3))).astype(np.float32)[..., None] / 255 * (oa[..., 3:] > 0) * (np.asarray(Image.fromarray(p[..., 3]).filter(ImageFilter.MinFilter(3)))[..., None] > 250)
        out = oa.astype(np.float32); out[..., :3] = out[..., :3] * (1 - m) + p[..., :3] * m
        Image.fromarray(out.clip(0, 255).astype(np.uint8), 'RGBA').save(f'art/homes/{k}-{out_name}.webp', quality=92, method=6); print(k, n, round(sx, 3), round(sy, 3), o.size)
# 앞벽: 안내 그림(1칸 = 5px)이 놓인 자리 그대로라 잘라서 줄이기만 한다
a = key(Image.open(f'{RAW2}/stub.png'))
Image.fromarray(warp(a, (290 * K, 190 * K), (5 / K, 0, 43, 0, 5 / K, 37)), 'RGBA').save('art/homes/front.webp', quality=92, method=6)
