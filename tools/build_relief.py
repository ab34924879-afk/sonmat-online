"""모래마을 입체감 (world/relief.js): 새 그림 없이, 있는 건물 그림에 빛과 그늘을 입히고 바닥 높이 지도로 음영 무늬를 만든다.
  python3 tools/build_relief.py [bld|one|ground|green]      (numpy, scipy, Pillow)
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

# 솔빛 마을과 그 밖의 마을: 그림 한 장이 건물 한 채 (열린 문 그림도 같은 다각형을 씀). off: polygon origin, ao: height of the ground shade, px
def shifted(b, d): return {k: ([(q[0], [(x+d, y+d) for x, y in q[1]]) for q in v] if k == 'cast' else [[(x+d, y+d) for x, y in q] for q in v] if k in ('shade', 'top', 'half', 'lift') else [(q[0]+d, q[1]+d, q[2]+d, q[3]+d) for q in v] if k == 'cyl' else v) for k, v in b.items()}
def lowR(dx=0, lift=()): return shifted(dict(ao=54, lift=list(lift),  # smith, armor: the long wall and the roof slope face right
   half=[[(205,235),(480,110),(700,0),(780,-45),(800,-20),(942,183),(383,440)]],
   shade=[[(383,440),(640,314),(942,186),(897,215),(897,365),(395,616),(390,500)], [(465+dx,296),(525+dx,235),(562+dx,250),(560+dx,290),(470+dx,336)], [(302,143),(333,140),(330,210),(302,220)]],
   top=[[(385,155),(585,240),(470,294),(385,250)], [(640,470),(770,403),(800,405),(828,436),(695,492)]],
   cast=[(.66, [(383,440),(942,186),(897,240),(395,492)]), (.76, [(48,264),(200,262),(385,442),(388,466),(200,292),(48,292)]), (.66, [(66,350),(245,428),(256,440),(256,474),(236,476),(70,388)]),
         (.68, [(560,252),(588,241),(652,258),(610,296),(482,340),(560,292)]), (.70, [(330,152),(330,212),(420,176),(412,140)]), (.72, [(338,458),(347,490),(338,530),(368,540),(376,500),(366,470)])]), 100)
LOW = {'smith': lowR(0, [[(540,425),(600,400),(645,415),(650,515),(600,525),(540,545)]]), 'armor': lowR(8, [[(578,355),(630,355),(640,395),(690,390),(685,470),(640,470),(625,510),(585,515)]]),
 'potion': shifted(dict(ao=54, lift=[[(590,480),(615,466),(645,466),(666,495),(655,530),(628,548),(600,535)], [(556,555),(580,525),(605,522),(632,560),(625,585),(585,608),(556,595)]], top=[[(0,182),(180,-40),(270,-10),(750,236),(545,438)], [(112,440),(150,425),(262,470),(246,500)]], half=[[(405,220),(560,158),(560,252),(487,298)]],
   shade=[[(553,452),(750,248),(912,244),(897,258),(897,437),(545,616),(546,500)], [(487,298),(560,254),(482,336)], [(638,146),(665,142),(663,200),(638,212)]],
   cast=[(.70, [(0,184),(548,440),(546,492),(44,240)]), (.70, [(487,300),(560,254),(632,286),(530,350),(480,336)]), (.72, [(664,152),(664,206),(752,238),(744,196)]), (.78, [(553,456),(750,252),(900,250),(897,284),(752,288),(560,496)])]), 100),
 'sage': shifted(dict(ao=54, lift=[[(537,495),(560,476),(595,476),(612,505),(605,540),(575,556),(545,540)]], top=[[(97,258),(275,33),(690,246),(505,446)], [(160,492),(190,462),(350,535),(300,562)]], cyl=[(303,366,140,206)],
   shade=[[(503,455),(690,254),(820,280),(818,460),(500,616)], [(328,66),(372,140),(366,152),(330,154)]],
   cast=[(.70, [(97,262),(502,450),(500,498),(136,312)]), (.68, [(362,150),(366,204),(452,244),(440,190)]), (.76, [(303,146),(366,146),(366,158),(303,160)]), (.78, [(505,456),(690,258),(862,290),(818,314),(692,296),(510,494)])]), 100)}
HOUSE = {
 'house1': dict(top=[[(105,45),(355,140),(265,395),(5,292)], [(35,345),(155,385),(120,448),(5,405)]], half=[[(105,178),(170,148),(196,258),(146,294)]],
   shade=[[(250,400),(350,150),(460,335),(428,346),(430,580),(240,668)], [(194,18),(236,14),(231,100),(194,110)]],
   cast=[(.68, [(10,296),(260,396),(246,424),(150,402),(30,332)]), (.66, [(18,412),(125,452),(166,382),(240,444),(212,486),(125,492),(36,444)]), (.70, [(146,296),(196,260),(246,288),(178,334)]), (.72, [(230,56),(230,96),(300,122),(296,88)]), (.78, [(250,402),(350,152),(460,337),(428,352),(355,200),(272,424)])]),
 'house2': dict(half=[[(85,112),(300,20),(388,146),(190,258)], [(300,200),(410,150),(480,215),(390,268)]],
   shade=[[(186,256),(302,198),(302,332),(188,384)], [(384,268),(480,219),(470,342),(380,372)], [(172,24),(208,16),(204,84),(172,98)]],
   cast=[(.80, [(180,256),(310,196),(306,228),(190,284)]), (.80, [(305,215),(385,268),(478,222),(470,330),(380,362),(310,347)]), (.78, [(20,186),(90,110),(180,250),(182,272),(90,142),(26,208)]), (.72, [(204,56),(204,90),(262,66),(256,40)])]),
 'cottage': dict(top=[[(130,14),(340,88),(245,252),(0,194)]], half=[[(125,80),(178,54),(217,115),(167,146)]],
   shade=[[(245,256),(342,92),(396,192),(374,206),(377,382),(248,418)], [(295,12),(327,8),(320,86),(295,88)]],
   cast=[(.68, [(0,196),(246,252),(244,284),(20,224)]), (.70, [(167,147),(217,116),(262,136),(204,170)]), (.78, [(246,258),(342,95),(396,194),(374,210),(344,132),(256,280)])])}
HOUSE.update({
 'inn': dict(top=[[(180,0),(560,120),(430,306),(300,265),(55,200)]], half=[[(185,75),(245,45),(279,105),(225,136)], [(350,125),(410,100),(448,165),(395,202)]],
   shade=[[(433,306),(550,130),(640,236),(606,256),(606,520),(445,587),(430,420)], [(500,30),(544,28),(536,120),(502,142)]],
   cast=[(.70, [(55,200),(210,250),(300,265),(430,306),(430,332),(300,292),(75,238)]), (.76, [(80,312),(430,422),(430,446),(85,338)]), (.72, [(225,136),(279,105),(322,118),(262,162)]), (.72, [(395,202),(448,165),(492,182),(426,228)]), (.80, [(435,306),(550,135),(640,238),(606,258),(550,176),(456,332)]), (.80, [(445,430),(606,356),(606,376),(445,456)])]),
 'store': dict(half=[[(145,70),(330,0),(478,205),(270,298)]], top=[[(285,65),(365,85),(325,150),(275,120)]], shade=[[(268,300),(478,206),(470,342),(260,454),(255,400)], [(325,150),(362,92),(395,130),(378,180),(330,195)]],
   cast=[(.76, [(270,298),(478,205),(470,250),(275,346)]), (.78, [(10,205),(140,75),(265,290),(262,310),(140,105),(25,222)]), (.72, [(378,180),(394,130),(428,150),(406,196)])]),
 'guard': dict(half=[[(235,285),(395,230),(465,325),(280,398)]], shade=[[(272,400),(458,338),(470,524),(420,548),(276,562)], [(225,262),(400,205),(400,226),(225,286)], [(310,130),(402,108),(400,216),(310,216)], [(310,22),(378,116),(350,132),(312,110)]],
   lift=[[(400,388),(470,380),(480,512),(425,540),(400,522)]], cast=[(.72, [(10,330),(280,400),(255,432),(25,372)]), (.74, [(280,400),(465,330),(456,366),(280,432)]), (.74, [(225,286),(400,226),(410,250),(235,308)])]),
 'hall': dict(top=[[(100,35),(420,145),(305,286),(10,186)]], shade=[[(308,290),(425,145),(476,215),(462,380),(330,462)]], cast=[(.78, [(50,212),(305,286),(305,334),(60,292)]), (.84, [(320,300),(430,170),(460,230),(440,330),(340,360)])])})
def t1(d=0, lift=()): return dict(lift=list(lift), half=[[(85,72),(200,75),(280,48),(410,202),(325,276),(240,252)]], top=[[(205+d,105),(285+d,74),(246+d,142)]],
   shade=[[(232+d,292),(322+d,272),(408+d,212),(402+d,446),(300+d,486),(222+d,506)], [(248+d,154),(290+d,88),(327+d,112),(312+d,182),(252+d,196)], [(166+d,28),(203+d,20),(200+d,76),(166+d,80)]],
   cast=[(.68, [(236+d,286),(325+d,276),(408+d,204),(402+d,238),(330+d,302),(240+d,318)]), (.66, [(55,328),(200+d,350),(214+d,368),(206+d,378),(60,358)]), (.70, [(310+d,182),(326+d,110),(374+d,140),(350+d,190)]), (.76, [(300+d,302),(402+d,278),(402+d,298),(300+d,326)]), (.78, [(10,190),(82,90),(150,232),(150,250),(82,118),(24,200)])])
B['tbld1'] = [t1(0, [[(190,365),(275,335),(280,400),(300,410),(300,480),(205,495),(180,480)]]), t1(6, [[(235,350),(290,345),(292,398),(284,410),(288,460),(262,476),(232,455)]]), t1(4)]
B['tbld2'] = [
  dict(half=[[(80,72),(295,0),(402,170),(170,246)], [(175,258),(212,220),(320,214),(387,236),(226,276)]], top=[[(205,106),(272,48),(287,60),(246,126)]],
   shade=[[(185,258),(310,216),(387,180),(387,362),(226,420),(185,388)], [(249,122),(286,68),(322,116),(302,172),(253,182)], [(145,14),(175,10),(172,46),(145,56)]],
   cast=[(.70, [(170,246),(402,172),(387,208),(310,218),(182,264)]), (.68, [(180,262),(226,282),(320,250),(387,236),(387,258),(230,304),(186,288)]), (.70, [(302,174),(322,116),(364,140),(336,186)]), (.78, [(30,165),(82,96),(168,248),(168,268),(82,126),(40,180)])]),
  dict(half=[[(125,28),(270,62),(410,206),(250,272),(120,95)]], cyl=[(252,350,126,216)],
   shade=[[(246,276),(388,212),(392,396),(246,459)], [(297,38),(362,116),(357,128),(300,132)]],
   cast=[(.70, [(346,130),(350,206),(404,204),(384,164)]), (.74, [(246,126),(356,126),(350,146),(255,146)]), (.68, [(250,272),(410,206),(390,240),(248,306)]), (.78, [(30,190),(122,94),(248,272),(248,290),(122,124),(44,200)])]),
  HOUSE['cottage']]

B['sbld'] = [
  dict(half=[[(100,55),(165,85),(195,115),(150,150)]], shade=[[(286,168),(310,98),(386,185),(360,216),(356,440),(290,468),(270,330)]], lift=[[(322,215),(385,215),(385,302),(330,302)]],
   cast=[(.76, [(12,212),(112,240),(112,272),(42,252)]), (.76, [(86,292),(250,216),(290,166),(282,202),(246,262),(170,302)]), (.74, [(180,326),(310,306),(306,334),(180,350)])]),
  dict(half=[[(125,50),(300,80),(386,215),(235,256)]], shade=[[(235,266),(386,218),(366,300),(372,482),(232,524)]],
   cast=[(.74, [(235,258),(388,215),(372,252),(235,298)]), (.76, [(55,310),(230,350),(372,310),(372,332),(230,378),(55,338)]), (.80, [(10,226),(120,70),(235,262),(230,286),(120,106),(30,232)])]),
  dict(shade=[[(233,236),(315,83),(387,190),(368,332),(232,370),(224,245)]], cast=[(.76, [(5,176),(95,202),(145,156),(212,242),(212,268),(145,184),(90,228),(30,204)])])]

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
    for p in b.get('lift', []): L = mix(poly(sz, p, 1.2)*.8, (SUN+SKY)/2*1.04)  # signs, weapons, armour in front of a shaded wall
    # ground occlusion: the last part above the ground, following the bottom outline of the picture
    solid = al > .5; bot = np.where(solid.any(0), h-1-np.argmax(solid[::-1], 0), 0).astype(np.float32); bot = nd.maximum_filter1d(bot, 9); bot = nd.gaussian_filter1d(bot, 4)
    up = np.clip((bot[None, :]-yy)/b.get('ao', 46), 0, 1)[..., None]; L = L*(.74+.26*up**.7)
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
    for n, L in [*B.items(), ('tbld1o', B['tbld1']), ('tbld2o', B['tbld2'])]:
        im = np.array(Image.open(f'{D}/{n}.webp').convert('RGBA')); out = im.copy()
        for k, b in enumerate(L):
            x, y, w, h = META[n if n in META else n[:-1]][k][:4]; out[y:y+h, x:x+w] = relight(im[y:y+h, x:x+w], b)
        assert (out[..., 3] == im[..., 3]).all()
        Image.fromarray(out).save(f'{D}/{n}r.webp', quality=90, method=6, alpha_quality=100); print(n+'r', os.path.getsize(f'{D}/{n}r.webp')//1024, 'KB')

def single(path, b):
    a = os.path.join(D, '..', path); im = np.array(Image.open(a+'.webp').convert('RGBA')); out = relight(im, b); assert (out[..., 3] == im[..., 3]).all()
    Image.fromarray(out).save(a+'r.webp', quality=90, method=6, alpha_quality=100); print(path+'r', os.path.getsize(a+'r.webp')//1024, 'KB')
def singles():
    from concurrent.futures import ProcessPoolExecutor
    J = [(f'shop/low/{k}{t}', b) for k, b in LOW.items() for t in ('', '-o')]
    for k, b in HOUSE.items():
        if k != 'cottage': J.append((f'town/{k}', b))
        for t in ('ajar', 'open') if os.path.exists(f'{D}/../homes/{k}-ajar.webp') else (): J.append((f'homes/{k}-{t}', b))
    with ProcessPoolExecutor(4) as x: [f.result() for f in [x.submit(single, *j) for j in J]]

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
def blades(name, seed, ground, tip0, root0, K, hh, spread, q=80):
    """plants that stand up on the screen (not turned with the tiles), 384 game px at 3 px each: back to front, dark at the root and lit at the tip, in clumps"""
    n, S = 768, 3; N = n*S; r = np.random.default_rng(seed); wd = lambda c, g: np.clip((c-.5)*g+.5, 0, 1)
    global rng; rng = np.random.default_rng(seed); cl = wd(fbm(n, 9, 3), 2.6); big = wd(fbm(n, 3, 3), 2); hue = fbm(n, 5, 3); e = fbm(n, 60, 3)
    b = np.array(ground)*(.8+.4*fbm(n, 12, 4))[..., None]*lit(e*3+fbm(n, 90, 3)*4, .6, cast=0, ao=5)[..., None]; im = Image.fromarray(np.clip(b, 0, 255).astype(np.uint8)).resize((N, N), Image.BICUBIC); d = ImageDraw.Draw(im); ys = np.sort(r.random(K)*n); xs = r.random(K)*n
    for x, y in zip(xs, ys):
        c = cl[int(y), int(x)]
        if spread and c < spread*(.6+.8*r.random()): continue
        h = hh*(1+c)*(.7+.6*r.random()); w = r.normal(.10, .30)*h; t = r.random(); u = hue[int(y), int(x)]
        g = (.80+.18*c+.20*(t-.5)+(.20 if r.random() < .16 else 0))*(.90+.2*big[int(y), int(x)]); tip = (np.array(tip0)+np.array([44*(u-.4)+14*t, 10*u, 6*t]))*g; root = np.array(root0)*(.85+.2*c)
        for ox in (-n, 0, n):
            for oy in (-n, 0, n):
                if not(-30 < x+ox < n+30 and -5 < y+oy < n+35): continue
                p0 = ((x+ox)*S, (y+oy)*S); p1 = ((x+ox+w*.35)*S, (y+oy-h*.55)*S); p2 = ((x+ox+w)*S, (y+oy-h)*S)
                d.line([p0, p1], fill=tuple(int(v) for v in root*.58+tip*.42), width=6); d.line([p1, p2], fill=tuple(int(v) for v in tip), width=4 if h > 12 else 3)
    m = n*3//2; a = np.asarray(im.resize((m, m), Image.LANCZOS), np.float32)/255; sh = lit(nd.gaussian_filter(cl, 5, mode='wrap')*10, .55, ao=14); sh = np.asarray(Image.fromarray(sh.astype(np.float32)).resize((m, m), Image.BICUBIC))
    save(name, a*np.clip(.45+.55*sh, .6, 1.2)[..., None], q)
def g_grass(): blades('rl_grass', 255, (46, 54, 25), (104, 124, 50), (40, 48, 21), 30000, 8, 0, 76)
def g_dry(): blades('rl_dry', 256, (104, 76, 46), (158, 132, 66), (74, 56, 30), 30000, 7, .30, 76)
def g_dark(): blades('rl_dark', 257, (50, 44, 28), (82, 92, 42), (30, 33, 17), 30000, 7, .20, 76)
def g_snow():
    n = 768; yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)/n; warp = fbm(n, 4, 3)*.6; ph = (xx*9+yy*4+warp*7)*2*np.pi; saw = .5+.5*np.sin(ph+.6*np.sin(ph)); amp = np.clip(fbm(n, 4, 3)*2.8-.95, .03, 1)
    H = saw*amp*8+fbm(n, 5, 4)*34+fbm(n, 70, 3)*2.4; A = np.ones((n, n, 3), np.float32)*np.array([.735, .775, .83]); stones(n, 16, 4, 11, H, A, (.52, .55, .60), .8); I = lit(H, .62, ao=10); I = np.clip(.30+.70*I, .5, 1.2)[..., None]
    o = A*I; o = o+(1-np.clip(I, .5, 1))*np.array([-.02, .02, .10]); sp = (rng.random((n, n)) > .9985)[..., None]; save('rl_snow', np.clip(np.where(sp, 1., o), 0, 1), 84)
def cells(n, count, w):
    """close-packed cells (relaxed), tileable: distance to the nearest joint, cell number, warped points, middles"""
    from scipy.spatial import cKDTree
    P = rng.random((count, 2))*n; yy, xx = np.mgrid[0:n, 0:n].astype(np.float32); G = np.stack([(xx+(fbm(n, 20, 3)-.5)*w) % n, (yy+(fbm(n, 20, 3)-.5)*w) % n], -1).reshape(-1, 2)
    for _ in range(9):
        k = cKDTree(P % n, boxsize=n).query(G[::7])[1]; q = G[::7]-P[k]; q = (q+n/2) % n-n/2; m = np.maximum(np.bincount(k, minlength=len(P)), 1); P = (P+np.stack([np.bincount(k, q[:, 0], len(P))/m, np.bincount(k, q[:, 1], len(P))/m], -1)) % n
    dd, k = cKDTree(P, boxsize=n).query(G, k=2); return ((dd[:, 1]-dd[:, 0])/2).reshape(n, n).astype(np.float32), k[:, 0].reshape(n, n), G, P
def g_rock():  # light only (grey = as it was): cracked ground, laid over the volcanic soil so its colours and glowing cracks stay
    n = 768; e, k, G, P = cells(n, 46, 60); b = np.clip((e-1)/9, 0, 1); b = np.sqrt(1-(1-b)**2); tl = rng.random((len(P), 2))-.5; q = G.reshape(n, n, 2)-P[k]; q = (q+n/2) % n-n/2
    H = b*6+(q*tl[k]).sum(-1)*.05*b+fbm(n, 9, 5)*16+fbm(n, 60, 3)*4; A = np.ones((n, n, 3), np.float32)*.5; stones(n, 90, 4, 14, H, A, (.52, .51, .50), .8); save('rl_rock', A*np.clip(I0(lit(H, .72, ao=9)), .3, 1.7)[..., None], 82)
I0 = lambda x: 1+(x-1)*.85
def green():
    """풀밭, 흙길, 돌바닥, 마른 풀, 숲 바닥, 눈밭, 화산 바닥"""
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(4) as x: [f.result() for f in [x.submit(g) for g in (g_grass, g_dry, g_dark, g_snow, g_rock, g_path)]]
def g_path():
    n = 768
    # trodden earth, 5 tiles
    H = fbm(n, 9, 5)*17+fbm(n, 60, 3)*3.6+fbm(n, 190, 2)*1.6; A = np.ones((n, n, 3), np.float32)*np.array([.430, .322, .208]); A *= (.86+.28*fbm(n, 10, 4))[..., None]; A *= (.95+.10*rng.random((n, n), np.float32))[..., None]
    stones(n, 46, 7, 17, H, A, (.47, .43, .36), .44); stones(n, 210, 2.5, 7, H, A, (.42, .37, .30)); I = lit(H, .66, ao=9); save('rl_path', A*np.clip(.42+.58*I, .5, 1.25)[..., None])
    # cobbles, 4 tiles: rounded stones packed close (relaxed cells), moss and earth in the joints
    e, k, G, P = cells(n, 330, 12)
    b = np.clip((e-2.2)/10, 0, 1); b = np.sqrt(1-(1-b)**2); L = rng.random(len(P)); tl = rng.random((len(P), 2))-.5; q = G.reshape(n, n, 2)-P[k]; q = (q+n/2) % n-n/2
    H = b*(9+5*L[k])+(q*tl[k]).sum(-1)*.10*b+fbm(n, 40, 4)*3; tone = (.84+.30*rng.random(len(P)))[k]; warm = rng.random(len(P))[k]
    A = np.stack([.505+.045*warm, .485+.015*warm, .450-.030*warm], -1)*tone[..., None]; m = np.clip(b*3, 0, 1)[..., None]; moss = np.clip((fbm(n, 5, 4)-.46)*7, 0, 1)[..., None]
    J = np.array([.31, .275, .21])*(1-moss)+np.array([.29, .33, .17])*moss; A = A*m+J*(1-m); A *= (.92+.16*fbm(n, 30, 3))[..., None]; I = lit(H, .74, ao=8); save('rl_cob', A*np.clip(.40+.60*I, .46, 1.22)[..., None])
if __name__ == '__main__':
    w = sys.argv[1] if len(sys.argv) > 1 else ''
    for k, f in (('bld', buildings), ('one', singles), ('ground', ground), ('green', green)):
        if w in ('', k): f()
