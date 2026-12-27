"""지하던전 입구의 내려가는 계단: python3 -I tools/build_dkstairs.py <base.png> <wall.png> <slab.png> <out.png>
base의 아치·난간·문턱은 그대로 두고, 난간 안쪽만 새로 그린다. 단마다 앞으로 DX, 아래로 DZ 내려가는 진짜 좌표로 계산하므로
문턱이 가장 높고 아치 쪽으로 갈수록 낮아지고 어두워진다. 앞면(챌판)은 보는 사람에게 등을 돌려 보이지 않는다."""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
base, wallp, slabp, out = sys.argv[1:5]
K = 2; W = H = 1024; X0, Y0, X1, Y1 = 150, 430, 710, 860       # only this window is computed
im = Image.open(base).convert('RGBA')
wall = np.asarray(Image.open(wallp).convert('RGB'), np.float32)
slab = np.asarray(Image.open(slabp).convert('RGB'), np.float32)
A = (160.0, 744.0); U = .39; V = -.57; DX = 46.0; DZ = 16.0; N = 15; RW = 620.0   # foot of the wall at the threshold, slopes of the two ground directions, tread, drop
yy, xx = np.mgrid[Y0 * K:Y1 * K, X0 * K:X1 * K].astype(np.float32)
xx = (xx + .5) / K; yy = (yy + .5) / K
def tex(t, u, v):
    return t[np.mod(v, t.shape[0]).astype(int), np.mod(u, t.shape[1]).astype(int)]
smooth = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
dark = lambda x: 1 - .45 * smooth(300, 500, x) - .53 * smooth(470, 640, x)                   # daylight dies along the stairwell
# side wall: one plane from the coping down into the ground; courses run with the ground direction
wv = yy - (A[1] + V * (xx - A[0]))
g = tex(wall, (xx - 100) * 3.4, (wv + 400) * 4.0) * np.array([1.02, .99, .93])
g = np.clip((g - 92) * 1.25 + 84, 0, 255)
depth = np.clip(wv, 0, None)
L = .74 * dark(xx + depth * .35) * (1 - .30 * smooth(0, 120, depth))
L *= 1 - .45 * (1 - smooth(-28, -14, wv)) * (xx < 447)           # shade under the coping
r = g * L[..., None]
# treads, far to near
for k in range(N - 1, -1, -1):
    x0 = A[0] + k * DX; y0 = A[1] + V * k * DX + (k + 1) * DZ      # near left corner of this tread
    # solve p = corner + a*(1,U) + b*(1,V)
    dx, dy = xx - x0, yy - y0
    b = (U * dx - dy) / (U - V); a = dx - b
    m = (a >= 0) & (b >= 0) & (b <= DX) & (a <= RW)
    f = b / DX
    rows = 1024 / 6
    t = np.clip((tex(slab, a * 2.3 + k * 311, (k % 6 + .10 + (1 - f) * .80) * rows) - 118) * 1.7 + 118, 0, 255)
    t = t.mean(-1, keepdims=True) * np.array([1.05, 1.0, .93])     # plain grey, as the threshold
    fall = max(.0, 1 - (k / 12.0)) ** 1.0
    s = (.16 + .84 * smooth(.02, .74, f))                          # the step above throws its shadow on the near part
    s *= .60 + .40 * smooth(0, 26, a)                            # contact shade at the wall
    c = t * (1.22 * fall * s * (dark(xx) * .5 + .5))[..., None]
    lip = f > .84                                                # worn, light far edge: the brink of the next drop
    n = .8 + .2 * np.sin(a * .9 + k) * np.sin(a * .23 + 2 * k)
    c = np.where((lip & (f < .97))[..., None], c * .35 + np.array([222, 217, 203]) * (fall ** .8 * .74 * n * (dark(xx) * .6 + .4))[..., None], c)
    c = np.where((f >= .97)[..., None], np.array([12, 12, 11]), c)
    c = np.where((a < 1.6)[..., None], np.array([10, 10, 9]), c)
    r[m] = c[m]
r = np.maximum(r, 0)
r += np.array([4, 5, 6]) * .8
new = Image.new('RGB', (W, H))
new.paste(Image.fromarray(r.clip(0, 255).astype(np.uint8)).resize((X1 - X0, Y1 - Y0), Image.LANCZOS), (X0, Y0))
# what gets repainted: inside the coping, the right pillar, the right-hand wall, the corner post and the threshold
P = [(160.5, 716), (195, 695.5), (242, 664.5), (317, 621.5), (392, 581.5), (445, 551), (446, 578), (497, 549), (500, 520), (528, 500), (560, 468), (600, 440), (699, 440),
     (698.5, 586), (688, 594), (686.5, 654), (678, 662), (612, 704), (560, 737), (530, 752.5), (520, 758), (505, 755), (479, 743), (461, 750), (430, 769), (427.5, 774), (428, 794), (431.5, 802), (431.5, 848), (160.5, 743)]
M = Image.new('L', (W * 4, H * 4)); ImageDraw.Draw(M).polygon([(x * 4, y * 4) for x, y in P], fill=255)
M = np.asarray(M.resize((W, H), Image.LANCZOS), np.float32) / 255
Y, X = np.mgrid[0:H, 0:W]
line = 578 + V * (X - 446)                                      # inside the tunnel the new wall fades into the painted one
fade = np.where(X > 499, np.clip((Y - (line - 34)) / 34, 0, 1), 1)
M = (M * fade)[..., None]
a = np.asarray(im, np.float32).copy()
a[..., :3] = a[..., :3] * (1 - M) + np.asarray(new, np.float32) * M
a[..., 3] = np.maximum(a[..., 3], M[..., 0] * 255)
Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA').save(out)
