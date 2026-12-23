"""Extra plain-attack motions for the drawn heroes (B-113). One sheet per motion, 6 frames x 8 rows of 300 px cells:
frames 1..6 of the 8-frame swing. Frames 0 and 7 (the guard pose) always come from the hero's approved attack8 sheet, so every
motion starts and ends on exactly the same picture.
Input: raw 2400x1200 RGBA drawings (4x2 cells of 600 px), one per facing: {raw}/{facing}_{motion}.png
Each frame is moved by up to 6 px so its boots sit on the boots of the same frame of the approved sheet (no foot sliding between motions).
Blade tips for the sword trail: TIPS are read off the drawings by eye (cell px / 1.2), then snapped to the end of the blade.
  python3 -I tools/build_atkmix.py RAW_DIR      (writes art/characters/*_atk_*6v2.webp, sprite/atkmix.js, tools/out/atkmix_*.png)"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
RAW=sys.argv[1]
HERO='knight_m_w1h'
AX=[114,113,113,110,107,102,110,117]
ROWS='S SW W NW N NE E SE'.split()
C,B,FY=300,194.0,280
TIPS={
 'back':{'S':[(188,50),(180,50),(192,181),(62,186)],'SW':[(174,52),(171,37),(140,203),(34,175)],'W':[(185,40),(167,35),(50,195),(19,138)],'NW':[(143,50),(160,46),(33,195),(19,125)],
         'N':[(61,55),(59,58),(55,62),(206,71)],'NE':[(73,60),(65,60),(196,73),(229,90)],'E':[(84,50),(71,59),(214,95),(219,152)],'SE':[(140,45),(111,45),(215,134),(170,187)]},
 'over':{'S':[(110,32),(121,18),(102,70),(133,204)],'SW':[(94,23),(134,6),(40,65),(28,212)],'W':[(92,12),(139,6),(24,56),(12,157)],'NW':[(95,23),(133,7),(28,62),(27,154)],
         'N':[(140,30),(132,17),(165,60),(186,116)],'NE':[(146,30),(119,10),(212,71),(229,155)],'E':[(141,25),(94,12),(203,55),(219,173)],'SE':[(113,25),(104,6),(220,89),(214,180)]},
 'thrust':{'S':[(55,192),(58,194),(123,222),(119,222)],'SW':[(66,161),(59,161),(21,153),(8,149)],'W':[(58,137),(57,140),(6,124),(7,117)],'NW':[(69,104),(61,104),(28,97),(14,87)],
         'N':[(157,97),(158,104),(164,98),(175,85)],'NE':[(180,120),(174,123),(203,106),(234,81)],'E':[(172,139),(171,142),(215,132),(247,117)],'SE':[(152,168),(154,167),(207,168),(242,145)]}}
# frame k takes the drawing of frame v (none needed since the second round of drawings)
SAME={}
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
                if m=='thrust' or k==4:# and the way the blade points: the long axis of the last 26 px of blade
                    nb=np.hypot(xx-tx,yy-ty)<26;px,py=xx[nb]-tx,yy[nb]-ty;w,v=np.linalg.eigh(np.cov(px,py));vx,vy=v[:,1]
                    if vx*px.mean()+vy*py.mean()>0:vx,vy=-vx,-vy
                    tr[k]+=[round(float(vx),3),round(float(vy),3)]
        tips.append(tr)
    n=f'{HERO}_atk_{m}6v2.webp';sheet.save(f'art/characters/{n}',quality=90,method=6,alpha_quality=95);table[n]=tips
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
