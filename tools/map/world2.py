# 4) 세계 지도(2차): 작업폴더(tiles, mask.json)에서 python3 <저장소>/tools/map/world2.py <출력폴더>
# 새 그림을 만들지 않고, 게임 화면을 줄인 지형 + 게임에 있는 나무·바위·집·화산 그림을 크게 얹어 한 장의 세계로 만든다.
# 자리는 실제 칸 좌표 그대로다. 지역 경계 근처만 몇 칸 구불구불하게 하고(표시만), 세계 끝은 바깥쪽으로 해안을 덧붙인다.
# 새 지역을 더할 때: 아래 BIO(색과 얹을 그림)와 SPOT(마을·던전)에 한 줄씩 더하고 다시 돌리면 된다.
import json,os,sys,numpy as np
from PIL import Image,ImageFilter,ImageDraw
Image.MAX_IMAGE_PIXELS=None
HERE=os.path.dirname(os.path.abspath(__file__));ART=os.path.join(HERE,'../../art/');OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True)
N=660;W=2560;RX0,RY0,RX1,RY1=-4600,-3500,46840,24300;S=W/(RX1-RX0);H=round((RY1-RY0)*S)
rng=np.random.default_rng(7)
d=json.load(open('mask.json'));ks=d['ks']
G=np.concatenate([np.full(int(t[1:]),int(t[0],36),np.uint8) for t in d['rle'].split(',')]).reshape(N,N)
_i,_j=np.meshgrid(np.arange(N),np.arange(N));_v=_i+_j
bad=(G==ks.index('sol'))&((_v>405)|(_i>300));G[bad&(np.hypot(_i-306,_j-306)<60)]=ks.index('dawn');G[bad&(np.hypot(_i-531,_j-264)<40)]=ks.index('orc');G[(G==ks.index('sol'))&bad]=0
T=np.frombuffer(d['t'].encode(),np.uint8).reshape(N,N)-97
# ---- 지역: 바탕색, 얹을 그림 [파일, 몇 번째들(None=전부), 키(px), 비율], 촘촘함(px 간격)
BIO=dict(
 sol=((112,142,58),[('broad',None,30,6),('shrub',[0,1,2,3],11,2),('rock',None,11,1)],24),
 dawn=((132,150,66),[('broad',None,27,4),('shrub',[0,1,2,3],11,2),('rock',None,11,1)],30),
 wolf=((112,126,82),[('fir',None,34,4),('mega',None,34,2),('rock',None,15,2)],24),
 web=((66,92,52),[('fir',None,36,5),('broad',[2,3],31,4)],15),
 web2=((74,74,70),[('dead',None,33,5),('fir',None,33,2),('mush',[0,1,2,3],11,1)],17),
 rough=((106,122,58),[('broad',[2,3],28,3),('reed',None,18,3),('rock',None,14,2),('shrub',[0,1,2,3],12,2)],24),
 orc=((164,124,66),[('tent',None,28,2),('totem',None,31,1),('dead',None,25,1),('rock',None,13,2),('worc',None,20,1)],34),
 brave=((134,132,80),[('mega',None,34,3),('pillar',None,28,2),('wgiant',None,24,1),('fir',None,30,2)],27),
 desert=((212,170,98),[('cactus',None,24,3),('rock',None,11,1),('wdesert',None,14,1)],36),
 ice=((204,220,234),[('spine',None,33,5),('icry',None,17,1),('srock',None,13,1)],20),
 fire=((92,56,48),[('frock',None,18,3),('ftree',None,28,3),('fcol',None,26,1),('fbone',None,13,1)],24))
KID={ks.index(k):k for k in BIO}
# 따로 놓는 것 [파일, 번호, 키, x, y]: 마을과 던전은 실제 자리
SPOT=[('tbld1',1,48,128,133),('tbld1',0,48,140,121),('tbld2',1,46,152,134),('tbld2',0,46,139,152),
 ('T/hall',0,46,290,300),('T/inn',0,60,320,298),('tbld1',2,48,296,322),('T/guard',0,54,301,284),('T/house1',0,50,321,321),
 ('tbld2',2,42,523,256),('tbld2',0,42,533,268),('amast',0,46,543,272),
 ('dbld1',2,42,430,473),('dbld1',0,40,446,470),('dbld2',1,50,441,487),('dbld1',4,40,455,488),
 ('sbld',0,46,458,149),('sbld',1,48,473,146),('sbld',2,40,470,165),
 ('dbld2',2,36,608,263),('fcol',1,34,622,266),
 ('solgate',0,50,63.5,165.5),('dkgate',0,56,84,522),('icegate',0,60,588.5,37.5),('ctower',0,88,570.5,360.5),
 ('fvolc',0,112,612,184),('fvolc',0,60,640,128),('ithrone',0,60,472.5,33.6),('icry',1,30,455,58),
 ('gdesert',0,38,504,436),('gdesert',1,38,520,440),('gdesert',2,36,512,454),('palm',0,34,459,478),('palm',1,34,474,474),('palm',2,32,472,490),
 ('gruin',0,32,353,232),('gruin',1,34,369,238),('gruin',2,30,361,252),('pillar',1,28,345,246),
 ('mega',2,38,353,58),('mega',0,36,367,54),('mega',1,34,361,68),
 ('tent',1,38,444,297),('tent',0,36,458,302),('totem',0,40,451,286),('tent',2,32,201,129)]
