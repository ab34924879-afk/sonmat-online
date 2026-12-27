"""모래마을 입체감 (world/relief.js): 새 그림 없이, 있는 건물 그림에 빛과 그늘을 입히고 바닥 높이 지도로 음영 무늬를 만든다.
  python3 tools/build_relief.py [bld|ground]      (numpy, scipy, Pillow)
  건물: art/field/dbld1.webp, dbld2.webp (원본 그대로 둠) -> dbld1r.webp, dbld2r.webp. 칸 배치와 크기, 투명한 부분은 원본과 같다.
        건물마다 벽면을 다각형으로 적어 두고 햇빛(화면 왼쪽 위) 방향으로 면별 밝기, 드리운 그림자, 처마 밑 그늘, 돔의 둥근 음영을 계산해 곱한다.
  바닥: 코드로 만든 높이 지도 -> 법선 조명 + 드리운 그림자 + 틈새 그늘(AO) -> rl_sand, rl_pave, rl_road (이어 붙는 무늬, 외부 재료 없음)."""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art', 'field')
META = json.load(open(os.path.join(D, 'meta.json')))

# coordinates are pixels of the building's own cell. shade: planes that face right, away from the sun. top: planes that face the sky (drawn after
# shade, so an awning over a shaded wall stays lit). cast: (strength, polygon) shadow of one part on another. dome: cx, cy, rx, ry, lowest y.
# cyl: x0, x1, y0, y1 of an upright round wall
B = {
 'dbld1': [
  dict(shade=[[(165,12),(208,8),(205,120),(207,200),(165,208)]],
       cast=[(.72,[(206,176),(335,212),(320,240),(190,208)]), (.74,[(66,226),(100,262),(150,291),(215,289),(290,263),(350,239),(376,230),(376,300),(300,335),(130,335),(60,330)])]),
  dict(shade=[[(260,143),(370,88),(382,92),(378,318),(300,362),(262,374)], [(202,43),(260,20),(260,88),(240,102),(202,117)]],
       top=[[(32,107),(95,82),(95,108),(202,118),(262,90),(370,88),(260,143)], [(95,30),(150,8),(258,22),(202,43)]],
       cast=[(.66,[(202,117),(260,88),(306,99),(250,129)]), (.76,[(4,182),(100,205),(190,226),(205,208),(243,178),(243,322),(180,335),(8,310)])]),
  dict(shade=[[(278,218),(408,141),(420,150),(420,490),(360,524),(280,540)]],
       top=[[(28,187),(150,110),(262,120),(408,143),(278,218)]],
       cast=[(.68,[(205,168),(262,122),(338,142),(280,184)]), (.62,[(122,361),(230,376),(255,357),(277,364),(277,384),(248,402),(142,382)]), (.7,[(60,372),(107,345),(114,348),(114,384),(92,402)]),
             (.8,[(290,358),(375,330),(378,348),(300,385)])],
       dome=[(195,62,55,56,66)], cyl=[(126,263,52,150)]),
  dict(shade=[[(234,105),(322,48),(322,150),(300,206),(254,215),(234,222)], [(254,224),(303,206),(303,312),(270,324),(254,324)], [(320,218),(396,199),(410,300),(320,306)], [(202,64),(282,38),(290,56),(202,91)]],
       top=[[(20,74),(95,38),(108,46),(108,64),(202,91),(290,56),(322,48),(234,105)], [(108,45),(170,15),(280,38),(202,64)]],
       cast=[(.68,[(202,91),(282,57),(302,62),(226,100)]), (.7,[(18,118),(130,138),(216,156),(230,160),(230,178),(130,158),(20,138)]), (.74,[(284,205),(330,196),(345,204),(300,214)])]),
  dict(side=1, cast=[(.8,[(84,335),(225,335),(222,342),(90,342)])]),
 ],
 'dbld2': [
  dict(shade=[[(170,116),(253,84),(255,108),(200,155),(200,374),(172,374)], [(245,178),(340,130),(380,205),(354,326),(300,352),(245,368)]],
       top=[[(18,90),(80,60),(220,60),(253,84),(170,116)], [(200,157),(255,110),(338,128),(245,178)]], half=[[(258,192),(328,158),(378,205),(302,246)]],
       cast=[(.7,[(200,158),(245,178),(245,368),(200,374)]), (.62,[(70,231),(148,243),(160,250),(160,266),(78,250)]), (.68,[(150,108),(216,88),(253,86),(182,114)]), (.74,[(262,226),(302,247),(350,224),(350,250),(300,275),(262,262)])],
       dome=[(151,60,63,58,72)], cyl=[(80,221,56,106)]),
  dict(shade=[[(153,98),(205,68),(212,120),(224,388),(153,396)], [(222,250),(268,220),(278,388),(222,412)], [(153,396),(292,385),(298,505),(240,540),(153,564)]],
       top=[[(228,412),(285,384),(292,395),(235,426)], [(60,42),(120,6),(190,20),(145,56)]], half=[[(154,160),(192,143),(237,162),(192,180)]],
       cast=[(.66,[(6,452),(100,479),(128,440),(144,446),(144,500),(118,536),(14,522)]), (.64,[(18,384),(150,392),(152,408),(22,398)]), (.72,[(44,28),(145,58),(160,70),(150,92),(60,85)]), (.78,[(156,268),(192,272),(240,258),(236,282),(170,302)]), (.76,[(194,275),(222,266),(222,400),(196,392)])]),
  dict(shade=[[(100,108),(165,78),(172,176),(110,178),(100,200)], [(322,95),(385,50),(390,136),(322,170)], [(312,206),(318,190),(403,134),(410,246),(340,302),(312,318)], [(110,276),(152,262),(152,302),(112,317)]],
       top=[[(25,98),(165,32),(182,58),(100,108)]],
       cast=[(.7,[(218,118),(318,136),(326,124),(320,150),(222,140)]), (.7,[(58,232),(110,246),(164,218),(166,262),(112,280),(60,272)]), (.76,[(110,180),(168,152),(238,168),(188,192)])],
       dome=[(308,46,48,44,58)]),
  dict(shade=[[(249,50),(316,28),(312,130),(249,145)], [(249,152),(323,137),(325,216),(300,240),(252,262)], [(195,258),(222,262),(222,340),(220,505),(197,518)], [(260,322),(354,284),(366,458),(330,482),(260,508)]],
       top=[[(17,222),(95,190),(225,250),(195,258)], [(172,140),(249,152),(323,136),(312,126),(249,143),(180,130)], [(176,20),(238,2),(316,18),(249,40)]], half=[[(222,302),(300,240),(352,270),(260,322)]],
       cast=[(.72,[(222,342),(260,332),(260,506),(222,500)]), (.68,[(98,190),(190,215),(232,178),(232,246),(196,254),(110,232)]), (.62,[(12,384),(70,399),(94,380),(104,388),(104,428),(24,424)]), (.68,[(20,250),(170,290),(195,292),(195,302),(24,262)])]),
  dict(shade=[[(168,72),(232,42),(235,76),(170,105)], [(215,188),(340,105),(352,76),(362,262),(320,278),(215,320)]],
       top=[[(75,50),(150,28),(232,42),(168,72)], [(18,125),(70,85),(185,110),(120,160)]], half=[[(122,160),(215,85),(308,128),(225,197)]],
       cast=[(.68,[(172,104),(235,76),(272,86),(208,116)]), (.68,[(122,164),(190,186),(190,300),(125,292)]), (.72,[(18,136),(118,163),(122,176),(24,150)]), (.7,[(225,198),(308,150),(332,130),(332,190),(230,240)])]),
 ]}

