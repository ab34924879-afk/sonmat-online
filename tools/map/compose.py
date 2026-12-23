# 3) 조각을 이어 지도 그림 만들기: 작업폴더(tiles, mask.json)에서 python3 <저장소>/tools/map/compose.py <출력폴더>
# 출력: 지도 webp, meta.json, poly.json (둘을 합친 것이 art/map/meta.js)
import json,re,os,sys,numpy as np
from PIL import Image,ImageFilter,ImageEnhance,ImageDraw
Image.MAX_IMAGE_PIXELS=None
B='tiles/';OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True)
only=sys.argv[2].split(',') if len(sys.argv)>2 else None
d=json.load(open('mask.json'));ks=d['ks'];N=660
G=np.concatenate([np.full(int(t[1:]),int(t[0],36),np.uint8) for t in d['rle'].split(',')]).reshape(N,N)
_i,_j=np.meshgrid(np.arange(N),np.arange(N));_v=_i+_j
_bad=(G==ks.index('sol'))&((_v>405)|(_i>300));G[_bad&(np.hypot(_i-306,_j-306)<60)]=ks.index('dawn');G[_bad&(np.hypot(_i-531,_j-264)<40)]=ks.index('orc')
_b=(G==ks.index('sol'))&_bad;G[_b]=0
WAT=(np.frombuffer(d['t'].encode(),np.uint8).reshape(N,N)-97)==2
def crop(X0,Y0,X1,Y1,s):   # world px rect -> image at scale s
    a=int(X0//2),int(Y0//2),int(np.ceil(X1/2)),int(np.ceil(Y1/2));im=Image.new('RGB',(a[2]-a[0],a[3]-a[1]),(11,22,17))
    for ty in range(max(0,a[1]//512),a[3]//512+1):
        for tx in range(max(0,a[0]//1024),a[2]//1024+1):
            f=f'{B}{tx}_{ty}.png'
            if os.path.exists(f):im.paste(Image.open(f).convert('RGB'),(tx*1024-a[0],ty*512-a[1]))
    w,h=round((X1-X0)*s),round((Y1-Y0)*s);return im.resize((w,h),Image.LANCZOS,reducing_gap=3)
def tone(im,br=1.3,sat=1.12,con=1.08,sharp=70):
    lut=[min(255,int(255*((i/255)**(1/br))+.5)) for i in range(256)]*3
    im=im.point(lut);im=ImageEnhance.Color(im).enhance(sat);im=ImageEnhance.Contrast(im).enhance(con)
    return im.filter(ImageFilter.UnsharpMask(1.1,sharp,2)) if sharp else im
def tiles(X0,Y0,s,w,h):   # tile index of each pixel
    X=(np.arange(w)+.5)/s+X0-21120;Y=(np.arange(h)+.5)/s+Y0;X=X[None,:]/32;Y=Y[:,None]/16
    i=np.floor((X+Y)/2).astype(int);j=np.floor((Y-X)/2).astype(int);ok=(i>=0)&(j>=0)&(i<N)&(j<N);return np.clip(i,0,N-1),np.clip(j,0,N-1),ok
def blur(m,r):return np.asarray(Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)),np.uint8)
TT=(np.frombuffer(d['t'].encode(),np.uint8).reshape(N,N)-97)
# 길로 이어진 흙·돌길만 (작은 흙 얼룩은 길이 아님)
ROAD=((TT==1)|(TT==3));_s=np.zeros((N,N),bool)
for _y,_x in zip(*np.nonzero(ROAD)):
    if _s[_y,_x]:continue
    st=[(_y,_x)];_s[_y,_x]=True;L=[]
    while st:
        y,x=st.pop();L.append((y,x))
        for a_,b_ in((1,0),(-1,0),(0,1),(0,-1)):
            v,u=y+a_,x+b_
            if 0<=v<N and 0<=u<N and ROAD[v,u] and not _s[v,u]:_s[v,u]=True;st.append((v,u))
    A=np.array(L)
    if max(np.ptp(A[:,0]),np.ptp(A[:,1]))<46:ROAD[A[:,0],A[:,1]]=False
def roads(im,i,j,ok,s):  # 지역 지도: 길 옆은 어둡게, 길은 밝게 해서 주변 땅과 또렷이 나눔
    w,h=im.size;m=ROAD[j,i]&ok&np.isin(G[j,i],[ks.index(q) for q in('sol','dawn','wolf','web','web2','rough','orc','desert')]);q=max(1.2,s*10)
    for x_,y_,r_ in((138,138,14),(306,306,19),(531,264,10),(440,481,14)):m&=np.hypot(i-x_,j-y_)>r_   # 마을 안은 그대로
    thin=255-np.clip((blur(m,s*150).astype(int)-86)*5,0,255)   # 넓은 흙바닥은 길이 아님
    e=np.clip(blur(m,q*2).astype(int)*2,0,255)*thin//255;c=np.clip((blur(m,q*1.1).astype(int)-76)*3,0,255)*thin//255
    im=Image.composite(Image.blend(im,Image.new('RGB',(w,h),(40,28,14)),.42),im,Image.fromarray(e.astype(np.uint8)))
    return Image.composite(Image.blend(im,Image.new('RGB',(w,h),(226,196,140)),.5),im,Image.fromarray(c.astype(np.uint8)))
def even(im,i,j,ok,k=.6,R=26,road=.42):  # calm the big dark cloudy patches of the ground, and lift roads so they read at map size
    w,h=im.size;t=TT[j,i];land=(t!=2)&(t!=8)&ok;q=(max(1,w//4),max(1,h//4))
    m=Image.fromarray((land*255).astype(np.uint8));z=Image.composite(im,Image.new('RGB',(w,h)),m)
    zb=np.asarray(z.resize(q,Image.BOX).filter(ImageFilter.GaussianBlur(R/4)).resize((w,h),Image.BILINEAR)).astype(np.int32);mb=np.asarray(m.resize(q,Image.BOX).filter(ImageFilter.GaussianBlur(R/4)).resize((w,h),Image.BILINEAR)).astype(np.int32)
    lo=zb*255//np.maximum(mb,1)[...,None];lum=(lo[...,0]*3+lo[...,1]*5+lo[...,2])//9
    big=np.asarray(Image.fromarray(np.clip(lum,0,255).astype(np.uint8)).resize((max(1,w//16),max(1,h//16)),Image.BOX).filter(ImageFilter.GaussianBlur(12)).resize((w,h),Image.BILINEAR)).astype(np.int32)
    a=np.asarray(im).astype(np.int32);d_=((big+6-lum)*int(k*100)//100)*land;a=np.clip(a+d_[...,None],0,255).astype(np.uint8);im=Image.fromarray(a)
    if road:
        rd=blur(((t==1)|(t==3))&land&(G[j,i]!=ks.index('ice'))&(G[j,i]!=ks.index('brave'))&(G[j,i]!=ks.index('fire')),1.6);im=Image.composite(Image.blend(im,Image.new('RGB',(w,h),(214,182,128)),road),im,Image.fromarray(rd))
    return im
def sea_near(k):  # region + sea beside it counts as bright
    m=G==ks.index(k);return m
R=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'sheets.json')))
meta={}
for k,r in R.items():
    if only and k not in only:continue
    u0,u1,v0,v1=r['r'];X0,X1,Y0,Y1=u0*32+21120,u1*32+21120,v0*16,v1*16;s=r.get('s') or min(.2,2048/(X1-X0))
    im=tone(crop(X0,Y0,X1,Y1,s));w,h=im.size
    i,j,ok=tiles(X0,Y0,s,w,h)
    im=even(im,i,j,ok,road=.34 if r.get('k') else .08,R=26 if r.get('k') else 60)
    if r.get('k'):
        im=roads(im,i,j,ok,s)
        g=G[j,i];wat=(g==0)|WAT[j,i]&(g==0);m=((g==ks.index(r['k']))|wat)&ok;soft=blur(m,3.5)
        dim=Image.fromarray((90+soft*(165/255)).astype(np.uint8));dark=Image.new('RGB',(w,h),(18,15,12));im=Image.composite(im,dark,dim)
        core=blur((g==ks.index(r['k']))|~ok|wat,2.2).astype(int);e=np.abs(core-128)<34;ed=Image.fromarray((e*150).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.6));im.paste(Image.new('RGB',(w,h),(232,200,130)),(0,0),ed)
    void=blur(ok,2);im=Image.composite(im,Image.new('RGB',(w,h),(20,16,12)),Image.fromarray(void))
    im.save(f'{OUT}/{k}.webp',quality=r.get('q',80),method=5);meta[k]=dict(r=r['r'],s=round(w/(X1-X0),5),w=w,h=h);print(k,w,h,os.path.getsize(f'{OUT}/{k}.webp')//1024,'KB')
if not only or 'world' in only:
    s=2048/42240;im=tone(crop(0,0,42240,21120,s),1.45,1.25,1.1,90);w,h=im.size;i,j,ok=tiles(0,0,s,w,h);g=np.where(ok,G[j,i],0);im=even(im,i,j,ok,.5,12,.45)
    a=np.asarray(im).astype(np.int16)
    TC=dict(sol=(150,190,90),dawn=(176,190,100),wolf=(150,165,130),web=(86,120,80),web2=(96,92,120),rough=(120,130,70),orc=(196,150,84),brave=(180,160,110),desert=(226,190,118),ice=(210,228,244),fire=(150,80,60))
    for k,c in TC.items():
        m=g==ks.index(k);a[m]=(a[m]*3+np.array(c,np.int16)*1)//4
    im=Image.fromarray(np.clip(a,0,255).astype(np.uint8))
    e=np.zeros((h,w),bool)
    e[:,1:]|=(g[:,1:]!=g[:,:-1])&(g[:,1:]>0)&(g[:,:-1]>0);e[1:]|=(g[1:]!=g[:-1])&(g[1:]>0)&(g[:-1]>0)
    ed=Image.fromarray((e*200).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(.7));im.paste(Image.new('RGB',(w,h),(44,28,14)),(0,0),ed)
    void=blur(ok,2);im=Image.composite(im,Image.new('RGB',(w,h),(20,16,12)),Image.fromarray(void));im.save(f'{OUT}/world.webp',quality=84,method=5);print('world',w,h,os.path.getsize(f'{OUT}/world.webp')//1024,'KB')
    # outlines in tile coordinates (for highlight and tap), traced on a 3-tile grid
    M3=3;out={}
    def trace(m):
        H,W=m.shape;p=np.zeros((H+2,W+2),bool);p[1:-1,1:-1]=m;nx={}
        for y in range(H+2):
            for x in range(W+2):
                if not p[y,x]:continue
                if not p[y-1,x]:nx.setdefault((x,y),[]).append((x+1,y))
                if not p[y,x+1]:nx.setdefault((x+1,y),[]).append((x+1,y+1))
                if not p[y+1,x]:nx.setdefault((x+1,y+1),[]).append((x,y+1))
                if not p[y,x-1]:nx.setdefault((x,y+1),[]).append((x,y))
        L=[]
        while nx:
            a=next(iter(nx));c=[a];b=a
            while True:
                n=nx[b].pop()
                if not nx[b]:del nx[b]
                b=n
                if b==a:break
                c.append(b)
            L.append([(x-1,y-1) for x,y in c])
        return max(L,key=len)
    def dp(P,e):
        if len(P)<3:return P
        a,b=np.array(P[0],float),np.array(P[-1],float);d=b-a;n=np.hypot(*d) or 1;q=np.array(P,float)-a;ds=np.abs(d[0]*q[:,1]-d[1]*q[:,0])/n if np.hypot(*d) else np.hypot(q[:,0],q[:,1]);k=int(ds.argmax())
        return dp(P[:k+1],e)[:-1]+dp(P[k:],e) if ds[k]>e else [P[0],P[-1]]
    for k in TC:
        c=trace((G==ks.index(k))[1::3,1::3]);h=len(c)//2;c=dp(c[:h+1],.8)[:-1]+dp(c[h:]+[c[0]],.8)[:-1];out[k]=[v*3 for q in c for v in q]
    json.dump(out,open('poly.json','w'),separators=(',',':'));print({k:len(v)//2 for k,v in out.items()})
    if not only:
        json.dump(meta,open('meta.json','w'))
