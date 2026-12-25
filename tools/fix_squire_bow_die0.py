"""견습 활의 쓰러짐 첫 장면(남녀, 8방향): 요정의 얼굴과 귀가 남아 있어, 이미 고친 피격 첫 장면(같은 자세, 같은 발 위치)으로 바꾼다.
  python3 tools/fix_squire_bow_die0.py OUT_DIR"""
import sys,os
import numpy as np
from PIL import Image
A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','art','characters','');C=300
def foot(c):return np.nonzero((c[...,3]>90).sum(1)>4)[0][-1]
for g in 'mf':
    h,d=(np.asarray(Image.open(f'{A}squire_{g}_bow_{n}.webp').convert('RGBA')) for n in('hit2','die5'));d=d.copy()
    for r in range(8):
        s=h[r*C:r*C+C,:C];o=d[r*C:r*C+C,:C];print(g,r,'발',foot(s),foot(o));d[r*C:r*C+C,:C]=np.roll(s,foot(o)-foot(s),0)
    os.makedirs(sys.argv[1],exist_ok=True);Image.fromarray(d).save(f'{sys.argv[1]}/squire_{g}_bow_die5.webp',quality=90,method=6,alpha_quality=95)
