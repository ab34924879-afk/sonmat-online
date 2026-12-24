"""Pack the campfire atlas: python3 tools/build_campfire.py art/field/campfire.webp
Runs build_campfire_base.py (hearth + front overlay) and build_campfire_flame.py (24-frame loop) and lays them out for world/props.js:
flames 8x3 cells of 176x272 px, then the hearth and its front overlay, 256x176 px each, in the row below. 4 px per game px."""
import sys, os, subprocess, tempfile
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__))
with tempfile.TemporaryDirectory() as d:
    b, f = os.path.join(d, 'base.png'), os.path.join(d, 'flame.png')
    ps = [subprocess.Popen([sys.executable, os.path.join(here, n), o]) for n, o in (('build_campfire_base.py', b), ('build_campfire_flame.py', f))]
    if any(p.wait() for p in ps): sys.exit('build failed')
    fl = Image.open(f); a = Image.new('RGBA', (fl.width, fl.height + 176)); a.paste(fl, (0, 0))
    a.paste(Image.open(b), (0, fl.height)); a.paste(Image.open(b.replace('.png', '_front.png')), (256, fl.height))
    a.save(sys.argv[1], 'WEBP', quality=90, method=6); print(a.size, os.path.getsize(sys.argv[1]))
    # nothing may touch a cell border
    for k in range(24):
        c = fl.crop((k % 8 * 176, k // 8 * 272, k % 8 * 176 + 176, k // 8 * 272 + 272)).getchannel('A'); x = c.getbbox()
        if x[0] < 2 or x[1] < 2 or x[2] > 174 or x[3] > 270: print('touches the border', k, x)
