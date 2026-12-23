# 결투장 그림 넓히기: art/town/arena_*(예전 크기, 그대로 둠) 조각을 벌리고 사이를 같은 관람석·담 조각으로 이어 art/town/arena2_*를 만듦.
# 관람석·담·불기둥은 원래 크기 그대로, 바닥 무늬만 커짐. 실행: python3 tools/build_arena.py 210 (숫자는 양옆으로 벌리는 폭, 105의 배수). 나오는 값(k p y)은 world/newtown.js의 AZ와 같아야 함
import os,sys,numpy as np
from PIL import Image,ImageFilter
from scipy import ndimage as nd
L=int(sys.argv[1]);R=O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../art/town/')
b,k,f=[Image.open(R+f'arena_{c}.webp').convert('RGBA') for c in 'bkf']
B,K,F=[np.array(i) for i in(b,k,f)]
P=105;n=L//P;nO=n//2;nI=n-nO;SK=.355;SF=.515;SI=.497;dk=round(SK*L);dp=dk+round(SF*nO*P);dy=dp+round(SI*nI*P);W,H=1280+2*L,752+dy
yy,xx=np.mgrid[0:752,0:1280]
# 관람석 옆면 바깥 조각(뒤·앞 그림에 없는 곳)
F[...,3]=np.where((np.minimum(xx,1279-xx)>76)&(np.minimum(xx,1279-xx)<178)&(yy<472+(np.minimum(xx,1279-xx)-75)*.52),0,F[...,3])
side=np.minimum(xx,1279-xx)<np.where(yy<350,195,195-(yy-350)*.3)
ka,fa=K[...,3]>128,F[...,3]>128
steps=(xx>538)&(xx<744)&(yy>655)
E=B.copy();E[...,3]=np.where(side&((np.minimum(xx,1279-xx)<100)|(yy>462)&(np.minimum(xx,1279-xx)<158))&~ka&~fa,B[...,3],0)
S=B.copy();S[...,3]=np.where(steps,B[...,3],0)
fl=(B[...,3]>200)&~nd.binary_dilation(ka,iterations=2)&~nd.binary_dilation(fa,iterations=5)&~side&~steps
rr=np.hypot((xx-640)/358,(yy-440)/178);sand=fl&(rr>1.05);sand=nd.binary_erosion(sand,iterations=2)
G=B.astype(float);todo=~nd.binary_erosion(fl,iterations=6);wt=nd.gaussian_filter((~todo).astype(float),2.5)[...,None]
idx=nd.distance_transform_edt(~fl,return_distances=False,return_indices=True);N=B[idx[0],idx[1]].astype(float);left=todo.copy()
rng=np.random.RandomState(4);cy,cx=np.nonzero(sand)
for y0 in range(0,752,26):
 for x0 in range(0,1280,34):
  sl=(slice(max(0,y0-8),y0+34),slice(max(0,x0-8),x0+42))
  if not todo[sl].any():continue
  h,w=todo[sl].shape;best=None
  for q in rng.randint(0,len(cy),60):
   a,c=cy[q],cx[q]
   if a+h<752 and c+w<1280:
    g=sand[a:a+h,c:c+w].mean()
    if best is None or g>best[0]:best=(g,a,c)
  g,a,c=best;w1=np.minimum(np.minimum(np.arange(h)+1,h-np.arange(h))[:,None],np.minimum(np.arange(w)+1,w-np.arange(w))[None])/8.;w1=np.clip(w1,0,1)*sand[a:a+h,c:c+w]
  w1=(nd.gaussian_filter(w1,1.2)*sand[a:a+h,c:c+w])[...,None]
  N[sl]=N[sl]*(1-w1)+B[a:a+h,c:c+w]*w1
keep=nd.gaussian_filter(nd.binary_erosion(fl,iterations=5).astype(float),2)[...,None];G=np.clip(G*keep+N*(1-keep),0,255).astype(np.uint8);G[...,3]=255
s=1+L/470
def put(D,A,x0,x1,dx,dyy):
 i=Image.fromarray(A[:,x0:x1]);D.alpha_composite(i.crop((0,0,x1-x0,min(752,H-dyy))),(x0+dx,dyy))
def ends(A,x):
 a=A[:,x-3:x+4,3]>128;t=[(np.argmax(c),751-np.argmax(c[::-1])) for c in a.T if c.any()];return np.median([q[0] for q in t]),np.median([q[1] for q in t])
