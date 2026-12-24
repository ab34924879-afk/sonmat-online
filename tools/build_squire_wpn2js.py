"""sprite/squirewpn2.js: 견습 모험가의 활과 한손 지팡이 그림 표 (상자, 걸음 보정, 그림자, 지팡이 수정 위치, 활 쥔 손).
그림은 tools/build_squire_bow.py, tools/build_squire_staff.py 가 만든다.   python3 tools/build_squire_wpn2js.py   (수정 위치 확인 그림: tools/out/squire_staff_tip.jpg)"""
import glob, json, os, re, shutil, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
R = os.getcwd(); CH = 'art/characters/'; T = tempfile.mkdtemp(); os.makedirs(T + '/' + CH); os.makedirs(T + '/sprite')
F = [os.path.basename(p) for p in sorted(glob.glob(CH + 'squire_?_bow_*.webp') + glob.glob(CH + 'squire_?_staff_*.webp'))]; assert len(F) == 20
for f in F + ['mage_m_walk8_claude.webp']: os.symlink(f'{R}/{CH}{f}', f'{T}/{CH}{f}')
for f in ('walkcalm.js', 'shadowx.js', 'herobox.js'): shutil.copy('sprite/' + f, T + '/sprite')
run = lambda *a: subprocess.run([sys.executable, *a], cwd=T, check=True, stdout=subprocess.DEVNULL)
run(R + '/tools/build_herobox.py'); run(R + '/tools/build_walkcalm.py'); run(R + '/tools/build_shadowx.py', 'art/characters', 'sprite/shadowx.js')
def tab(f, v): return {k: x for k, x in json.loads(re.search(r'window\.' + v + r'=(\{.*?\});?\s*$', open(f'{T}/sprite/{f}').read(), re.S | re.M).group(1)).items() if k in F}
tip = {}; marks = Image.new('RGB', (3200, 1600), (92, 96, 84)); d = ImageDraw.Draw(marks)
for gi, g in enumerate('mf'):
    im = Image.open(f'{CH}squire_{g}_staff_attack8.webp').convert('RGBA'); a = np.asarray(im).astype(float); rows = []
    for r in range(8):
        L = []
        for k in range(8):
            c = a[r*300:r*300+300, k*300:k*300+300]; on = (c[..., 3] > 120) & (c[..., 2] > c[..., 0] + 14) & (c[..., 2] > 135); s = nd.gaussian_filter(on.astype(float), 3.5)
            y, x = np.unravel_index(int(s.argmax()), s.shape); yy, xx = np.nonzero(on); w = (yy - y) ** 2 + (xx - x) ** 2 < 64
            if s.max() < .12: print('no crystal', g, r, k); x, y = L[-2:]
            else: x, y = int(round(xx[w].mean())), int(round(yy[w].mean()))
            L += [x, y]; X, Y = gi * 1600 + k * 200, r * 200; t = im.crop((k*300, r*300, k*300+300, r*300+300)).resize((200, 200)); marks.paste(t, (X, Y), t); X += x * 2 / 3; Y += y * 2 / 3; d.line((X-9, Y, X+9, Y), fill=(255, 0, 60)); d.line((X, Y-9, X, Y+9), fill=(255, 0, 60))
        rows.append(L)
    tip[g] = rows
os.makedirs('tools/out', exist_ok=True); marks.save('tools/out/squire_staff_tip.jpg', quality=85)
J = lambda o: json.dumps(o, separators=(',', ':'))
open('sprite/squirewpn2.js', 'w').write(f'''/* 견습 모험가의 활과 한손 지팡이 그림 (시험: ?sqwpn=0 이면 끔). 그림만 바꾼다: 공격속도, 사거리, 피해, 맞는 때는 게임 값 그대로.
   Made by tools/build_squire_wpn2js.py */
if(window.SQWPN){{
  Object.assign(window.HEROBOX||{{}},{J(tab('herobox.js', 'HEROBOX'))});
  Object.assign(window.WALKCALM||{{}},{J(tab('walkcalm.js', 'WALKCALM'))});
  Object.assign(window.SHADOWX||{{}},{J(tab('shadowx.js', 'SHADOWX'))});
  /* 300 px 칸 안의 수정 위치(공격 장면 0..7의 x,y)와 활 쥔 손(놓는 장면); 줄 S,SW,W,NW,N,NE,E,SE */
  SQWPN.tip={J(tip)};
  SQWPN.hand={{m:[[186,130],[105,122],[100,132],[102,113],[107,113],[180,106],[200,118],[203,122]],f:[[187,137],[108,136],[100,125],[100,114],[103,118],[180,112],[202,118],[200,136]]}};
}}
'''); shutil.rmtree(T); print(len(F), os.path.getsize('sprite/squirewpn2.js'))
