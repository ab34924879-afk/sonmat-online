"""견습 모험가의 활 그림 (남녀 8방향). 승인된 요정 활 그림의 자세에 견습의 머리와 옷 색을 맞춘다. 기존 시트는 읽기만 한다.
  python3 tools/build_squire_bow.py   → art/characters/squire_{m,f}_bow_*.webp"""
import numpy as np,sys,os
from PIL import Image
from scipy.ndimage import label,binary_dilation,binary_opening,binary_erosion,gaussian_filter,distance_transform_edt
A='/home/user/sonmat-online/art/characters/';C=300
def rd(n):return np.asarray(Image.open(A+n).convert('RGBA')).astype(np.float32)
def cell(a,r,k):return a[r*C:r*C+C,k*C:k*C+C].copy()
def hsv(c):
    x=c[...,:3]/255;mx=x.max(-1);mn=x.min(-1);d=mx-mn+1e-6;R,G,B=x[...,0],x[...,1],x[...,2]
    h=np.where(mx==R,((G-B)/d)%6,np.where(mx==G,(B-R)/d+2,(R-G)/d+4))*60;return h,d/(mx+1e-6)*(mx>0),mx
def mask_green(c):
    h,s,v=hsv(c);return (c[...,3]>60)&(h>52)&(h<150)&(s>.14)
def comp(m,seed):
    L,n=label(m,np.ones((3,3)));ids=set(np.unique(L[seed&m]))-{0};return np.isin(L,list(ids))
yy,xx=np.mgrid[0:C,0:C]
def sq_head(g,r):
    """견습의 머리: 후드 위 얼굴과 머리카락, 여자는 묶은 머리까지"""
    c=cell(SQI[g],r,0);a=c[...,3]>40;h,s,v=hsv(c);top=np.nonzero(a.any(1))[0][0];gr=mask_green(c)
    cx=int(np.median(xx[(yy<top+22)&a]));m=a&~gr&(yy<top+CH[g][r])&(abs(xx-cx)<NK(yy-top,g,r))
    if g=='f':
        hair=a&~gr&((h<32)|(h>330))&(s>.2)&(s<.62)&(v<.62)
        face=(abs(xx-cx)<60)&(yy<top+31);m=a&~gr&(yy<top+31)|a&~gr&(yy>=top+31)&(yy<top+CH[g][r])&(xx>=FC[r][0])&(xx<=FC[r][1])
        tail=comp(hair&(yy<top+66),(yy<top+24)&a);nk=(yy>=top+31)&(xx>FN[r][0])&(xx<FN[r][1]);m|=tail&~nk
    m=comp(m,(yy<top+14)&a);m=binary_opening(m,np.ones((2,2)))|(m&(yy<top+20))
    o=c.copy();o[~m]=0;return o,top,cx
# 여자: 목과 옷이 있는 가로 범위는 묶은 머리로 보지 않는다 (줄마다)
CH={'m':[41,41,40,37,33,37,40,41],'f':[45,45,44,40,31,40,44,45]}
NK=lambda dy,g,r:np.where(dy<31,24,13)
FC={0:(143,160),1:(124,146),2:(118,140),3:(118,136),4:(0,0),5:(160,176),6:(155,176),7:(158,178)}   # 여자 턱과 목
FN={0:(132,176),1:(118,160),2:(110,152),3:(100,128),4:(0,0),5:(172,200),6:(142,190),7:(148,196)}
SQI={g:rd(f'squire_{g}_idle6_claude.webp') for g in 'mf'}

def elf_head(g,r):
    """요정 idle 첫 장면의 머리 마스크"""
    c=cell(EL[g]['idle6'],r,0);a=c[...,3]>40;h,s,v=hsv(c);top=np.nonzero((a&(abs(xx-(EC[g][r]))<14)).any(1))[0][0];cx=EC[g][r]
    m=a&(abs(xx-cx)<25)&(yy<top+30);gr=mask_green(c)
    if g=='m':m&=(h>15)&(h<56)&~gr&(abs(xx-cx)<(20 if r in(1,7) else 25))|(yy<top+14)&(abs(xx-cx)<15)
    lo=a&~gr&(yy>=top+28)&(yy<top+36)&(abs(xx-cx)<11)&(v>.45);m=comp(m|lo,(yy<top+12)&a&(abs(xx-cx)<14))
    return c,m,top,cx
EC={'m':[151,144,141,143,147,146,156,160],'f':[151,146,142,142,146,146,157,160]}
EL={g:{n:rd(f'elf_{g}_{n}_claude.webp') for n in('idle6','walk8','attack8','hit2','die5')} for g in 'mf'}
def roll(a,dx,dy):
    o=np.zeros_like(a);x0,x1=max(0,dx),min(C,C+dx);y0,y1=max(0,dy),min(C,C+dy);o[y0:y1,x0:x1]=a[y0-dy:y1-dy,x0-dx:x1-dx];return o