def strip(A,x0,rise,left):# x0부터 P폭 조각. 이웃 조각과 위아래 끝이 맞게 조금씩 밀어 이음새 단차를 없앰. rise: 이웃 틀과의 높이 차
 (t0,b0),(t1,b1)=ends(A,x0),ends(A,x0+P)
 if left:dt,db,ta,ba=t1-t0-rise,b1-b0-rise,t0,b0 # 왼쪽 끝을 앞 조각의 끝(x0+P)에
 else:dt,db,ta,ba=t0-t1+rise,b0-b1+rise,t1,b1
 print('  seam',dt,db);S=A[:,x0:x0+P].astype(float);S[...,:3]*=S[...,3:]/255;D=np.zeros_like(S);y=np.arange(752.)
 for i in range(P):
  w=1-i/P if left else i/P;tt,bb=(t0+(t1-t0)*i/P),(b0+(b1-b0)*i/P)
  src=y-w*(dt+(db-dt)*np.clip((y-tt)/(bb-tt),0,1))
  for c in range(4):D[:,i,c]=np.interp(src,y,S[:,i,c])
 D[...,:3]=np.where(D[...,3:]>1,D[...,:3]*255/np.maximum(D[...,3:],1),0);return np.clip(D+.5,0,255).astype(np.uint8)
def putS(D,St,dx,dyy):
 i=Image.fromarray(St).crop((0,0,P,min(752,H-dyy)));D.alpha_composite(i,(dx,dyy))
def flip(A):return A[:,::-1].copy()
def half(C,cuts):# 왼쪽 절반만 그린 두 장(뒤, 앞)을 돌려줌
 ck,co,ci=cuts;KK,FF,EE=C;FT=FF.copy();FT[...,3]=np.where(yy<470+(xx-75)*.52,0,FF[...,3])
 kl,fr,ex=[Image.new('RGBA',(W,H)) for _ in range(3)]
 put(ex,EE,0,200,0,dk)
 put(kl,KK,ck-P,640,L,0)
 # 사이 채우기: 붙박이 가운데(ck-P부터 그대로) 왼쪽으로 n장
 for j in range(1,n+1):putS(kl,strip(KK,ck-P,-round(SK*P),False),L-j*P+ck-P,round(SK*j*P))
 put(kl,KK,0,ck-P,0,dk)
 put(fr,FF,0,co,0,dk)
 for j in range(1,nO+1):putS(fr,strip(FT,co-P,round(SF*P),True),co+(j-1)*P,dk+round(SF*j*P))
 put(fr,FF,co,ci,nO*P,dp)
 for j in range(1,nI+1):putS(fr,strip(FF,ci-P,round(SI*P),True),ci+(nO+j-1)*P,dp+round(SI*j*P))
 put(fr,FF,ci,640,L,dy)
 return kl,fr,ex
l=half((K,F,E),(445,175,378));r=[i.transpose(Image.FLIP_LEFT_RIGHT) for i in half((flip(K),flip(F),flip(E)),(445,187,394))]
def join(a,c):o=Image.new('RGBA',(W,H));o.alpha_composite(a.crop((0,0,W//2,H)));o.alpha_composite(c.crop((W//2,0,W,H)),(W//2,0));return o
k2,f2,e2=[join(a,c) for a,c in zip(l,r)]
# 바닥: 무늬 가운데를 맞춰 키우고 선명하게
g=Image.fromarray(G).convert('RGB');sx=(468+L)/468;sy=(415+dy)/415
g=g.resize((round(1280*sx),round(752*sy)),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.6,70,2));ox=round(640*sx-W/2);oy=round(240*sy-240)
g=g.crop((ox,oy,ox+W,oy+H))
from PIL import ImageDraw
m=Image.new('L',(W,H));c=W//2
hp=[(600,222),(430,262),(165,355),(110,495)];out=[(600+L,222),(430+L,262),(165,355+dk),(110,495+dk),(150+0,520+dk),(222+nO*P,590+dp),(400+L,690+dy),(545+L,690+dy)]
ImageDraw.Draw(m).polygon(out+[(W-x,y) for x,y in out[::-1]],fill=255)
o=Image.new('RGBA',(W,H));o.paste(g,(0,0),m)
st=Image.new('RGBA',(W,H));put(st,S,0,1280,L,dy)
for q in(st,e2,k2,f2):o.alpha_composite(q)
nn=Image.open(R+'arena_n.webp').convert('RGBA').resize((W//2,H//2),Image.LANCZOS)
al=np.array(nn);al[...,3]=np.minimum(al[...,3],np.array(o.resize((W//2,H//2)))[...,3]);nn=Image.fromarray(al)
for c,i in zip('bkfn',(o,k2,f2,nn)):i.save(f'{O}arena2_{c}.webp',quality=92,method=4)
print('L',L,'k',dk,'p',dp,'o',nO*P,'y',dy)
