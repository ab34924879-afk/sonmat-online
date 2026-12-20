"""Blade-tip table for the hero attack sheets (b450 타격감 2차).
Reads art/characters/*attack8*.webp (300 px cells, 8 frames x 8 rows, atlas rows S,SW,W,NW,N,NE,E,SE, feet at x=AX[row]+39, y=280,
figure 194 px tall) and finds the sword tip in every frame: the opaque pixel farthest from the shoulder, leaving out the feet and the
cloak hem (bottom band) so a lowered cloak never wins over the blade. Writes sprite/bladetip.js:
  BLADETIP[sheet][row] = [[x,y] x 8 frames] in units of the figure height, relative to the feet (x right, y down).
The game draws the sword trail through these points, so it follows the drawn blade exactly.
When a sheet is redrawn, run:  python3 tools/build_bladetip.py   (and check tools/out/bladetip_*.png)
Only the swing frames 1-4 matter (wind-up, high point, cut, contact at frame 4 = 41.5% of the swing, see FU in index.html).
The automatic guess is right for most frames but can land on a flapping cloak or a stepping leg, so every sheet the game uses
has its tips checked by eye and written in MANUAL below (cell pixels, 300 px cells); only checked sheets are written to the
game file, the others keep the plain shoulder arc. A redrawn sheet: run this, look at tools/out/bladetip_<sheet>.png
(red = automatic guess, green = checked value) and fix the MANUAL numbers where green is off the blade tip."""
import glob, json, os, sys
import numpy as np
from scipy import ndimage
from PIL import Image, ImageDraw
AX=[114,113,113,110,107,102,110,117]
C,B,FY=300,194.0,280
SHEETS=[s for s in sorted(glob.glob('art/characters/*attack8*.webp')) if ('knight' in s or 'elf' in s and 'sword' in s or 'squire' in s)]
out={}
# checked by eye on the b438 sheets: MANUAL[sheet][row] = tips for frames 1,2,3,4 (cell px)
MANUAL={'knight_m_attack8_claude.webp':[
  [(155,60),(165,178),(212,182),(202,245)],
  [(168,65),(168,52),(73,186),(98,262)],
  [(193,62),(137,42),(55,153),(53,250)],
  [(148,63),(135,58),(68,152),(65,230)],
  [(160,62),(135,80),(230,103),(225,195)],
  [(135,73),(137,55),(230,105),(228,220)],
  [(160,57),(100,77),(248,160),(235,240)],
  [(160,55),(135,65),(238,212),(230,245)]]}
os.makedirs('tools/out',exist_ok=True)
for path in SHEETS:
    im=Image.open(path).convert('RGBA');a=np.asarray(im)
    name=os.path.basename(path);rows=[];dbg=im.copy();dr=ImageDraw.Draw(dbg)
    for r in range(8):
        fx=AX[r]+39;sx,sy=fx,FY-150   # shoulder line
        fr=[]
        cells=[a[r*C:(r+1)*C,k*C:(k+1)*C,3]>150 for k in range(8)]
        # drop stray hairlines: keep only the figure (largest 8-connected piece) of each frame
        figs=[]
        for m in cells:
            lab,n=ndimage.label(m,structure=np.ones((3,3)))
            if n==0:figs.append(m);continue
            sz=ndimage.sum(m,lab,range(1,n+1));figs.append(lab==(1+int(np.argmax(sz))))
        # what stays put through the swing (body, legs, feet, most of the cloak); the blade is what moves
        still=np.sum(figs,axis=0)>=5
        rgb=a[r*C:(r+1)*C,:,:3].astype(np.int16)
        still=ndimage.binary_dilation(still,iterations=3)
        for k in range(8):
            mv=figs[k]&~still
            cr=rgb[:,k*C:(k+1)*C];mx=cr.max(2);sat=(mx-cr.min(2))/np.maximum(mx,1)
            mv&=(sat<.26)&(mx>70)   # steel: grey, not the blue cloak, its gold hem or dark leather
            thick=ndimage.binary_erosion(figs[k],iterations=4)
            mv&=~ndimage.binary_dilation(thick,iterations=2)   # the blade is thin: drop anything inside a thick part of the body
            yy,xx=np.ogrid[:C,:C];mv&=np.hypot(xx-fx,yy-(FY-178))>24   # loose hair round the head
            mv[FY-88:,:]=False   # legs and feet step during the swing; a hanging blade below the knee is not part of the cut
            ys,xs=np.nonzero(mv)
            if len(xs)<25:fr.append(None);continue
            dy=ys-sy;d=np.hypot(xs-sx,np.where(dy<0,dy*1.15,dy*.7))
            i=int(np.argmax(d));tx,ty=int(xs[i]),int(ys[i]);dist=float(d[i])
            if dist<50:fr.append(None);continue
            fr.append([round((tx-fx)/B,4),round((ty-FY)/B,4)])
            dr.ellipse((k*C+tx-7,r*C+ty-7,k*C+tx+7,r*C+ty+7),outline=(255,40,40,255),width=4)
        if name in MANUAL:
            mr=MANUAL[name][r];fr=[None]*8
            for j,(tx,ty) in enumerate(mr):
                fr[j+1]=[round((tx-fx)/B,4),round((ty-FY)/B,4)];dr.ellipse(((j+1)*C+tx-6,r*C+ty-6,(j+1)*C+tx+6,r*C+ty+6),outline=(40,255,80,255),width=4)
        rows.append(fr)
    if name in MANUAL:out[name]=rows
    dbg.convert('RGB').resize((1200,1200)).save('tools/out/bladetip_'+name.replace('.webp','.png'))
with open('sprite/bladetip.js','w') as f:
    f.write('/* blade tips per attack sheet (tools/build_bladetip.py): BLADETIP[sheet][row][frame] = [x,y] / figure height from the feet, or null */\n')
    f.write('window.BLADETIP='+json.dumps(out,separators=(',',':'))+';\n')
print(len(out),'checked sheets written;',len(SHEETS),'looked at')