NAMES=[(150,70),(329,68),(228,306),(80,296),(110,575),(302,535),(478,330),(603,484),(475,575),(505,92),(622,205)]  # 이름이 놓이는 곳은 조금 비워 둠
# ---- 잡음
def noise(h,w,c,seed):
    r=np.random.default_rng(seed);a=0;amp=1;tot=0
    for o in range(4):
        q=r.random((h//c+3,w//c+3)).astype(np.float32);im=Image.fromarray(q).resize((q.shape[1]*c,q.shape[0]*c),Image.BICUBIC);a=a+np.asarray(im)[c//2:c//2+h,c//2:c//2+w]*amp;tot+=amp;amp*=.5;c=max(2,c//2)
    return a/tot
def blur(a,r):return np.asarray(Image.fromarray(a.astype(np.float32)).filter(ImageFilter.GaussianBlur(r)) if False else gb(a.astype(np.float32),r))
def gb(a,r):  # 실수 배열 번짐 (상자 번짐 세 번)
    k=max(1,int(round(r)));w=2*k+1
    for _ in range(3):
        for ax in(0,1):
            p=[(0,0),(0,0)];p[ax]=(k+1,k);c=np.cumsum(np.pad(a,p,mode='edge'),axis=ax,dtype=np.float64);n=a.shape[ax]
            a=((np.take(c,np.arange(w,n+w),axis=ax)-np.take(c,np.arange(0,n),axis=ax))/w).astype(np.float32)
    return a
sm=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# 길로 이어진 흙·돌길만 남김 (작은 흙 얼룩은 길이 아님)
ROAD=((T==1)|(T==3));seen=np.zeros((N,N),bool)
for y0,x0 in zip(*np.nonzero(ROAD)):
    if seen[y0,x0]:continue
    st=[(y0,x0)];seen[y0,x0]=True;L=[]
    while st:
        y,x=st.pop();L.append((y,x))
        for a,b in((1,0),(-1,0),(0,1),(0,-1)):
            v,u=y+a,x+b
            if 0<=v<N and 0<=u<N and ROAD[v,u] and not seen[v,u]:seen[v,u]=True;st.append((v,u))
    A=np.array(L)
    if max(np.ptp(A[:,0]),np.ptp(A[:,1]))<46:ROAD[A[:,0],A[:,1]]=False
# ---- 화면 px -> 칸
X=(np.arange(W)+.5)/S+RX0-21120;Y=(np.arange(H)+.5)/S+RY0;U=X[None,:]/32;V=Y[:,None]/16
fi=((U+V)/2).astype(np.float32);fj=((V-U)/2).astype(np.float32)
def edge(g):
    e=np.zeros(g.shape,bool);q=(g[:,1:]!=g[:,:-1])&(g[:,1:]>0)&(g[:,:-1]>0);e[:,1:]|=q;e[:,:-1]|=q;q=(g[1:]!=g[:-1])&(g[1:]>0)&(g[:-1]>0);e[1:]|=q;e[:-1]|=q;return e
near=np.clip(gb(edge(G).astype(np.float32),7)*9,0,1)   # 땅과 땅의 경계 근처에서만 구불구불
for f in SPOT:near*=1-np.exp(-((_i-f[3])**2+(_j-f[4])**2)/500)
near=gb(near,3)
ci,cj=np.clip(fi,0,N-1).astype(int),np.clip(fj,0,N-1).astype(int);w0=near[cj,ci]
wi=fi+(noise(H,W,90,1)-.5)*46*w0;wj=fj+(noise(H,W,90,2)-.5)*46*w0
out=np.maximum(np.maximum(-fi,fi-N),np.maximum(-fj,fj-N))   # 세계 끝에서 바깥으로 몇 칸
ext=1+np.clip((noise(H,W,210,3)-.33)*150,0,60)+(noise(H,W,40,4)-.5)*22;ext=np.maximum(ext,0)*np.where((fi>400)&(fj<330),np.where(fj<215,.12,.06),1)   # 섬들은 실제 모양 그대로 두고 끝만 살짝
refl=lambda a:np.where(a<0,-a,np.where(a>=N,2*N-a-1e-3,a))
ti,tj=np.clip(refl(wi),0,N-1).astype(int),np.clip(refl(wj),0,N-1).astype(int)
g=G[tj,ti];t=T[tj,ti];g=np.where(out>ext,0,g)
# 모래톱·물가의 이름 없는 땅은 바다로 보지 않게
lake=(t==2)&(g>0);land=g>0
Ls=gb(land.astype(np.float32),2);LA=sm(Ls,.38,.62)                       # 부드러운 해안
# ---- 바탕: 지역 색을 넓게 섞고, 게임 화면의 결과 언덕 그늘을 얹음
col=np.zeros((H,W,3),np.float32);tw=np.zeros((H,W),np.float32)+1e-4
for q,k in KID.items():
    m=gb((g==q).astype(np.float32),7);m=m**1.6;tw+=m;col+=m[...,None]*np.array(BIO[k][0],np.float32)
col/=tw[...,None]
B='tiles/';base=Image.new('RGB',(W,H))
ow,oh=round(42240*S),round(21120*S);src=Image.new('RGB',(21*1024,21*512))
big=Image.new('L',(21120//2,10560//2))
for ty in range(21):
    for tx in range(21):
        f=f'{B}{tx}_{ty}.png'
        if os.path.exists(f):big.paste(Image.open(f).convert('L').resize((512,256),Image.BOX),(tx*512,ty*256))
bk=np.asarray(big,np.float32);bx=((fi-fj)*32+21120)/4;by=(fi+fj)*16/4
rx=((refl(wi)-refl(wj))*32+21120)/4;ry=(refl(wi)+refl(wj))*16/4
bk=gb(bk,1);tex=bk[np.clip(ry,0,bk.shape[0]-1).astype(int),np.clip(rx,0,bk.shape[1]-1).astype(int)]
tex=np.clip(tex-gb(tex,9),-26,26)
hill=noise(H,W,120,5)*1.0+noise(H,W,46,6)*.42;rough=np.ones((H,W),np.float32)*.8
for k,v in dict(wolf=2.1,ice=1.5,fire=1.9,brave=1.4,desert=1.5,web2=1.2).items():rough=np.where(g==ks.index(k),v,rough)
rough=gb(rough,14);gy,gx=np.gradient(gb(hill,3));sh=np.clip((-gx*.8-gy*1.2)*rough*620,-1,1)
c=col*(1+sh[...,None]*.17)+tex[...,None]*.5+(noise(H,W,26,8)-.5)[...,None]*16
def over(c,rgb,a):return c*(1-a[...,None])+np.array(rgb,np.float32)*a[...,None]
snow=g==ks.index('ice');vol=g==ks.index('fire')
# 화산섬: 용암 줄기
lv=gb((t==8).astype(np.float32),1);c=over(c,(240,124,38),np.clip(lv*1.3,0,1)*vol)
# 길: 어두운 가장자리 + 밝은 흙길
rd=ROAD[tj,ti]&land&~snow&~vol&(g!=ks.index('brave'));rd&=gb(rd.astype(np.float32),7)<.5   # 넓은 흙바닥은 길이 아님
r1=gb(rd.astype(np.float32),1);c=over(c,(70,48,26),sm(gb(rd.astype(np.float32),2),.1,.42)*.5);c=over(c,(226,196,140),sm(r1,.3,.62)*.92)
rs=gb((((t==1)|(t==3)|(t==12))&snow).astype(np.float32),1);c=over(c,(150,166,186),sm(rs,.35,.7)*.55)
# 호수와 강
lk=gb(lake.astype(np.float32),1);c=over(c,(196,172,118),sm(gb(lake.astype(np.float32),2),.12,.4)*.75*~snow);c=over(c,(38,92,104),sm(lk,.3,.55));c=over(c,(66,136,142),sm(gb(lake.astype(np.float32),3),.62,.95)*.7)
# 지역 경계: 얇고 은은하게
e=edge(np.where(land,g,0)).astype(np.float32);c=over(c,(48,32,16),np.clip(gb(e,1)*1.15,0,1)*.42)
# ---- 바다: 게임의 바다 그림, 물가로 갈수록 밝게, 바깥으로 갈수록 지도 바탕색으로
sea=Image.open(ART+'field/wsea.webp').convert('RGB').resize((300,300),Image.LANCZOS);sa=np.tile(np.asarray(sea,np.float32),(H//300+1,W//300+1,1))[:H,:W];sa=sa.mean(2,keepdims=True)
sa=(sa-sa.mean())*.55
D1=gb(land.astype(np.float32),10);D2=gb(land.astype(np.float32),34);D3=gb(land.astype(np.float32),80)
DEEP=np.array((22,44,58),np.float32);sc=DEEP+(np.array((34,84,104),np.float32)-DEEP)*np.clip(D3*2.6,0,1)[...,None]
sc=sc+(np.array((52,122,134),np.float32)-sc)*sm(D2,.05,.5)[...,None]*.9;sc=sc+(np.array((112,176,172),np.float32)-sc)*sm(D1,.12,.5)[...,None]*.6
sc=sc+sa*np.clip(D3*3+.05,0,1)[...,None]+(noise(H,W,70,9)-.5)[...,None]*14*np.clip(D3*3,0,1)[...,None]
for a,b,o in((.27,.31,.34),(.13,.16,.2)):   # 해안을 따라 도는 물결선
    q=np.minimum(sm(D1,a-.03,a),1-sm(D1,b,b+.03));sc=over(sc,(196,228,220),q*o)
# 해안: 아래쪽 어두운 그늘 -> 모래 테 -> 땅
dn=np.roll(LA,5,0);sc=over(sc,(12,26,32),sm(gb(dn,1),.3,.8)*.75)
im=sc*(1-LA[...,None])+c*LA[...,None]
rim=np.clip(LA*(1-sm(gb(land.astype(np.float32),4),.5,.82)),0,1);warm=np.where(snow[...,None],np.array((236,244,250),np.float32),np.where(vol[...,None],np.array((60,40,38),np.float32),np.array((222,196,140),np.float32)))
im=im*(1-rim[...,None]*.85)+warm*(rim[...,None]*.85)
ln=np.clip(1-np.abs(Ls-.45)/.13,0,1);im=over(im,(40,30,22),ln*.62)
img=Image.fromarray(np.clip(im,0,255).astype(np.uint8)).convert('RGBA')
# ---- 게임 그림 얹기
AM=json.load(open(ART+'field/meta.json'))
def sprites(f):
    a=Image.open(ART+('town/'+f[2:] if f[:2]=='T/' else 'field/'+f)+'.webp').convert('RGBA');L=[]
    for r in(AM[f] if f in AM else[[0,0,a.width,a.height]]):
        q=a.crop((r[0],r[1],r[0]+r[2],r[1]+r[3]));L.append(q.crop(q.getchannel('A').point(lambda v:255*(v>24)).getbbox()))
    return L
SPR={};CA={}
def spr(f,n,h,k=1.0):
    if f not in SPR:SPR[f]=sprites(f)
    L=SPR[f];key=(f,n%len(L),h,round(k,1))
    if key not in CA:
        q=L[n%len(L)];w=max(3,round(q.width*h/q.height));z=q.convert('RGBa').resize((w,h),Image.LANCZOS).convert('RGBA');r,g_,b,a=z.split();rgb=Image.merge('RGB',(r,g_,b)).point(lambda v:min(255,int(255*(v/255)**.8*k)));rgb=rgb.filter(ImageFilter.UnsharpMask(.8,60,2));CA[key]=Image.merge('RGBA',(*rgb.split(),a.point(lambda v:min(255,int(v*1.15)))))
    return CA[key]
def px(x,y):return((x-y)*32+21120-RX0)*S,((x+y)*16-RY0)*S
free=land&~lake&(gb(rd.astype(np.float32),6)<.035)&(gb(lake.astype(np.float32),3)<.1)&(gb(land.astype(np.float32),5)>.9)&(t!=8)
put=[]
yy,xx=np.mgrid[0:H,0:W]
def clear(x,y,a,b):
    global free
    x0,x1,y0,y1=[int(max(0,v)) for v in(x-a,x+a+1,y-b,y+b+1)];s_=np.s_[y0:y1,x0:x1];free[s_]&=((xx[s_]-x)/a)**2+((yy[s_]-y)/b)**2>1
for f,n,h,x,y in SPOT:
    a,b=px(x,y);put.append((b,a,f,n,h));clear(a,b-h*.25,h*.62+8,h*.55+8)
for x,y in NAMES:clear(*px(x,y),62,20)
for q,k in KID.items():
    L=BIO[k][1];gap=BIO[k][2];P=np.array([l[3] for l in L],float);P/=P.sum();m=free&(g==q);cl=noise(H,W,64,20+q)
    ys=np.arange(0,H,gap*.62)
    for r_,y in enumerate(ys):
        for x in np.arange((r_%2)*gap/2,W,gap):
            a,b=x+rng.uniform(-.42,.42)*gap,y+rng.uniform(-.4,.4)*gap*.62;ia,ib=int(a),int(b)
            if not(0<=ia<W and 0<=ib<H) or not m[ib,ia]:continue
            if cl[ib,ia]<.455+rng.uniform(-.07,.07):continue   # 숲은 무리 짓고 빈터는 비움
            l=L[rng.choice(len(L),p=P)];n=l[1][rng.integers(len(l[1]))] if l[1] else int(rng.integers(9));put.append((b,a,l[0],n,max(8,round(l[2]*rng.choice([.86,1,1.12])))))
put.sort();sd=Image.new('L',(W,H),0);dr=ImageDraw.Draw(sd)
for b,a,f,n,h in put:
    w=spr(f,n,h).width;dr.ellipse((a-w*.36,b-h*.09-1,a+w*.52,b+h*.09+1),fill=120)
img.paste(Image.new('RGBA',(W,H),(16,14,10,255)),(0,0),sd.filter(ImageFilter.GaussianBlur(1.1)))
for b,a,f,n,h in put:
    s_=spr(f,n,h,1.0 if h>38 else [.92,1.0,1.08][int(a)%3]);img.alpha_composite(s_,(max(0,int(a-s_.width/2)),max(0,int(b-s_.height+2))))
img=img.convert('RGB')
# 가장자리는 지도 창 바탕색과 똑같게
fx=np.minimum(np.arange(W),W-1-np.arange(W))[None,:]/90;fy=np.minimum(np.arange(H),H-1-np.arange(H))[:,None]/70;v=sm(np.minimum(fx,fy),0,1)[...,None]
img=Image.fromarray(np.clip(np.asarray(img,np.float32)*v+DEEP*(1-v),0,255).astype(np.uint8))
img.save(f'{OUT}/world2.webp',quality=84,method=6);print('world2',W,H,len(put),os.path.getsize(f'{OUT}/world2.webp')//1024,'KB')
# ---- 지도에 그려진 모양 그대로의 지역 윤곽 (금색·흰색 테두리와 누르기)
Q=4;poly={}
def trace(m):
    h_,w_=m.shape;p=np.zeros((h_+2,w_+2),bool);p[1:-1,1:-1]=m;nx={}
    for y,x in zip(*np.nonzero(p)):
        if not p[y-1,x]:nx.setdefault((x,y),[]).append((x+1,y))
        if not p[y,x+1]:nx.setdefault((x+1,y),[]).append((x+1,y+1))
        if not p[y+1,x]:nx.setdefault((x+1,y+1),[]).append((x,y+1))
        if not p[y,x-1]:nx.setdefault((x,y+1),[]).append((x,y))
    L=[]
    while nx:
        a=next(iter(nx));c_=[a];b=a
        while True:
            n=nx[b].pop()
            if not nx[b]:del nx[b]
            b=n
            if b==a:break
            c_.append(b)
        L.append([(x-1,y-1) for x,y in c_])
    return max(L,key=len)
def dp(P,e_):
    if len(P)<3:return P
    a,b=np.array(P[0],float),np.array(P[-1],float);v_=b-a;n=np.hypot(*v_);q=np.array(P,float)-a;ds=np.abs(v_[0]*q[:,1]-v_[1]*q[:,0])/n if n else np.hypot(q[:,0],q[:,1]);k=int(ds.argmax())
    return dp(P[:k+1],e_)[:-1]+dp(P[k:],e_) if ds[k]>e_ else [P[0],P[-1]]
sys.setrecursionlimit(9000)
for q,k in KID.items():
    m=gb((g==q).astype(np.float32),3)>.5;o=trace(m[Q//2::Q,Q//2::Q]);h_=len(o)//2;o=dp(o[:h_+1],.7)[:-1]+dp(o[h_:]+[o[0]],.7)[:-1];r=[]
    for x,y in o:
        u,v_=(x*Q/S+RX0-21120)/32,(y*Q/S+RY0)/16;r+=[round((u+v_)/2,1),round((v_-u)/2,1)]
    poly[k]=r
json.dump(dict(rect=[RX0,RY0,RX1,RY1],bg='#%02x%02x%02x'%tuple(int(v) for v in DEEP),poly=poly),open('world2.json','w'),separators=(',',':'));print({k:len(v)//2 for k,v in poly.items()})
