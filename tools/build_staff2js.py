"""B-132 sprite/staff2.js: the tables for the two-handed staff sheets (mage_{g}_s2b_*), kept apart from the shared ones until the look is approved.
Box, calm walk and shadow come from the same tools as every other sheet; tip = middle of the crystal in each attack frame, px in the 300 px cell.
  python3 tools/build_staff2js.py [marks.jpg]"""
import glob, json, os, re, shutil, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
R = os.getcwd(); T = tempfile.mkdtemp(); os.makedirs(T + '/art/characters'); os.makedirs(T + '/sprite')
F = [os.path.basename(p) for p in sorted(glob.glob('art/characters/mage_?_s2b_*.webp'))]
for f in F + ['mage_m_walk8_claude.webp']: os.symlink(f'{R}/art/characters/{f}', f'{T}/art/characters/{f}')
for f in ('walkcalm.js', 'shadowx.js', 'herobox.js'): shutil.copy('sprite/' + f, T + '/sprite')
run = lambda *a: subprocess.run([sys.executable, *a], cwd=T, check=True, stdout=subprocess.DEVNULL)
run(R + '/tools/build_herobox.py'); run(R + '/tools/build_walkcalm.py'); run(R + '/tools/build_shadowx.py', 'art/characters', 'sprite/shadowx.js')
def tab(f, v): return {k: x for k, x in json.loads(re.search(r'window\.' + v + r'=(\{.*?\});?\s*$', open(f'{T}/sprite/{f}').read(), re.S | re.M).group(1)).items() if '_s2b_' in k}
tip = {}; marks = Image.new('RGB', (200 * 16, 1600), (92, 96, 84))
for gi, g in enumerate('mf'):
    f = f'art/characters/mage_{g}_s2b_attack8.webp'
    if not os.path.exists(f): continue
    im = Image.open(f).convert('RGBA'); a = np.asarray(im).astype(np.float32); rows = []
    for r in range(8):
        L = []
        for k in range(8):
            c = a[r*300:r*300+300, k*300:k*300+300]; R_, G, B, A = [c[..., i] for i in range(4)]; on = A > 150
            wh = on & (B > 175) & (G > 160) & (B >= R_ - 6) & (G >= R_ - 14) & (G >= B - 40); lt = on & (np.minimum(np.minimum(R_, G), B) > 225); wh |= lt; gold = on & (R_ > B + 30) & (R_ > 110)
            s = ndimage.gaussian_filter(wh.astype(float), 4.5); q = ndimage.uniform_filter(gold.astype(float), 37)
            s = s * (q > .008); y, x = np.unravel_index(int(np.argmax(s)), s.shape); w = wh.copy(); yy, xx = np.mgrid[:300, :300]; w &= (yy-y)**2 + (xx-x)**2 < 81
            if w.sum(): y, x = int(round(yy[w].mean())), int(round(xx[w].mean()))
            L += [int(x), int(y)]; t = im.crop((k*300, r*300, k*300+300, r*300+300)).resize((200, 200)); p = (gi*1600 + k*200, r*200); marks.paste(t, p, t)
            X, Y = p[0] + x*2/3, p[1] + y*2/3; d = ImageDraw.Draw(marks); d.line((X-9, Y, X+9, Y), fill=(255, 0, 60)); d.line((X, Y-9, X, Y+9), fill=(255, 0, 60))
        rows.append(L)
    tip[g + '2'] = rows
if len(sys.argv) > 1: marks.save(sys.argv[1])
J = lambda o: json.dumps(o, separators=(',', ':'))
have = [f[:-5] for f in F]
open('sprite/staff2.js', 'w').write(f'''/* B-132 법사 양손 지팡이를 두 손으로 쥔 그림 (owner approved, on by default; ?staff2=0 shows the older one-hand grip). Pictures only: swing speed, reach, damage and hit time stay the game's own.
   Made by tools/build_staff2js.py. src() swaps a tall-staff sheet for the two-handed one where it is drawn; the one-handed staff is not touched */
(()=>{{
  if(/[?&]staff2=0\\b/.test(location.search))return;
  const HAVE={J(have)};
  Object.assign(window.HEROBOX||{{}},{J(tab('herobox.js', 'HEROBOX'))});
  Object.assign(window.WALKCALM||{{}},{J(tab('walkcalm.js', 'WALKCALM'))});
  Object.assign(window.SHADOWX||{{}},{J(tab('shadowx.js', 'SHADOWX'))});
  window.STAFF2={{src:s=>{{const n=s.replace('_s2h_','_s2b_');return HAVE.includes(n.slice(0,-5))?n:s}},
    /* the crystal in the attack sheets, px in the 300 px cell: x,y of frames 0..7; rows S,SW,W,NW,N,NE,E,SE (fieldfx/magefx.js) */
    tip:{J(tip)}}};
}})();
'''); shutil.rmtree(T); print(have, os.path.getsize('sprite/staff2.js'))