def gray(c):return c[...,:3].mean(-1)*(c[...,3]/255)
def find(c,ref,m,pre,R=26):
    """머리가 이 장면에서 얼마나 옮겨졌는지"""
    ys,xs=np.nonzero(m);t=ref[ys,xs,:3];A=c[...,3];best=None
    for dy in range(pre[1]-R,pre[1]+R+1):
        for dx in range(pre[0]-R,pre[0]+R+1):
            Y,X=ys+dy,xs+dx
            if Y.min()<0 or Y.max()>=C or X.min()<0 or X.max()>=C:continue
            d=np.minimum(np.abs(c[Y,X,:3]-t).mean(1)+(A[Y,X]<128)*120,90).mean()+.02*(abs(dx-pre[0])+abs(dy-pre[1]))
            if best is None or d<best[0]:best=(d,dx,dy)
    return best
def paint(c,g):
    """옷 색을 견습 쪽으로: 밝은 풀빛은 견습 망토의 어두운 올리브색, 금장식은 망토 밑단의 가죽색"""
    h,s,v=hsv(c);o=c.copy();L=c[...,:3].mean(-1)
    gr=(h>=50)&(h<150)&(s>.12);gold=(h>28)&(h<54)&(s>.42)&(v>.3)
    den=gaussian_filter((gr|gold).astype(np.float32),4);far=distance_transform_edt(c[...,3]>60);emb=gold&(den>.55)&(far>5)&(yy>150);gold&=~emb;gr|=emb
    ol=np.stack([L*.90,L*.89,L*.71],-1)*.94;tan=np.where((den>.5)[...,None],np.stack([L*1.10,L*.93,L*.72],-1)*.80,np.stack([L*1.10,L*.86,L*.64],-1)*.80)
    wg=gaussian_filter(gr.astype(np.float32),.6)[...,None];wt=gaussian_filter(gold.astype(np.float32),.6)[...,None]
    o[...,:3]=o[...,:3]*(1-wg)+ol*wg;o[...,:3]=o[...,:3]*(1-wt)+tan*wt;return o
def thick(m):
    """머리카락 덩어리만: 활처럼 가는 것은 뺀다"""
    return m&binary_dilation(binary_opening(m,np.ones((8,8))),np.ones((3,3)),iterations=5)
def hairf(c,cx):
    h,s,v=hsv(c);p=(c[...,3]>30)&(h>21)&(h<44)&(s>.14)&(s<.47)&(v>.42)&(abs(xx-cx)<46)&(yy<200)
    p=binary_opening(p,np.ones((2,2)));L,n=label(binary_dilation(p,np.ones((3,3))))
    if n:
        sz=np.bincount(L.ravel());sz[0]=0;up=np.array([0]+[np.nonzero((L==i).any(1))[0][0] for i in range(1,n+1)]);p&=np.isin(L,np.nonzero((sz>60)&(up<134))[0])
    q=binary_dilation(p,np.ones((3,3)),iterations=2)&(h>18)&(h<50)&(s<.55)&(c[...,3]>30);q=thick(q);return gaussian_filter(q.astype(np.float32),.7)
