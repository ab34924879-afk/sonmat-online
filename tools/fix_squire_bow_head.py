"""견습 활의 피격·쓰러짐 머리(남녀): 활 쪽에 남아 있던 요정의 머리띠, 뾰족한 귀, 긴 생머리와 얼굴을 승인된 견습의 머리(같은 장면)로 바꾼다.
활, 옷, 몸, 발 위치는 그대로다. 승인된 시트는 읽기만 한다.
  python3 tools/fix_squire_bow_head.py OUT_DIR"""
import sys,os
import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation as dil,binary_opening,binary_closing,label,gaussian_filter,distance_transform_edt as edt
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import build_squire_bow as B
C=300;SQ={g:{n:B.rd(f'squire_{g}_{n}_claude.webp') for n in('hit2','die5')} for g in 'mf'}
F=[('hit2',0),('hit2',1),('die5',1),('die5',2),('die5',3),('die5',4)]
# 줄(방향)마다 장면 여섯의 머리 가운데: (활 그림 x,y, 견습 그림 x,y)
P={0:[(149,113,152,116),(155,127,156,129),(150,112,154,122),(140,152,153,156),(129,180,124,185),(91,240,100,236)],
 2:[(154,113,149,119),(135,121,132,130),(119,108,110,109),(97,137,97,142),(90,181,90,189),(83,239,89,247)],
 3:[(161,113,151,113),(136,121,138,119),(119,105,119,109),(99,140,97,133),(102,175,90,179),(77,225,75,228)],
 4:[(148,112,147,113),(155,117,162,123),(133,101,147,106),(127,131,141,139),(109,181,115,174),(103,233,102,210)],
 5:[(128,111,147,111),(156,122,162,121),(154,103,158,107),(162,142,163,138),(180,178,186,177),(196,219,202,230)],
 6:[(140,112,149,117),(160,119,171,125),(166,101,168,110),(176,130,176,143),(209,179,209,185),(220,243,218,247)],
 7:[(149,112,153,117),(166,123,174,131),(158,102,174,112),(169,144,176,139),(206,182,208,172),(226,234,218,238)]}
# 남자: 자동으로 찾은 자리가 틀리는 장면 (활 그림 x,y, 견습 그림 x,y, 견습 그림의 줄과 장면)
PM={(0,'die5',4):(95,240,106,245,0,4),(4,'die5',4):(98,213,None,None,4,2),(7,'die5',4):(110,245,106,245,0,4),(7,'hit2',0):(150,112,145,112,7,0)}
NEAR={(2,'hit2',1):9,(5,'hit2',1):17,(5,'die5',3):13,(6,'hit2',1):12,(6,'die5',2):15,(6,'die5',3):9}   # 남자: 활이 얼굴 바로 옆에 있는 장면과 그 거리
yy,xx=np.mgrid[0:C,0:C]
def center(g,c,elf):
    """남자 머리 가운데를 머리카락 덩어리로 찾는다"""
    h,s,v=B.hsv(c);a=c[...,3]>60
    if elf:m=B.hairm(c)>.4
    else:
        m=binary_opening(a&~B.mask_green(c)&((h<34)|(h>325))&(s>.12)&(s<.62)&(v<.5),np.ones((3,3)));L,n=label(m);ys=np.nonzero(a.sum(1)>6)[0][0];best=[(np.nonzero(L==i)[0].min(),-(L==i).sum(),i) for i in range(1,n+1) if (L==i).sum()>90];m=L==min(best)[2];m&=yy<np.nonzero(m)[0].min()+26
    Y,X=np.nonzero(m);return float(np.median(X)),float(np.median(Y))
def hair_of(c,x,y,low,g):
    """견습 그림에서 머리와 묶은 머리만. 검, 손, 옷은 뺀다"""
    h,s,v=B.hsv(c);a=c[...,3]>40;gr=B.mask_green(c)|((h>32)&(h<60)&(s>.3)&(v>.35)&(np.hypot(xx-x,yy-y)>17))
    d=np.hypot(xx-x,(yy-y)*1.0);hair=a&~gr&((h<29)|(h>330))&(s>.2)&(s<.64)&(v<.66)
    hair=binary_opening(hair,np.ones((2,2)))&(yy<y+(24 if low else 46))&(d<(74 if g=='f' else 26))
    face=a&~gr&(d<18);m=face|hair;L,n=label(m,np.ones((3,3)));m=L==L[int(y),int(x)] if L[int(y),int(x)] else m
    return m
