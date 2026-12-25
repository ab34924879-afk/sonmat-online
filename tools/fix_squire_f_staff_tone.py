"""여자 견습 지팡이의 피격·쓰러짐 북서/북동 두 방향이 다른 방향보다 흐리고 머리색이 바랜 것을, 승인된 견습 그림의 같은 장면 색으로 맞춘다.
모양과 투명도는 그대로, 색만 바꾼다.  python3 tools/fix_squire_f_staff_tone.py IN_DIR OUT_DIR"""
import sys
import numpy as np
from PIL import Image
A='art/characters/';C=300;I,O=sys.argv[1:3]
for n in('hit2','die5'):
    f=f'squire_f_staff_{n}.webp';s=np.asarray(Image.open(f'{I}/{f}').convert('RGBA')).copy();q=np.asarray(Image.open(f'{A}squire_f_{n}_claude.webp').convert('RGBA'))
    for r in(3,5):
        a=s[r*C:r*C+C].astype(np.float32);b=q[r*C:r*C+C].astype(np.float32)
        def body(x):return (x[...,3]>200)&(x[...,2]<=x[...,0]+4)   # 푸른 수정과 은빛 칼날은 빼고 잰다
        ma,mb=body(a),body(b);L=np.linspace(2,98,25);out=a.copy()
        for i in range(3):out[...,i]=np.interp(a[...,i],np.percentile(a[ma][:,i],L),np.percentile(b[mb][:,i],L))
        lo=a[...,:3].max(-1)<3;blue=np.clip((a[...,2]-a[...,0]-2)/14,0,1)[...,None];out[...,:3]=out[...,:3]*(1-blue)+a[...,:3]*blue;out[lo]=a[lo]
        s[r*C:r*C+C]=out.clip(0,255).round()
    Image.fromarray(s).save(f'{O}/{f}',quality=90,method=6,alpha_quality=95)
