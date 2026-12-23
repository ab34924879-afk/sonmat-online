"""Extra plain-attack motions for the drawn heroes (B-113). One sheet per motion, 6 frames x 8 rows of 300 px cells:
frames 1..6 of the 8-frame swing. Frames 0 and 7 (the guard pose) always come from the hero's approved attack8 sheet, so every
motion starts and ends on exactly the same picture.
Input: raw 2400x1200 RGBA drawings (4x2 cells of 600 px), one per facing: {raw}/{facing}_{motion}.png
Each frame is moved by up to 6 px so its boots sit on the boots of the same frame of the approved sheet (no foot sliding between motions).
Blade tips for the sword trail: TIPS are read off the drawings by eye (cell px / 1.2), then snapped to the end of the blade.
  python3 -I tools/build_atkmix.py RAW_DIR      (writes art/characters/*_atk_*6v2.webp and thrust6v3.webp, sprite/atkmix.js, tools/out/atkmix_*.png)"""
import json, os, re, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import map_coordinates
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
# contact frames where a boot touches the blade, so its way (and once its tip) is read by eye
WAY={('back','SE'):(.8,.6),('over','S'):(.1,.995),('thrust','S'):(-.05,.999)}
# frame k takes the drawing of frame v (none needed since the second round of drawings)
# where the blade is drawn right after contact, frames 5 and 6 per facing: guard x,y, point x,y (300 px cell, read by eye), so the hit effect can step round it
AFTER={
 'sA':[((155,191,189,247) ,(134,191,155,245)) ,((137,198,94,265) ,(116,178,84,242)) ,((106,192,61,249) ,(109,179,67,234)) ,((106,179,72,235) ,(110,173,75,210)) ,((190,173,217,200) ,(192,169,213,203)) ,((181,184,221,223) ,(182,177,217,215)) ,((181,192,222,252) ,(169,179,219,218)) ,((171,197,216,244) ,(164,171,210,225))],
 'back':[((68,173,15,199) ,(91,186,44,217)) ,((65,149,12,139) ,(100,182,42,220)) ,((80,117,26,84) ,(93,176,28,221)) ,((105,100,68,60) ,(93,150,38,145)) ,((221,126,267,122) ,(205,171,244,200)) ,((220,158,277,176) ,(190,184,231,229)) ,((183,184,239,234) ,(171,183,225,235)) ,((109,188,77,253) ,(142,189,173,258))],
 'over':[((148,207,155,272) ,(141,194,152,256)) ,((92,218,39,263) ,(109,198,57,252)) ,((83,200,24,239) ,(92,189,37,235)) ,((84,206,33,227) ,(103,182,60,212)) ,((201,191,233,208) ,(190,179,219,206)) ,((214,188,263,226) ,(202,187,247,225)) ,((194,194,252,233) ,(181,189,239,226)) ,((196,209,248,252) ,(174,188,227,239))],
 'thrust':[((135,179,145,263) ,(117,182,82,251)) ,((95,155,34,183) ,(112,168,68,225)) ,((94,147,32,148) ,(109,173,50,207)) ,((84,131,33,115) ,(109,160,62,188)) ,((185,133,202,107) ,(182,159,205,140)) ,((208,138,260,117) ,(176,172,217,208)) ,((164,157,234,155) ,(155,176,216,205)) ,((162,153,234,177) ,(151,178,214,217))],
}
# round 3: the thrusting blade keeps about one length through its frames. (facing,frame): where the blade leaves the guard, its point (600 px cell), length factor, half width
LEN={('S',3):(291,376,296,520,1.10,9),('SE',1):(266,347,366,400,1.2,10),('SE',2):(275,357,379,410,1.2,10),('N',3):(382,258,397,233,1.45,6.5),('N',4):(391,229,421,204,1.22,6.5),('N',5):(377,255,401,223,1.32,7),
 ('NE',4):(479,227,566,195,1.13,8),('E',3):(371,320,519,322,.94,10),('E',5):(345,315,510,309,.83,10)}
