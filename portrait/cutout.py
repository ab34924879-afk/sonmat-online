"""검은 배경 일러스트에서 인물만 오려 선택창 틀(가로 0.52, 인물 키 88%)에 맞춰 WebP로 저장.
사용: python3 portrait/cutout.py 원본.png portrait/img/knight_m.webp"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

T = 34          # 이 밝기 이하이면서 바깥과 이어진 곳은 배경
OUT_H = 1200

def cut(src, dst):
    im = Image.open(src).convert('RGB')
    a = np.asarray(im).astype(np.float32)
    g = a.max(axis=2)
    dark = Image.fromarray(((g <= T) * 255).astype(np.uint8)).copy()
    for xy in [(0, 0), (dark.width - 1, 0), (0, dark.height - 1), (dark.width - 1, dark.height - 1)]:
        if dark.getpixel(xy) == 255:
            ImageDraw.floodfill(dark, xy, 128)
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
    cut(sys.argv[1], sys.argv[2])