def poly(sz, p, blur):
    S = 3; im = Image.new('L', (sz[0]*S, sz[1]*S)); ImageDraw.Draw(im).polygon([(x*S, y*S) for x, y in p], fill=255)
    a = np.asarray(im.resize(sz, Image.BOX), np.float32)/255
    return nd.gaussian_filter(a, blur)[..., None] if blur else a[..., None]

SUN, SKY = np.array([1.10, 1.075, 1.02], np.float32), np.array([.645, .60, .655], np.float32)  # the lit side is warm, the shaded side cooler, never black
def relight(rgba, b):
    h, w = rgba.shape[:2]; c = rgba[..., :3].astype(np.float32)/255; al = rgba[..., 3].astype(np.float32)/255; sz = (w, h)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    L = np.ones((h, w, 3), np.float32)*SUN
    mix = lambda a, v: L*(1-a)+a*np.asarray(v, np.float32)
    if b.get('side'):  # the arch: round pillars, each turning away from the sun on its right
        for x0, x1 in ((25, 78), (222, 277)):
            t = np.clip((xx-x0)/(x1-x0), 0, 1); m = ((xx >= x0) & (xx <= x1) & (yy > 120) & (yy < 280)).astype(np.float32)[..., None]
            L = L*(1-m)+m*(SUN*(1-t[..., None]**1.6)+SKY*t[..., None]**1.6)
        m = nd.gaussian_filter(((xx > 165) & (yy < 122)).astype(np.float32)*np.clip((xx-165)/70, 0, 1), 1.5)[..., None]; L = mix(m*.75, SKY)
    for p in b.get('shade', []): L = mix(poly(sz, p, .6), SKY)
    for x0, x1, y0, y1 in b.get('cyl', []):
        n = (xx-(x0+x1)/2)/((x1-x0)/2); m = ((np.abs(n) <= 1) & (yy >= y0+14*np.sqrt(np.clip(1-n*n, 0, 1))) & (yy <= y1)).astype(np.float32)
        t = np.clip(.5+.62*n, 0, 1)[..., None]; m = nd.gaussian_filter(m, .7)[..., None]; L = L*(1-m)+m*(SUN*1.02*(1-t)+SKY*t)
    for p in b.get('half', []): L = mix(poly(sz, p, .6), (SUN+SKY)/2)
    for p in b.get('top', []): L = mix(poly(sz, p, .6)*.85, SUN*1.07)
    for p in b.get('cast', []): L = L*(1-poly(sz, p[1], 1.3)*(1-np.array([p[0], p[0]*.98, min(1, p[0]*1.05)], np.float32)))
    for cx, cy, rx, ry, yb in b.get('dome', []):
        nx, ny = (xx-cx)/rx, (yy-cy)/ry; r2 = nx*nx+ny*ny; nz = np.sqrt(np.clip(1-r2, 0, 1)); m = nd.gaussian_filter(((r2 <= 1.02) & (yy <= yb)).astype(np.float32), .6)[..., None]
        lit = np.clip(-nx*.62-ny*.55+nz*.56, 0, 1)[..., None]; L = L*(1-m)+m*(SKY*.92+(SUN*1.16-SKY*.92)*lit**.8)
    # ground occlusion: the last part above the ground, following the bottom outline of the picture
    solid = al > .5; bot = np.where(solid.any(0), h-1-np.argmax(solid[::-1], 0), 0).astype(np.float32); bot = nd.maximum_filter1d(bot, 9); bot = nd.gaussian_filter1d(bot, 4)
    up = np.clip((bot[None, :]-yy)/46, 0, 1)[..., None]; L = L*(.74+.26*up**.7)
    # small relief: cracks, holes, beams and window grilles become slightly raised or sunk (light from the upper left), limited so nothing turns gritty
    lum = c @ np.array([.3, .59, .11], np.float32); a0 = nd.gaussian_filter(al, 1.0)+1e-3; s = nd.gaussian_filter(lum*al, 1.0)/a0
    e = (nd.shift(s, (-1, -1), order=1, mode='nearest')-nd.shift(s, (1, 1), order=1, mode='nearest')); inner = nd.minimum_filter(al, 5) > .95
    L = L*(1-np.clip(e*.9, -.10, .10)*inner)[..., None] if True else L
    # fire, lamps and the magic circle keep their own light
    glow = np.clip((c[..., 0]-.80)/.12, 0, 1)*np.clip((c[..., 0]-c[..., 2]-.42)/.14, 0, 1); glow = np.clip(nd.gaussian_filter(glow, 2.2)*1.7, 0, 1)[..., None]*(1 if b.get('glow', 1) else 0)
    L = L*(1-glow)+glow
    o = c*L; o = np.where(o > .9, .9+(o-.9)*.45, o)  # soft shoulder, so pale edges do not burn out
    out = rgba.copy(); out[..., :3] = np.clip(o*255+.5, 0, 255).astype(np.uint8); return out

