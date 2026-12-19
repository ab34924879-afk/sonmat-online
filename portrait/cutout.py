"""검은 배경 일러스트에서 인물만 오려 선택창 틀(가로 0.52, 인물 키 88%)에 맞춰 WebP로 저장.
사용: python3 portrait/cutout.py 원본.png portrait/img/knight_m.webp [막힌 틈 최소 넓이]"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

T = 34          # 이 밝기 이하이면서 바깥과 이어진 곳은 배경
OUT_H = 1200

def cut(src, dst, pocket_min=400, T=T):
    im = Image.open(src).convert('RGB')
    a = np.asarray(im).astype(np.float32)
    g = a.max(axis=2)
    dark = Image.fromarray(((g <= T) * 255).astype(np.uint8)).copy()
    for xy in [(0, 0), (dark.width - 1, 0), (0, dark.height - 1), (dark.width - 1, dark.height - 1)]:
        if dark.getpixel(xy) == 255:
            ImageDraw.floodfill(dark, xy, 128)
    # pure-black pockets enclosed by the figure (inside a bow string, under an arm) are background too, when large and truly black
    bgm = np.asarray(dark) == 128
    pk = Image.fromarray(((g <= 1) & ~bgm).astype(np.uint8) * 255).copy()
    for y in range(0, pk.height, 5):
        for x in range(0, pk.width, 5):
            if pk.getpixel((x, y)) == 255:
                ImageDraw.floodfill(pk, (x, y), 100)
                m = np.asarray(pk).copy(); reg = m == 100
                m[reg] = 128 if reg.sum() > pocket_min else 50
                pk = Image.fromarray(m).copy()
    pocket = np.asarray(pk) == 128
    # grow pockets into their dark rim so no black halo stays round them
    pocket = np.asarray(Image.fromarray(pocket.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(5))) > 0
    dk = np.asarray(dark).copy(); dk[pocket & (g <= T)] = 128; dark = Image.fromarray(dk)
    bg = np.asarray(dark) == 128
    # background pixels keep a soft alpha from their brightness, so hair wisps and glow fade out instead of being cut
    alpha = np.where(bg, np.clip((g - 8) / (T - 8), 0, 1), 1.0)
    al = Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))
    alpha = np.asarray(al).astype(np.float32) / 255
    rgb = np.where(alpha[..., None] > 0.02, np.clip(a / np.maximum(alpha[..., None], 0.35), 0, 255), 0)
    rgba = np.dstack([rgb, alpha * 255]).astype(np.uint8)
    out = Image.fromarray(rgba, 'RGBA')
    ys, xs = np.where(alpha > 0.06)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    fig = out.crop((x0, y0, x1 + 1, y1 + 1))
    # same frame as the old 3D figures: figure 88% of the height, frame .52 wide, feet on the bottom edge
    H = OUT_H; fh = int(H * .88); W = int(H * .52)
    s = fh / fig.height
    if fig.width * s > W: s = W / fig.width
    fig = fig.resize((max(1, int(fig.width * s)), max(1, int(fig.height * s))), Image.LANCZOS)
    can = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    can.paste(fig, ((W - fig.width) // 2, H - fig.height - 6), fig)
    can.save(dst, 'WEBP', quality=86, method=6)
    print(dst, can.size, 'figure', fig.size)

if __name__ == '__main__':
    # 옷 속 새까만 그림자가 많은 그림은 세 번째 인자로 크게 (예: 100000이면 막힌 틈을 오리지 않음),
    # 어두운 옷이 배경과 이어져 비쳐 보이면 네 번째 인자(배경 밝기 기준, 기본 34)를 낮춘다
    cut(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 400, int(sys.argv[4]) if len(sys.argv) > 4 else T)