def build(g,r,c,pre,ref,m,H,off,MT=None):
    q,dx,dy=find(c,ref,m,pre);M=roll(m,dx,dy);R=roll(ref,dx,dy)
    fg=M&(np.abs(c[...,:3]-R[...,:3]).max(-1)>62);fg=binary_opening(fg,np.ones((3,3)));fg=binary_dilation(fg,np.ones((3,3)))&M
    out=binary_dilation(c[...,3]>60,np.ones((1,1)))&~M;L,n=label(fg|out&binary_dilation(M,np.ones((3,3)),iterations=2));ok=np.unique(L[out&(L>0)]);fg&=np.isin(L,ok);L,n=label(fg,np.ones((3,3)));sz=np.bincount(L.ravel());fg&=sz[L]>30
    o=paint(c,g)
    if g=='f':
        w=hairf(c,EC[g][r]+dx)[...,None];L=c[...,:3].mean(-1);br=np.stack([L*.80,L*.605,L*.50],-1)*.86;o[...,:3]=o[...,:3]*(1-w)+br*w
    if MT is not None:
        T=roll(MT,off[0]+dx,off[1]+dy);gm=mask_green(c)&(c[...,3]>60);zone=binary_dilation(T[...,3]>60,np.ones((3,3)),iterations=7)
        gm=binary_dilation(binary_dilation(gm,np.ones((3,3)),iterations=1),np.ones((1,1)))
        hh,ss,vv=hsv(c);arm=(c[...,3]>60)&~mask_green(c)&(((hh<50)|(hh>330))&(vv>.16));arm=binary_opening(arm,np.ones((3,3)))
        show=(T[...,3]>60)&(~arm|(c[...,3]<60));ta=(T[...,3:]/255)*show[...,None];b0=o[...,3:]/255;ba=ta+b0*(1-ta)
        o=np.concatenate([(T[...,:3]*ta+o[...,:3]*b0*(1-ta))/np.maximum(ba,1e-4),ba*255],-1)
        leaf=mask_green(c)&zone&(T[...,3]<60)&(yy<np.nonzero((T[...,3]>60).any(1))[0][-1]+4)&~binary_dilation(M,np.ones((3,3)))
        edge=distance_transform_edt(c[...,3]>60)<9;o[leaf&edge&~binary_dilation(arm,np.ones((3,3))),3]=0
    P=roll(H,off[0]+dx,off[1]+dy);pa=P[...,3:]/255*(~fg)[...,None]
    top=np.nonzero(M.any(1))[0][0]
    rest=M&~fg&(P[...,3]<128)
    e=o.copy();hh,ss,vv=hsv(c);below=rest&(yy>top+27);keep=below&(g=='f')&(hairf(c,EC[g][r]+dx)>.4);below&=~keep;e[rest&~below,3]=0
    if below.any():
        gm=mask_green(c)&~M
        if gm.any():
            i=distance_transform_edt(~gm,return_distances=False,return_indices=True);e[below,:3]=gaussian_filter(o[i[0],i[1]][...,:3],(1.2,1.2,0))[below]*.72
    rim=binary_dilation(M,np.ones((3,3)))&~M&(yy<top+24)&(c[...,3]<200);e[rim&~fg,3]=0
    a0=e[...,3:]/255;a=pa+a0*(1-pa);rgb=(P[...,:3]*pa+e[...,:3]*a0*(1-pa))/np.maximum(a,1e-4)
    return np.concatenate([rgb,a*255],-1),(dx,dy),q
def mantle(g,r):
    """견습의 어깨 망토(후드 포함)"""
    c=cell(SQI[g],r,0);h,s,v=hsv(c);top=np.nonzero((c[...,3]>40).any(1))[0][0];a=c[...,3]>40
    tan=a&(h>24)&(h<52)&(s>.2)&(v>.35)&(yy>top+36);m=a&(mask_green(c)|tan|((s<.5)&(h>40)&(h<150)))&(yy>top+24)&(yy<top+MB[r]);m=comp(binary_opening(m,np.ones((2,2))),(yy<top+48)&mask_green(c))
    m=binary_dilation(m,np.ones((3,3)))&a&(yy<top+MB[r]);m=~binary_dilation(~m,np.ones((1,1)));L,n=label(~m);sz=np.bincount(L.ravel());m|=(sz[L]<40)&a
    o=c.copy();o[~m]=0;return o
MB=[62,62,62,66,70,66,62,62]
def setup(g,r):
    ref,m,top,cx=elf_head(g,r);H,t2,c2=sq_head(g,r);ox=OFF[g][r][0];oy=OFF[g][r][1];return ref,m,H,(ox,oy),None
OFF={'m':[(0,1),(1,0),(1,0),(3,0),(0,1),(0,0),(-2,0),(-2,1)],'f':[(0,-6),(0,-6),(-2,-6),(-1,-5),(1,-4),(0,-5),(2,-5),(2,-6)]}
AX=[114,113,113,110,107,102,110,117]
def hairm(c):
    """남자 요정의 금발 자리 (쓰러지는 장면)"""
    h,s,v=hsv(c);a=c[...,3]>30;p=a&(h>24)&(h<48)&(s>.25)&(s<.72)&(v>.4);p=binary_opening(p,np.ones((2,2)));L,n=label(binary_dilation(p,np.ones((3,3)),iterations=2))
    if not n:return np.zeros(a.shape,np.float32)
    core=binary_erosion(p,np.ones((3,3)));sz=np.bincount((L*core).ravel(),minlength=n+1);sz[0]=0;ok=np.nonzero(sz>.25*sz.max())[0];b=L==min(ok,key=lambda i:np.nonzero((L==i)&p)[0].mean()-sz[i]*.1);return gaussian_filter(thick(b&a&(h>18)&(h<52)&(s>.2)).astype(np.float32),.7)