def relength(big,x0,y0,x1,y1,f,hw):
    """slide the blade along its own line: the last stretch (the point) is moved whole, the part behind it is lengthened or shortened"""
    a=np.asarray(big).astype(np.float32);p=a.copy();p[...,:3]*=a[...,3:]/255;L=np.hypot(x1-x0,y1-y0);ux,uy=(x1-x0)/L,(y1-y0)/L;N=L*f;tip=min(24,L*.55)
    yy,xx=np.mgrid[0:a.shape[0],0:a.shape[1]].astype(np.float32);s=(xx-x0)*ux+(yy-y0)*uy;d=-(xx-x0)*uy+(yy-y0)*ux;q=np.where(s>N-tip,s-N+L,s*(L-tip)/(N-tip))
    sx,sy=x0+q*ux-d*uy,y0+q*uy+d*ux;src=np.stack([map_coordinates(p[...,c],[sy,sx],order=1) for c in range(4)],-1)
    # only the blade itself is laid down when it grows over the body; a shorter one also clears what stood beyond its point
    half=hw*np.clip((L-q)/(tip*1.15),0,1)**.8+1.2 if f>1 else np.full_like(s,hw+3)
    m=(np.clip(half-np.abs(d)+.5,0,1)*np.clip(s+.5,0,1)*np.clip(max(N,L)+(2 if f>1 else 6)-s,0,1))[...,None]
    o=p*(1-m*(src[...,3:]/255 if f>1 else 1))+src*m;o[...,:3]=np.where(o[...,3:]>0,o[...,:3]*255/np.maximum(o[...,3:],1e-3),0);return Image.fromarray(np.clip(o+.5,0,255).astype(np.uint8))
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
            big=raw.crop((j%4*600,j//4*600,j%4*600+600,j//4*600+600))
            if m=='thrust' and (d,k) in LEN:big=relength(big,*LEN[d,k])
            cell=big.resize((C,C),Image.LANCZOS)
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
                gx,gy=TIPS[m][d][k-1]
                if m=='thrust' and (d,k) in LEN:x0,y0,x1,y1,f,_=LEN[d,k];gx,gy=(x0+(x1-x0)*f)/2.4,(y0+(y1-y0)*f)/2.4
                gx,gy=gx*1.2+dx,gy*1.2+dy;al=np.asarray(cell)[...,3]>140
                yy,xx=np.nonzero(al);near=np.hypot(xx-gx,yy-gy)<13
                if near.sum()<3:print('no blade near',m,d,k,(gx,gy));continue
                q=np.hypot(xx[near]-150,yy[near]-170) if m!='thrust' or d!='S' else yy[near]
                i=int(np.argmax(q));tx,ty=int(xx[near][i]),int(yy[near][i]);tr[k]=[round((tx-AX[r]-39)/B,4),round((ty-FY)/B,4)]
                if m=='thrust' or k==4:# and the way the blade points: the long axis of the last 26 px of blade
                    nb=np.hypot(xx-tx,yy-ty)<26;px,py=xx[nb]-tx,yy[nb]-ty;w,v=np.linalg.eigh(np.cov(px,py));vx,vy=v[:,1]
                    if vx*px.mean()+vy*py.mean()>0:vx,vy=-vx,-vy
                    if k>=(3 if m=='thrust' else 4) and (m,d) in WAY:vx,vy=WAY[m,d]
                    tr[k]+=[round(float(vx),3),round(float(vy),3)]
                    if (m,d,k)==('over','S',4):tr[k][:2]=[.02,-.175]
        tips.append(tr)
    n=f'{HERO}_atk_{m}6v{3 if m=="thrust" else 2}.webp';sheet.save(f'art/characters/{n}',quality=90,method=6,alpha_quality=95);table[n]=tips
    dbg=Image.new('RGBA',sheet.size,(90,110,80,255));dbg.alpha_composite(sheet);g=ImageDraw.Draw(dbg)
    for r in range(8):
        for k in range(1,5):
            if tips[r][k]:
                x=(k-1)*C+tips[r][k][0]*B+AX[r]+39;y=r*C+tips[r][k][1]*B+FY;g.ellipse((x-6,y-6,x+6,y+6),outline=(255,40,40,255),width=3)
    os.makedirs('tools/out',exist_ok=True);dbg.convert('RGB').resize((900,1200)).save(f'tools/out/atkmix_{m}.png')
print('largest move',worst)
# the approved swing (sheet untouched): only which way its drawn blade points at contact, for the hit effect
sw=json.loads(re.search(r'"%s_attack8.webp":(\[\[.*?null\]\])'%HERO,open('sprite/bladetip.js').read()).group(1));ways=[]
for r in range(8):
    x,y=sw[r][4][:2];tx,ty=x*B+AX[r]+39,y*B+FY;al=np.asarray(ref.crop((4*C,r*C,5*C,r*C+C)))[...,3]>140
    yy,xx=np.nonzero(al);nb=np.hypot(xx-tx,yy-ty)<26;px,py=xx[nb]-tx,yy[nb]-ty;w,v=np.linalg.eigh(np.cov(px,py));vx,vy=v[:,1]
    if vx*px.mean()+vy*py.mean()>0:vx,vy=-vx,-vy
    if r<2:vx,vy=((.53,.85),(-.65,.76))[r]# read by eye: the boot touches the blade here
    ways.append([round(float(vx),3),round(float(vy),3)])
with open('sprite/atkmix.js','w') as f:
    f.write('/* blade tips of the extra attack motions (tools/build_atkmix.py), same units as sprite/bladetip.js: merged into BLADETIP */\n')
    f.write('window.BLADETIP=Object.assign(window.BLADETIP||{},'+json.dumps(table,separators=(',',':'))+');\n')
    f.write('/* where the drawn blade is at contact and just after it, per row and frame 4,5,6: point x,y (as above), way it points, length (used by fieldfx/hitfeel.js) */\n')
    pos={}
    for m,rows in AFTER.items():
        n=f'{HERO}_attack8.webp' if m=='sA' else f'{HERO}_atk_{m}6v{3 if m=="thrust" else 2}.webp';pos[n]=[]
        for r in range(8):
            at=[]
            for gx,gy,tx,ty in rows[r]:
                l=float(np.hypot(tx-gx,ty-gy));at.append([round((tx-AX[r]-39)/B,3),round((ty-FY)/B,3),round((tx-gx)/l,3),round((ty-gy)/l,3),round(l/B,3)])
            c=sw[r][4][:2]+ways[r] if m=='sA' else table[n][r][4];pos[n].append([[*c,at[0][4]],*at])
    f.write('window.BLADEPOS='+json.dumps(pos,separators=(',',':'))+';\n')