def dye(g,r,n,k,c,x,y):
    """옷 색은 예전과 같고, 머리색은 머리카락이 닿는 높이까지만 입힌다 (치마와 망토 끝 금장식이 갈색으로 물들던 것)"""
    o=B.paint(c,g);w=B.hairlow(c) if g=='f' else B.hairm(c)
    if g=='m':w=w*(np.hypot(xx-x,yy-y)<30);L=c[...,:3].mean(-1);w=w[...,None];o[...,:3]=o[...,:3]*(1-w)+np.stack([L*.52,L*.44,L*.38],-1)*w;return B.clean(o)
    if k<3:
        w=w*np.clip((y+96-yy)/34,0,1)
        if r==0:w=w*np.where((xx>x-15)&(xx<x+48),np.clip((y+50-yy)/5,0,1),1)
    L=c[...,:3].mean(-1);w=w[...,None];o[...,:3]=o[...,:3]*(1-w)+np.stack([L*.80,L*.605,L*.50],-1)*.86*w;return B.clean(o)
def one(g,r,n,k,p,sr=None,sk=None):
    src=B.cell(B.EL[g][n],r,k);x,y,u,w=p;o=dye(g,r,n,k,src,x,y);q=B.cell(SQ[g][n],r if sr is None else sr,k if sk is None else sk)
    m=hair_of(q,u,w,k==4,g)
    hd=q.copy();soft=np.minimum(gaussian_filter(m.astype(np.float32),.6)*1.7,1)*(dil(m,np.ones((3,3))));hd[...,3]*=soft;hd=B.roll(hd,x-u,y-w)
    h,s,v=B.hsv(src);d=np.hypot(xx-x,yy-y);gr=B.mask_green(src);a=o[...,3]>20
    hr=(B.hairlow(src) if g=='f' else B.hairm(src))>.3;side=1 if r in(0,5,6,7) else -1   # 활이 있는 쪽
    # 귀: 얼굴에 붙어 있고 머리에서 멀리 뻗지 않는 작은 살빛 조각 (활과 손은 더 멀리 이어진다)
    skin=binary_opening(((h<30)|(h>340))&(s<.5)&(v>.5)&a&(d>12)&(yy<y+13),np.ones((2,2)));L,n_=label(skin,np.ones((3,3)));ear=np.zeros((C,C),bool)
    for i in range(1,n_+1):
        t=L==i
        if t.sum()<130 and d[t].min()<20 and d[t].max()<28.5:ear|=t
    ear=dil(ear,np.ones((3,3)),iterations=2)&(d<29)&~gr
    if g=='f' and n=='hit2' and k==1 and r in(0,2):ear&=(xx-x)*side<20   # 이 두 장면은 귀 바로 옆에 활이 있다
    lim=NEAR.get((r,n,k),99) if g=='m' else 99;far=(xx-x)*side>lim;ear&=~far
    # 활과 활 쥔 팔은 새 머리카락보다 앞에 둔다
    keep=a&~ear&(~hr|(n=='hit2')&(k==1)&(r in(0,2))&(yy<y+12))&((xx-x)*side>19)&(o[...,3]>90);keep=dil(binary_opening(keep,np.ones((2,2))),np.ones((3,3)))&a&~ear&(~hr|((xx-x)*side>19));hd[keep,3]=0
    if g=='f' and n=='hit2' and k==1 and r in(0,2):
        tip=a&((xx-x)*side>(15 if r==0 else 10))&(d>(17 if r==0 else 16))&(yy<y-(0 if r==0 else 6))&~gr;keep|=tip;hd[tip,3]=0
    if lim<99:keep|=a&far&(d>12);hd[a&far&(d>12),3]=0
    cov=hd[...,3]>128
    if k==4:
        body=1 if r in(0,2,3,4) else -1;kill=a&~gr&~keep&(((d<21)&((xx-x)*body<4))|ear|((d<20)&~hr&(yy<y)))
    else:kill=a&~keep&((d<18)|ear|((d<27)&(yy<y+8)&hr&((xx-x)*side<20)))&~(hr&(yy>y+8))
    kill=dil(kill,np.ones((3,3)))&a&~keep&~((d>19)&gr)&~(hr&(yy>y+9)&(k<4))
    if (r,n,k)==(3,'hit2',0):kill|=a&(xx<x-14)&(d<46)&(yy<y+12)&~keep|a&(xx<x-14)&(xx>x-40)&(yy<y+4)   # 얼굴에서 떨어져 뜬 손
    out=o.copy();up=kill&~cov;body=a&~kill
    # 옷 위에 남은 자리는 옆 옷감이나 머리카락으로 메우고, 바깥은 지운다
    near=np.maximum.accumulate(body[:,::-1],1)[:,::-1]&np.maximum.accumulate(body,1)&(np.maximum.accumulate((cov|body)[::-1],0)[::-1]);inside=up&(yy>y+7)&(d<24)&near
    if k==4:inside=up&(d<24)&((xx-x)*(1 if r in(0,2,3,4) else -1)>4)&(yy>y-6)
    out[up&~inside,3]=0
    if inside.any():
        ref=body&~keep&(o[...,3]>200)
        i=edt(~ref,return_distances=False,return_indices=True);out[inside,:3]=gaussian_filter(o[i[0],i[1]][...,:3],(1.2,1.2,0))[inside]*.8;out[inside,3]=255
    al=hd[...,3:]/255;b=out[...,3:]/255;t=al+b*(1-al);z=np.concatenate([(hd[...,:3]*al+out[...,:3]*b*(1-al))/np.maximum(t,1e-4),t*255],-1)
    if k==4 and g=='f':   # 머리와 어깨 사이에 빈틈이 남지 않게
        al=z[...,3]>128;hole=binary_closing(al,np.ones((3,3)),iterations=9)&~al&(d<44)&(yy<y+15)&((xx-x)*(1 if r in(0,2,3,4) else -1)>0)
        i=edt(~(al&(((xx-x)**2+(yy-y)**2)>324)),return_distances=False,return_indices=True);z[hole,:3]=gaussian_filter(z[i[0],i[1]][...,:3],(1.5,1.5,0))[hole]*.82;z[hole,3]=255
    z[z[...,3]<14]=0;L,c=label(z[...,3]>0,np.ones((3,3)))
    if c>1:
        N=np.bincount(L.ravel());N[0]=0;z[~np.isin(L,np.nonzero(N>max(40,.004*N.max()))[0])]=0
    return z
