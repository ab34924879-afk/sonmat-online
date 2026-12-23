"""Extra plain-attack motions for the drawn heroes (B-113). One sheet per motion, 6 frames x 8 rows of 300 px cells:
frames 1..6 of the 8-frame swing. Frames 0 and 7 (the guard pose) always come from the hero's approved attack8 sheet, so every
motion starts and ends on exactly the same picture.
Input: raw 2400x1200 RGBA drawings (4x2 cells of 600 px), one per facing: {raw}/{facing}_{motion}.png
Each frame is moved by up to 6 px so its boots sit on the boots of the same frame of the approved sheet (no foot sliding between motions).
Blade tips for the sword trail: TIPS are read off the drawings by eye (cell px / 1.2), then snapped to the end of the blade.
  python3 -I tools/build_atkmix.py RAW_DIR      (writes art/characters/*_atk_*6.webp, sprite/atkmix.js, tools/out/atkmix_*.png)"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
RAW=sys.argv[1]
HERO='knight_m_w1h'
AX=[114,113,113,110,107,102,110,117]
ROWS='S SW W NW N NE E SE'.split()
C,B,FY=300,194.0,280
TIPS={
 'back':{'S':[(186,63),(174,63),(176,167),(92,213)],'SW':[(188,64),(184,60),(25,155),(16,121)],'W':[(186,66),(177,57),(17,123),(5,116)],'NW':[(62,77),(60,77),(23,87),(14,81)],
         'N':[(79,67),(70,74),(157,78),(211,103)],'NE':[(75,71),(69,70),(214,100),(238,120)],'E':[(188,67),(80,63),(213,122),(236,122)],'SE':[(182,62),(122,57),(217,120),(224,166)]},
 'over':{'S':[(110,32),(121,18),(102,70),(127,195)],'SW':[(94,23),(134,6),(40,65),(30,208)],'W':[(92,12),(139,6),(24,56),(11,158)],'NW':[(95,23),(133,7),(28,62),(27,153)],
         'N':[(140,30),(132,17),(165,60),(186,114)],'NE':[(146,30),(119,10),(212,71),(224,152)],'E':[(141,25),(94,12),(203,55),(219,172)],'SE':[(113,25),(104,6),(220,89),(211,172)]},
 'thrust':{'S':[(54,192),(52,188),(112,208),(121,212)],'SW':[(44,168),(48,164),(18,162),(8,145)],'W':[(39,138),(44,138),(9,132),(5,115)],'NW':[(60,102),(60,102),(30,96),(14,88)],
         'N':[(167,110),(166,113),(176,105),(189,94)],'NE':[(187,117),(174,121),(201,105),(227,85)],'E':[(181,142),(177,145),(204,135),(242,122)],'SE':[(160,172),(167,168),(209,163),(238,148)]}}
# frame k takes the drawing of frame v: the NW backhand's drawn frame 5 lifts the blade straight up between two forward poses
SAME={('back','NW'):{5:4}}
ref=Image.open(f'art/characters/{HERO}_attack8.webp').convert('RGBA')
def boots(c):
    a=np.asarray(c).astype(np.float32);return a[232:290,:,:3].mean(2)*(a[232:290,:,3]/255),a[232:290,:,3]/255
def shift(c,dx,dy):
    o=Image.new('RGBA',(C,C));o.paste(c,(dx,dy));return o
table={};worst=0
for m in TIPS:
    sheet=Image.new('RGBA',(C*6,C*8));tips=[]
    for r,d in enumerate(ROWS):
        raw=Image.open(f'{RAW}/{d}_{m}.png').convert('RGBA');assert raw.size==(2400,1200),raw.size;tr=[None]*8
        for k in range(1,7):
            j=SAME.get((m,d),{}).get(k,k)
            big=raw.crop((j%4*600,j//4*600,j%4*600+600,j//4*600+600));cell=big.resize((C,C),Image.LANCZOS)
            a=np.asarray(cell).copy();a[a[...,3]<10]=0
            edge=max(a[0,:,3].max(),a[-1,:,3].max(),a[:,0,3].max(),a[:,-1,3].max())
            if edge>40:print('cut at the cell edge',m,d,k,edge)
            cell=Image.fromarray(a);rg=ref.crop((j*C,r*C,j*C+C,r*C+C));R,RA=boots(rg);best=None
            for dy in range(-6,7):
                for dx in range(-6,7):
                    N,NA=boots(shift(cell,dx,dy));e=np.abs(N-R).mean()+40*np.abs(NA-RA).mean()+.02*(abs(dx)+abs(dy))
                    if best is None or e<best[0]:best=(e,dx,dy)
            _,dx,dy=best;worst=max(worst,abs(dx),abs(dy));cell=shift(cell,dx,dy);sheet.paste(cell,((k-1)*C,r*C))
            if k<=4:
                gx,gy=TIPS[m][d][k-1];gx,gy=gx*1.2+dx,gy*1.2+dy;al=np.asarray(cell)[...,3]>140
                yy,xx=np.nonzero(al);near=np.hypot(xx-gx,yy-gy)<13
                if near.sum()<3:print('no blade near',m,d,k,(gx,gy));continue
                q=np.hypot(xx[near]-150,yy[near]-170) if m!='thrust' or d!='S' else yy[near]
                i=int(np.argmax(q));tx,ty=int(xx[near][i]),int(yy[near][i]);tr[k]=[round((tx-AX[r]-39)/B,4),round((ty-FY)/B,4)]
        tips.append(tr)
    n=f'{HERO}_atk_{m}6.webp';sheet.save(f'art/characters/{n}',quality=90,method=6,alpha_quality=95);table[n]=tips
    dbg=Image.new('RGBA',sheet.size,(90,110,80,255));dbg.alpha_composite(sheet);g=ImageDraw.Draw(dbg)
    for r in range(8):
        for k in range(1,5):
            if tips[r][k]:
                x=(k-1)*C+tips[r][k][0]*B+AX[r]+39;y=r*C+tips[r][k][1]*B+FY;g.ellipse((x-6,y-6,x+6,y+6),outline=(255,40,40,255),width=3)
    os.makedirs('tools/out',exist_ok=True);dbg.convert('RGB').resize((900,1200)).save(f'tools/out/atkmix_{m}.png')
print('largest move',worst)
with open('sprite/atkmix.js','w') as f:
    f.write('/* blade tips of the extra attack motions (tools/build_atkmix.py), same units as sprite/bladetip.js: merged into BLADETIP */\n')
    f.write('window.BLADETIP=Object.assign(window.BLADETIP||{},'+json.dumps(table,separators=(',',':'))+');\n')
