"""The second plain attack of the squire (견습 모험가), a backhand cut after the knight's approved one (B-138). One sheet per gender, 6 frames x 8 rows of
300 px cells: frames 1..6 of the 8-frame swing; frames 0 and 7 (the guard pose) always come from the approved attack8 sheet.
Input: raw 2400x1200 RGBA drawings (4x2 cells of 600 px), RAW/squire_{m,f}_back_{row}.png, made by gen.py beside them.
Each frame is moved a few px so its boots sit on the boots of the same frame of the approved sheet. The blade is found by its grey steel; TIP overrides it where it hides.
  python3 -I tools/build_squire_atk.py RAW_DIR   (writes art/characters/squire_{m,f}_atk_back6.webp, sprite/squireatk.js, tools/out/squire_atk.png)"""
import json,os,sys
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import label
RAW=sys.argv[1];AX=[114,113,113,110,107,102,110,117];C,B,FY=300,194.0,280
PICK={('m',1):'b',('f',4):'b'}   # a second drawing was used
SAME={('m',3):{6:7},('f',3):{6:7}}   # north-west: the arm has already come round, so the last frame is the drawn guard
TIP={('m',5,1):(101,77,-.75,-.66),('m',5,2):(107,74,-.75,-.66),('m',5,3):(215,103,.75,-.66),('m',5,4):(239,112,.87,-.49)}   # the light hem of the cloak is taken for steel there
def boots(c):a=np.asarray(c).astype(np.float32);return a[232:290,:,:3].mean(2)*(a[232:290,:,3]/255),a[232:290,:,3]/255
def shift(c,dx,dy):o=Image.new('RGBA',(C,C));o.paste(c,(dx,dy));return o
def blade(cell):
    """point and direction of the drawn blade"""
    a=np.asarray(cell).astype(int);mx,mn=a[...,:3].max(2),a[...,:3].min(2)
    L,n=label((a[...,3]>170)&(mx-mn<26)&(mx>95),np.ones((3,3)));best=None
    by,bx=np.nonzero(a[...,3]>140);cx,cy=np.median(bx),np.median(by)
    for i in range(1,n+1):
        y,x=np.nonzero(L==i)
        if len(x)<40:continue
        w,v=np.linalg.eigh(np.cov(x,y));l=4*w[1]**.5
        if w[1]/max(w[0],.3)<9:continue
        if best is None or l>best[0]:best=(l,x,y,v[:,1])
    if not best:return None
    l,x,y,v=best;p=x*v[0]+y*v[1];ends=[(x[p.argmin()],y[p.argmin()]),(x[p.argmax()],y[p.argmax()])]
    i=max((0,1),key=lambda e:np.hypot(ends[e][0]-cx,ends[e][1]-cy));d=v if i else -v
    return int(ends[i][0]),int(ends[i][1]),float(d[0]),float(d[1])
table={};dbg=Image.new('RGB',(12*C,8*C),(90,110,80));gd=ImageDraw.Draw(dbg);worst=0
for gi,g in enumerate('mf'):
    ref=Image.open(f'art/characters/squire_{g}_attack8_claude.webp').convert('RGBA');sheet=Image.new('RGBA',(C*6,C*8));tips=[]
    for r in range(8):
        raw=Image.open(f'{RAW}/squire_{g}_back_{r}{PICK.get((g,r),"")}.png').convert('RGBA');assert raw.size==(2400,1200);tr=[None]*8
        for k in range(1,7):
            j=SAME.get((g,r),{}).get(k,k);a=np.asarray(raw.crop((j%4*600,j//4*600,j%4*600+600,j//4*600+600)).resize((C,C),Image.LANCZOS)).copy();a[a[...,3]<16]=0
            lab,n=label(a[...,3]>0,np.ones((3,3)))   # loose specks and bits of the neighbouring cell
            if n>1:
                sz=np.bincount(lab.ravel());keep=[i for i in range(1,n+1) if sz[i]>.02*sz[1:].max() and a[lab==i][:,3].max()>120];a[~np.isin(lab,keep)]=0
            e=max(a[0,:,3].max(),a[-1,:,3].max(),a[:,0,3].max(),a[:,-1,3].max())
            if e>40:print('cut at the cell edge',g,r,k,e)
            cell=Image.fromarray(a);R,RA=boots(ref.crop((j*C,r*C,j*C+C,r*C+C)));best=None
            for dy in range(-8,9):
                for dx in range(-8,9):
                    N,NA=boots(shift(cell,dx,dy));q=np.abs(N-R).mean()+40*np.abs(NA-RA).mean()+.02*(abs(dx)+abs(dy))
                    if best is None or q<best[0]:best=(q,dx,dy)
            _,dx,dy=best;worst=max(worst,abs(dx),abs(dy));cell=shift(cell,dx,dy);sheet.paste(cell,((k-1)*C,r*C));X,Y=(gi*6+k-1)*C,r*C;dbg.paste(cell,(X,Y),cell)
            if k<=4:
                t=TIP.get((g,r,k)) or blade(cell)
                if not t:print('no blade',g,r,k);continue
                x,y,vx,vy=t;tr[k]=[round((x-AX[r]-39)/B,4),round((y-FY)/B,4)]+([round(vx,3),round(vy,3)] if k==4 else [])
                gd.ellipse((X+x-7,Y+y-7,X+x+7,Y+y+7),outline=(255,40,40),width=3);gd.line((X+x,Y+y,X+x-vx*40,Y+y-vy*40),fill=(255,230,0),width=2)
        tips.append(tr)
    n=f'squire_{g}_atk_back6.webp';sheet.save(f'art/characters/{n}',quality=90,method=6,alpha_quality=95);table[n]=tips
os.makedirs('tools/out',exist_ok=True);dbg.resize((2160,1440)).save('tools/out/squire_atk.png');print('largest move',worst)
box={}
for n in table:
    a=np.asarray(Image.open(f'art/characters/{n}').convert('RGBA'))[...,3]>0;box[n]=[]
    for r in range(8):
        c=a[r*C:r*C+C].reshape(C,6,C).any(1);ys=np.nonzero(c.any(1))[0];xs=np.nonzero(c.any(0))[0];box[n].append([int(xs[0]),int(ys[0]),int(xs[-1])+1,int(ys[-1])+1])
with open('sprite/squireatk.js','w') as f:
    f.write('''/* B-138 견습 모험가의 두 번째 기본 공격, 반대 베기 (?sqatk=1, off by default until the owner approves it). Pictures only: attack speed, reach, damage and hit time stay the game's own.
   Made by tools/build_squire_atk.py. Blade tips in the units of sprite/bladetip.js; sprite/hero-sprites.js (MIX) shows the sheets while SQATK is set */
if(/[?&]sqatk=1\\b/.test(location.search)){window.SQATK=1;window.BLADETIP=Object.assign(window.BLADETIP||{},'''+json.dumps(table,separators=(',',':'))+');Object.assign(window.HEROBOX||{},'+json.dumps(box,separators=(',',':'))+')}\n')