def main(out):
    os.makedirs(out,exist_ok=True)
    for g in 'mf':
        for n in('hit2','die5'):
            s=np.asarray(Image.open(f'{B.A}squire_{g}_bow_{n}.webp').convert('RGBA')).copy()
            for i,(nn,k) in enumerate(F):
                if nn!=n:continue
                for r in P:
                    if g=='f':p=P[r][i]
                    else:
                        a=center(g,B.cell(B.EL[g][n],r,k),1);b=center(g,B.cell(SQ[g][n],r,k),0);dx,dy=FACE[r] if k<3 or n=='hit2' else (0,3);p=tuple(int(round(z)) for z in(a[0]+dx,a[1]+dy,b[0]+dx,b[1]+dy))
                        if (r,n,k)==(2,'die5',2):p=(p[0]+6,p[1]+2)+p[2:]   # 목이 떨어져 보이지 않게
                    e=()
                    if g=='m' and (r,n,k) in PM:
                        t=PM[r,n,k];e=t[4:];p=t[:4]
                        if t[2] is None:b=center(g,B.cell(SQ[g][n],*e),0);p=t[:2]+(int(b[0]),int(b[1]))
                    z=one(g,r,n,k,p,*e);s[r*C:r*C+C,k*C:k*C+C]=z.round()
                    if r==7:s[C:2*C,k*C:k*C+C]=B.roll(z[:,::-1],B.AX[1]+39-(C-1-(B.AX[7]+39)),0).round()
            Image.fromarray(s).save(f'{out}/squire_{g}_bow_{n}.webp',quality=90,method=6,alpha_quality=95)
FACE={0:(0,6),2:(-3,6),3:(-2,4),4:(0,3),5:(2,4),6:(3,6),7:(3,6)}   # 머리카락 가운데에서 얼굴 쪽으로
if __name__=='__main__':main(sys.argv[1])
