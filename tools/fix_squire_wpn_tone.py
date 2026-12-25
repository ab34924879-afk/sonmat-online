"""견습 활과 지팡이: 같은 방향인데 동작이 바뀔 때 몸 밝기와 색이 달라지던 것을 맞춘다. 남자 지팡이 공격의 발 높이도 서 있는 그림과 맞춘다.
지팡이는 승인된 견습(한손검) 같은 동작 같은 방향의 색에, 활은 같은 방향의 대기, 걷기, 공격 평균 색에 맞춘다. 모양과 투명도는 그대로다.
  python3 tools/fix_squire_wpn_tone.py IN_DIR OUT_DIR   (IN_DIR 은 고치기 전 시트)"""
import sys
import numpy as np
from PIL import Image
from multiprocessing import Pool
A='art/characters/';C=300;I,O=sys.argv[1:3];L=np.linspace(2,98,25);AN=('idle6','walk8','attack8','hit2','die5')
def rd(p):return np.asarray(Image.open(p).convert('RGBA'))
def body(x):return (x[...,3]>200)&(x[...,2]<=x[...,0]+4)   # 푸른 수정과 은빛 칼날은 빼고 잰다
def curve(x):m=body(x);return [np.percentile(x[m][:,i],L) for i in range(3)]
def one(j):
    g,w=j;S={n:rd(f'{I}/squire_{g}_{w}_{n}.webp').copy() for n in AN};row=lambda s,r:s[r*C:r*C+C].astype(np.float32)
    for r in range(8):
        cu={n:curve(row(S[n],r)) for n in AN}
        if w=='bow':ref=[np.mean([cu[n][i] for n in AN[:3]],0) for i in range(3)];T={n:ref for n in AN}
        else:T={n:curve(row(rd(f'{A}squire_{g}_{n}_claude.webp'),r)) for n in AN}
        for n in AN:
            a=row(S[n],r);out=a.copy()
            for i in range(3):
                q=np.interp(a[...,i],cu[n][i],T[n][i]);hi=a[...,i]>cu[n][i][-1];q[hi]=(T[n][i][-1]+(a[...,i]-cu[n][i][-1])*(255-T[n][i][-1])/max(1,255-cu[n][i][-1]))[hi]
                lo=a[...,i]<cu[n][i][0];q[lo]=(a[...,i]*T[n][i][0]/max(1,cu[n][i][0]))[lo];out[...,i]=q
            k=.6 if w=='bow' and n in('hit2','die5') else 1
            blue=np.clip((a[...,2]-a[...,0]-2)/14,0,1)[...,None];out[...,:3]=(out[...,:3]*k+a[...,:3]*(1-k))*(1-blue)+a[...,:3]*blue
            if w=='staff' and g=='m' and n=='attack8':
                f=lambda s:np.nonzero((s[r*C:r*C+C,:C,3]>90).sum(1)>4)[0][-1];d=f(S['idle6'])-f(S[n])
                if 0<d<9:out=np.concatenate([np.zeros_like(out[:d]),out[:-d]])
            S[n][r*C:r*C+C]=out.clip(0,255).round()
    for n in AN:Image.fromarray(S[n]).save(f'{O}/squire_{g}_{w}_{n}.webp',quality=90,method=6,alpha_quality=95)
if __name__=='__main__':
    with Pool(4) as p:p.map(one,[(g,w) for g in 'mf' for w in('bow','staff')])
