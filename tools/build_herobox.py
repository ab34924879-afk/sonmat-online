"""Where the picture really is inside each cell of the drawn hero sheets (B-113 second round).
Every sheet is cut into one strip per direction of whole 300 px (or 222 px) cells, and over half of that is empty. sprite/hero-sprites.js uses these
boxes to keep only the part that is drawn. One box per row, the union of all its frames, in cell pixels: [left, top, right, bottom].
Nothing about the sheets themselves changes.
  python3 -I tools/build_herobox.py      (reads art/characters/, writes sprite/herobox.js)"""
import glob, json, os
import numpy as np
from PIL import Image
out={}
for p in sorted(glob.glob('art/characters/*.webp')):
    n=os.path.basename(p)
    im=Image.open(p)
    C=im.height//8
    if C not in(222,300) or im.height%8 or im.width%C:continue
    a=np.asarray(im.convert('RGBA'))[...,3]>0;k=im.width//C;rows=[]
    for r in range(8):
        c=a[r*C:r*C+C].reshape(C,k,C).any(1);ys=np.nonzero(c.any(1))[0];xs=np.nonzero(c.any(0))[0]
        rows.append([int(xs[0]),int(ys[0]),int(xs[-1])+1,int(ys[-1])+1] if len(xs) else [0,0,C,C])
    out[n]=rows
with open('sprite/herobox.js','w') as f:
    f.write('/* the drawn part of each hero sheet row (tools/build_herobox.py): [left,top,right,bottom] in cell pixels */\n')
    f.write('window.HEROBOX='+json.dumps(out,separators=(',',':'))+';\n')
print(len(out),'sheets')
