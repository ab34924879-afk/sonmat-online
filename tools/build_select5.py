"""캐릭터 선택창 그림(portrait/sel5/)을 만듭니다. python3 tools/build_select5.py <원본 PNG 5장 폴더>
   원본: 01-Background-Landscape, 02-Background-Portrait, 03-Forest-Shadow, 04-Star-Mage, 05-Dawn-Knight (프로젝트 폴더 char-select-natural-v3/원본그림)
   - 새 원화 3종은 크기를 바꾸지 않고 자리만 옮김. 모든 그림이 1200x1680, 두 발 가운데가 x=600, 앞발 바닥이 y=1525
   - 새 원화가 없는 5종은 portrait/img3 을 노을 빛에 맞춰 같은 틀에 넣음 (img3 은 그대로 둠)
   - 해가 뒤에 있으므로 그림자는 발에서 앞쪽으로 눕고, 신발 밑에 짙은 접촉 그림자가 깔림"""
import os,sys
import numpy as np
from PIL import Image,ImageFilter
Image.MAX_IMAGE_PIXELS=None
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');SRC=sys.argv[1];OUT=os.path.join(ROOT,'portrait/sel5');os.makedirs(OUT,exist_ok=True)
W,H,GY=1200,1680,1525
def bl(a,r):return np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)),np.float32)/255
def sh(a,dx,dy):
    b=np.zeros_like(a);h,w=a.shape
    b[max(0,dy):h+min(0,dy),max(0,dx):w+min(0,dx)]=a[max(0,-dy):h+min(0,-dy),max(0,-dx):w+min(0,-dx)];return b
def relight(im):
    im=np.asarray(im,np.float32)/255;c,a=im[...,:3],im[...,3];y=np.linspace(0,1,a.shape[0])[:,None];K=np.array([.3,.59,.11],np.float32);L=c@K
    g=np.clip(1.02-.42*np.clip((y-.12)/.8,0,1),0,1);body=(L[...,None]+(c-L[...,None])*.72)*(.70*np.power(np.clip(L,1e-3,1),.38)*g)[...,None]*np.array([1.03,.94,.93],np.float32)
    body=body*.9+np.array([.115,.085,.095],np.float32)*.1*(1+y[...,None]);lum=body@K;body+=((lum-bl(lum,2))*.6*(a>.98))[...,None]
    s=bl(a,1.2);rim=np.clip(s-np.minimum.reduce([sh(s,0,5),sh(s,4,3),sh(s,-4,3)]),0,1);f=np.clip(1.1-y*.75,.25,1)
    body+=(rim*f*(.35+.9*L))[...,None]*np.array([1.0,.50,.20],np.float32)*.95
    return Image.fromarray((np.dstack([np.clip(body*1.22,0,1),a])*255+.5).astype(np.uint8))
def bake(im,feet,name):
    """feet=(앞발 x, 앞발 바닥 y, 뒷발 x, 뒷발 바닥 y), 원본 좌표"""
    fx,fy,bx,by=feet;ox,oy=W//2-round((fx+bx)/2),GY-fy
    cv=Image.new('RGBA',(W,H));cv.paste(im,(ox,oy));a=np.asarray(cv)[...,3].astype(np.float32)/255
    if name!='check':assert abs(a.sum()-(np.asarray(im)[...,3]/255.).sum())<50,('잘림',name)
    x=np.arange(W);t=np.clip((x-(fx+ox))/((bx-fx) or 1),-.25,1.25);g=np.round(GY+(by-fy)*t).astype(int)   # 두 발을 잇는 바닥선
    cast=np.zeros((H,W),np.float32)
    for d in range(-6,150):                                          # 앞으로 눕는 그림자
        ys=np.clip(g-np.maximum(d,0)*4,0,H-1);yd=np.clip(g+d,0,H-1);cast[yd,x]=np.maximum(cast[yd,x],a[ys,x]*(1-max(d,0)/150)**1.3)
    yy=np.mgrid[0:H,0:W][0];far=np.clip((yy-g[None,:])/110,0,1);cast=bl(cast,5)*(1-far)+bl(cast,16)*far
    sole=np.zeros_like(a)
    for k in(0,1):                                                   # 신발 밑 접촉 그림자
        cx,cy=((fx+ox,GY),(bx+ox,GY+by-fy))[k];m=a.copy();m[:cy-16]=0;m[cy+4:]=0;m[:,:max(0,cx-95)]=0;m[:,cx+95:]=0;sole=np.maximum(sole,sh(m,0,7))
    sole=np.clip(bl(sole,5)*1.5,0,1);s=1-(1-cast*.62)*(1-sole*.88)
    S=np.zeros((H,W,4),np.uint8);S[...,:3]=(6,4,5);S[...,3]=(s*255).astype(np.uint8);S[-3:,:,3]=0
    o=Image.fromarray(S);o.alpha_composite(cv);o.save(f'{OUT}/{name}.webp',quality=85,alpha_quality=95,method=6)
new={'elf_m':('03-Forest-Shadow',(314,1525,600,1494)),'mage_f':('04-Star-Mage',(306,1525,560,1500)),'knight_m':('05-Dawn-Knight',(424,1525,675,1500))}
for k,(f,ft) in new.items():bake(Image.open(f'{SRC}/{f}.png').convert('RGBA'),ft,k)
Z=1464/1040
for k in('elf_f','knight_f','mage_m','squire_f','squire_m'):
    im=relight(Image.open(f'{ROOT}/portrait/img3/{k}.webp').convert('RGBA'));im=im.resize((round(760*Z),round(1200*Z)),Image.LANCZOS)
    a=np.asarray(im)[...,3]>128;h=a.shape[0];low=[np.nonzero(a[:,x])[0].max() if a[int(h*.93):,x].any() else 0 for x in range(a.shape[1])];low=np.array(low)
    xs=np.nonzero(low)[0];mid=(xs.min()+xs.max())/2;F=[]
    for q in(xs[xs<mid],xs[xs>=mid]):F+=[int(q.mean()),int(low[q].max())]
    if F[3]>F[1]:F=F[2:]+F[:2]
    print(k,F);d=max(F[1],F[3]);bake(im,F,k)
for f,n in(('01-Background-Landscape','bg-wide'),('02-Background-Portrait','bg-tall')):
    im=Image.open(f'{SRC}/{f}.png').convert('RGB');im=im.resize((im.width*3//2,im.height*3//2),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.4,55,2));im.save(f'{OUT}/{n}.webp',quality=82,method=6)