def buildings():
    for n, L in B.items():
        im = np.array(Image.open(f'{D}/{n}.webp').convert('RGBA')); out = im.copy()
        for k, b in enumerate(L):
            x, y, w, h = META[n][k][:4]; out[y:y+h, x:x+w] = relight(im[y:y+h, x:x+w], b)
        assert (out[..., 3] == im[..., 3]).all()
        Image.fromarray(out).save(f'{D}/{n}r.webp', quality=90, method=6, alpha_quality=100); print(n+'r', os.path.getsize(f'{D}/{n}r.webp')//1024, 'KB')

# ---------------------------------------------------------------- ground
rng = np.random.default_rng(664)
def fbm(n, cells, octv=4, gain=.5):  # tileable smooth noise, 0..1
    o = np.zeros((n, n), np.float32); a = 1; t = 0
    for q in range(octv):
        c = cells*2**q
        if c > n//2: break
        g = rng.random((c, c)).astype(np.float32); z = nd.zoom(np.pad(g, 3, mode='wrap'), n/c, order=3, grid_mode=True, mode='grid-wrap'); p = round(3*n/c); o += a*z[p:p+n, p:p+n]; t += a; a *= gain
    return o/t
LT = np.array([.94, -.33])  # the way the light travels, in tile space (screen: to the right and a little down)
def lit(H, scale, elev=.62, cast=1., ao=6):
    """height map (pixels) -> light, ~1 on flat ground: normal light x cast shadow x occlusion"""
    gx = (np.roll(H, -1, 1)-np.roll(H, 1, 1))/2*scale; gy = (np.roll(H, -1, 0)-np.roll(H, 1, 0))/2*scale; nz = 1/np.sqrt(gx*gx+gy*gy+1)
    ce, se = np.cos(np.arcsin(elev)), elev; diff = np.clip((gx*LT[0]+gy*LT[1])*nz*ce+nz*se, 0, 2)/se
    sh = np.zeros_like(H); tan = se/ce
    for s in range(1, 15):
        up = nd.shift(H, (LT[1]*s, LT[0]*s), order=1, mode='grid-wrap'); sh = np.maximum(sh, np.clip((up-H)*scale-tan*s, 0, 1.5)/1.5)
    occ = np.clip((nd.gaussian_filter(H, ao, mode='wrap')-H)*scale*.10, 0, .45)
    return diff*(1-.45*cast*sh)*(1-occ)
def save(n, rgb, q=84):
    Image.fromarray(np.clip(rgb*255+.5, 0, 255).astype(np.uint8)).save(f'{D}/{n}.webp', quality=q, method=6); print(n, os.path.getsize(f'{D}/{n}.webp')//1024, 'KB')
def stones(n, count, r0, r1, H, A, col, squash=1.):
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
    for _ in range(count):
        cx, cy, r, a = rng.random()*n, rng.random()*n, r0+rng.random()**2*(r1-r0), rng.random()*3.14
        dx = (xx-cx+n/2) % n-n/2; dy = (yy-cy+n/2) % n-n/2; u = dx*np.cos(a)+dy*np.sin(a); v = (-dx*np.sin(a)+dy*np.cos(a))/(.6+rng.random()*.3)
        an = np.arctan2(v, u); d = np.hypot(u, v)/(r*(1+.12*np.sin(an*3+a*5)+.08*np.sin(an*5+a*9))); m = np.clip((1-d)*r*.8, 0, 1)
        H += m*np.sqrt(np.clip(1-d*d, 0, 1))*r*.55*squash; A[:] = A*(1-m[..., None])+m[..., None]*np.array(col)*(.86+rng.random()*.28)
SAND = np.array([.690, .495, .262], np.float32)
def ground():
    n = 768; yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)/n
    # wind-blown sand, 6 tiles: ripples across the wind that break up and fade, over low swells, with a few half-buried stones
    warp = fbm(n, 4, 3)*.55; ph = (xx*21+yy*9+warp*9)*2*np.pi; saw = .5+.5*np.sin(ph+.55*np.sin(ph)); amp = np.clip(fbm(n, 5, 3)*2.6-.82, .06, 1)
    H = saw*amp*3.3+fbm(n, 6, 4)*24+fbm(n, 96, 2)*1.4; A = np.ones((n, n, 3), np.float32)*SAND; A *= (.93+.14*fbm(n, 8, 4))[..., None]; A *= (.965+.07*rng.random((n, n), np.float32))[..., None]
    stones(n, 46, 3, 9, H, A, (.62, .50, .36)); I = lit(H, .62, ao=9); save('rl_sand', A*np.clip(.28+.72*I, .5, 1.3)[..., None])
    # worn sandstone slabs, 4 tiles: rows of slabs of uneven length, chipped rounded edges, each a little higher or tilted, sand in the joints
    n = 768; yy, xx = np.mgrid[0:n, 0:n].astype(np.float32); H = np.zeros((n, n), np.float32); A = np.ones((n, n, 3), np.float32)*SAND*.80
    wob = (fbm(n, 24, 3)-.5)*9; wob2 = (fbm(n, 24, 3)-.5)*9; rows = [0]
    for f in (.15, .105, .17, .12, .16, .10, .14, .115): rows.append(rows[-1]+f*n)
    rows = [r*n/rows[-1] for r in rows]
    for r in range(8):
        x = rng.random()*90; end = x+n
        while x < end-1:
            wd = 70+rng.random()*120; wd = end-x if end-x-wd < 70 else wd; y0, y1 = rows[r], rows[r+1]
            dx = (xx-(x+wd/2)+n/2) % n-n/2+wob; dy = (yy-(y0+y1)/2+n/2) % n-n/2+wob2; qx, qy = np.abs(dx)-(wd/2-4-9), np.abs(dy)-((y1-y0)/2-4-9)
            d = 9-(np.hypot(np.maximum(qx, 0), np.maximum(qy, 0))+np.minimum(np.maximum(qx, qy), 0)); m = np.clip(d/1.2, 0, 1); bev = np.clip(d/7, 0, 1); bev = 1-(1-bev)**2
            tone = .90+rng.random()*.20; hue = np.array([.80, .605+rng.random()*.03, .375+rng.random()*.06]); tilt = dx/wd*(rng.random()-.5)*4+dy/(y1-y0)*(rng.random()-.5)*4
            H = np.where(d > 0, bev*(7+rng.random()*2.5)+tilt*bev, H); A = A*(1-m[..., None])+m[..., None]*hue*tone; x += wd
    H += fbm(n, 32, 4)*3.2+(fbm(n, 90, 2) > .80)*-.9; ck = np.abs(fbm(n, 7, 4)-.5); H -= np.clip(1-ck/.006, 0, 1)*2.2
    A *= (.93+.14*fbm(n, 12, 4))[..., None]; I = lit(H, .8, ao=7); save('rl_pave', A*np.clip(.30+.70*I, .40, 1.25)[..., None])
    # trodden road, 5 tiles: packed earth a step darker than the sand, dents, and flat stones pressed into it
    n = 768; H = fbm(n, 9, 5)*15+fbm(n, 80, 2)*1.6; A = np.ones((n, n, 3), np.float32)*np.array([.500, .345, .190]); A *= (.88+.24*fbm(n, 10, 4))[..., None]; A *= (.96+.08*rng.random((n, n), np.float32))[..., None]
    stones(n, 70, 8, 23, H, A, (.60, .49, .36), .42); stones(n, 90, 3, 7, H, A, (.60, .50, .38)); I = lit(H, .62, ao=9); save('rl_road', A*np.clip(.34+.66*I, .42, 1.28)[..., None])
if __name__ == '__main__':
    w = sys.argv[1] if len(sys.argv) > 1 else ''
    if w != 'ground': buildings()
    if w != 'bld': ground()
