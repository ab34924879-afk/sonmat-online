"""넓힌 솔빛 마을의 1.5배 상점 그림 (world/solbig.js).
python3 tools/build_solbig.py <raw_dir>
raw_dir: 원본 그림(art/field/tbld1·2, art/shop/*)을 키워 자홍색 바탕에 놓고 이미지 모델로 같은 모습 그대로 또렷하게 다시 그린 것.
  {smith,armor,potion,sage}_1.png 닫힌 문, _o.png 열린 문 (1152x1344), {종류}-b.png / -c.png 실내와 계산대 (1152x1088)
바탕을 지우고, 원본과 자리(이동·크기)와 색을 맞춘 뒤 art/field/sbig.webp, sbigo.webp, art/shop/big/*.webp 와 meta에 넣는다. 원본 파일은 그대로 둔다."""
import sys, json, os, numpy as np
from PIL import Image, ImageFilter, ImageDraw
RAW = sys.argv[1]
SH = [('smith', 'tbld1', 0, 2.0), ('armor', 'tbld1', 1, 2.0), ('potion', 'tbld2', 0, 2.0), ('sage', 'tbld2', 1, 1.6)]
DOOR = {'smith': (325, 330, 368, 430), 'armor': (323, 340, 368, 460), 'potion': (70, 260, 115, 370), 'sage': (64, 310, 114, 410)}

def key(im):
    """flat magenta joined to the picture's edge becomes clear; the one-pixel rim is unmixed so no pink stays"""
    a = np.asarray(im.convert('RGB')).astype(np.int16); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mag = np.minimum(r, b) - g
    m = Image.fromarray(np.where((mag > 150) & (np.minimum(r, b) > 170), 255, 0).astype(np.uint8)).copy(); w, h = m.size
    for p in ((0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)):
        if m.getpixel(p) == 255: ImageDraw.floodfill(m, p, 128)
    bg = np.asarray(m) == 128
    near = np.asarray(Image.fromarray((bg * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7))) > 0
    al = np.where(bg, 0, 255).astype(np.int16)
    rim = near & ~bg & (mag > 30)
    al[rim] = np.clip(255 - (mag[rim] - 30) * 255 // 190, 0, 255)
    f = np.maximum(al, 24)[..., None] / 255.0
    un = np.clip((a - (1 - f) * np.array([255, 0, 255])) / f, 0, 255)
    out = np.where(rim[..., None], un, a); s = np.minimum(out[..., 0], out[..., 2]) - out[..., 1]
    k = rim & (s > 0); out[k, 0] -= s[k]; out[k, 2] -= s[k]
    return Image.fromarray(np.dstack([out, al]).clip(0, 255).astype(np.uint8), 'RGBA')

def box(im, t=128): return Image.fromarray((np.asarray(im)[..., 3] > t).astype(np.uint8) * 255).getbbox()

def fit(raw, orig, f, bx=None):
    """raw picture -> the original's frame, f times larger, outline on outline; colours brought to the original's mean and spread"""
    k = key(raw); b1 = bx or box(k); b0 = [v * f for v in box(orig)]
    sx, sy = (b1[2] - b1[0]) / (b0[2] - b0[0]), (b1[3] - b1[1]) / (b0[3] - b0[1])
    W, H = round(orig.width * f), round(orig.height * f)
    p = np.asarray(k).astype(np.float32); p[..., :3] *= p[..., 3:] / 255   # premultiplied, so clear pixels do not bleed in
    p = Image.fromarray(p.clip(0, 255).astype(np.uint8), 'RGBA').crop((round(b1[0] - b0[0] * sx), round(b1[1] - b0[1] * sy), round(b1[0] - b0[0] * sx + W * sx), round(b1[1] - b0[1] * sy + H * sy))).resize((W, H), Image.LANCZOS)
    a = np.asarray(p).astype(np.float32); al = a[..., 3:]; a[..., :3] = np.where(al > 0, a[..., :3] * 255 / np.maximum(al, 1), 0)
    o = np.asarray(orig).astype(np.float32); mo, ma = o[..., 3] > 200, a[..., 3] > 200
    for c in range(3):
        u, v = o[..., c][mo], a[..., c][ma]; a[..., c] = (a[..., c] - v.mean()) * (.4 + .6 * u.std() / v.std()) + u.mean()
    return Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA'), b1, (sx * f, sy * f)

s = open('art/field/meta.js').read(); i = s.index('{'); j = s.rindex('}') + 1; M = json.loads(s[i:j])
cells, opens = [], []
for k, cat, n, f in SH:
    x, y, w, h = M[cat][n][:4]; o = Image.open(f'art/field/{cat}.webp').convert('RGBA').crop((x, y, x + w, y + h))
    c, b, sc = fit(Image.open(f'{RAW}/{k}_1.png'), o, f); print(k, c.size, 'scale', [round(v, 3) for v in sc])
    e, _, _ = fit(Image.open(f'{RAW}/{k}_o.png'), o, f, b)
    # 열린 문 그림에서는 문 둘레만 쓴다
    x0, y0, x1, y1 = [v * f for v in DOOR[k]]; m = 14 * f; mk = Image.new('L', c.size, 0); mk.paste(255, tuple(round(v) for v in (x0 - m, y0 - m, x1 + m, y1 + 4 * f))); mk = mk.filter(ImageFilter.GaussianBlur(4 * f))
    q = np.asarray(e).copy(); q[..., 3] = np.asarray(c)[..., 3]; mk = Image.fromarray(np.minimum(np.asarray(mk), np.asarray(e)[..., 3]))
    cells.append(c); opens.append(Image.composite(Image.fromarray(q, 'RGBA'), c, mk))
W = sum(c.width + 2 for c in cells) - 2; H = max(c.height for c in cells); X = 0; meta = []
A, B = Image.new('RGBA', (W, H)), Image.new('RGBA', (W, H))
for c, o in zip(cells, opens): A.paste(c, (X, 0)); B.paste(o, (X, 0)); meta.append([X, 0, c.width, c.height, c.width / 2, c.height - 1.0]); X += c.width + 2
A.save('art/field/sbig.webp', quality=90, method=6); B.save('art/field/sbigo.webp', quality=90, method=6)
M['sbig'] = meta; open('art/field/meta.js', 'w').write(s[:i] + json.dumps(M, separators=(',', ':')) + s[j:]); 
if os.path.exists('art/field/meta.json'): json.dump(M, open('art/field/meta.json', 'w'), separators=(',', ':'))
os.makedirs('art/shop/big', exist_ok=True)
for k, *_ in SH:
    for n in 'bc':
        o = Image.open(f'art/shop/{k}-{n}.webp').convert('RGBA'); c, b, sc = fit(Image.open(f'{RAW}/{k}-{n}.png'), o, 2); c.save(f'art/shop/big/{k}-{n}.webp', quality=90, method=5); print(k, n, c.size, [round(v, 3) for v in sc])