def skin(c):
    """살빛. 뾰족한 귀(얼굴 옆의 작은 살빛 조각)는 빼서 머리카락으로 덮는다"""
    b=c.copy();w=gaussian_filter(c[...,3],1.2)+1e-3
    for i in range(3):b[...,i]=gaussian_filter(c[...,i]*c[...,3],1.2)/w
    h,s,v=hsv(b);k=((h<24.5)|(h>345))&(s<.46)&(v>.55)&(c[...,3]>60);k=binary_opening(k,np.ones((2,2)));L,n=label(k,np.ones((3,3)))
    if n>1:
        top=np.nonzero((c[...,3]>60).any(1))[0][0];up=k&(yy<top+44);sz=np.bincount((L*up).ravel(),minlength=n+1);sz[0]=0;f=L==sz.argmax();cy,cx=[q.mean() for q in np.nonzero(f)]
        for i in range(1,n+1):
            q=L==i
            if i!=sz.argmax() and 6<sz[i]<90 and abs(np.nonzero(q)[1].mean()-cx)<26 and abs(np.nonzero(q)[0].mean()-cy)<16:k&=~q
    return k
def hairlow(c):
    """여자 요정의 긴 금발 자리 (쓰러지는 장면, 머리가 낮다)"""
    h,s,v=hsv(c);p=(c[...,3]>30)&(h>21)&(h<46)&(s>.12)&(s<.5)&(v>.4);p=binary_opening(p,np.ones((2,2)));L,n=label(binary_dilation(p,np.ones((3,3)),iterations=2))
    if not n:return np.zeros(p.shape,np.float32)
    sz=np.bincount((L*p).ravel());sz[0]=0;b=L==sz.argmax();return gaussian_filter((thick(b&(c[...,3]>30)&((h<52)|(h>340))&(s<.58)&(v>.3))&~skin(c)).astype(np.float32),.7)
def fallen(g,r,c):
    o=paint(c,g);w=(hairm(c) if g=='m' else hairlow(c))[...,None];L=c[...,:3].mean(-1)
    br=np.stack([L*.52,L*.44,L*.38],-1) if g=='m' else np.stack([L*.80,L*.605,L*.50],-1)*.86;o[...,:3]=o[...,:3]*(1-w)+br*w;return o
def clean(x):
    """부스러기를 지우고, 밝기 폭을 승인된 견습 그림과 맞춘다 (흰 셔츠가 없어 어둡게 보이던 것)"""
    l=x[...,:3].mean(-1,keepdims=True);x=x.copy();x[...,:3]*=1.08+.13*np.clip(l/150,0,1);x=x.clip(0,255);x[x[...,3]<14]=0;L,n=label(x[...,3]>0,np.ones((3,3)))
    if n>1:z=np.bincount(L.ravel());z[0]=0;x[~np.isin(L,np.nonzero(z>max(40,.004*z.max()))[0])]=0
    return x
def row(a):
    g,n,r=a;N=EL[g][n].shape[1]//C;ref,m,H,off,MT=setup(g,r);out=[];Q=[]
    for k in range(N):
        c=cell(EL[g][n],r,k)
        if n=='die5' and k>0:x=fallen(g,r,c);Q.append(0)
        else:x,d,q=build(g,r,c,(0,24 if n=='hit2' else 0),ref,m,H,off,MT);Q.append((round(float(q)),*d))
        if n in('hit2','die5') and (k==0 or n=='hit2'):
            if q>(30 if g=='m' else 43):x=fallen(g,r,c)   # 고개를 너무 숙이거나 젖힌 장면은 요정 머리 모양 그대로 머리색만 바꾼다
            elif g=='m':hh,ss,vv=hsv(x);w=(hairm(c)*((hh>24)&(hh<52)&(ss>.3)&(vv>.4)))[...,None];l=x[...,:3].mean(-1);x[...,:3]=x[...,:3]*(1-w)+np.stack([l*.52,l*.44,l*.38],-1)*w
        out.append(clean(x))
    return a,out,Q
if __name__=='__main__':
    from multiprocessing import Pool
    jobs=[(g,n,r) for g in 'mf' for n in EL[g] for r in range(8) if r!=1];S={}
    with Pool(4) as p:
        for (g,n,r),o,Q in p.imap_unordered(row,jobs):S[g,n,r]=o;print(g,n,r,Q,flush=True)
    for g in 'mf':
        for n in EL[g]:
            N=len(S[g,n,0]);s=np.zeros((8*C,N*C,4),np.uint8)
            for r in range(8):
                for k in range(N):   # 남서쪽은 남동쪽 그림을 발 기준으로 뒤집어 쓴다: 활이 서 있을 때와 쏠 때 같은 손에 있다
                    x=S[g,n,r][k] if r!=1 else roll(S[g,n,7][k][:,::-1],AX[1]+39-(C-1-(AX[7]+39)),0)
                    s[r*C:r*C+C,k*C:k*C+C]=x.round()
            Image.fromarray(s).save(f'{A}squire_{g}_bow_{n}.webp',quality=90,method=6,alpha_quality=95)
