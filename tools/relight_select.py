# 선택창 캐릭터를 노을 배경의 빛에 맞춤: 뒤에서 오는 노을 빛, 어두운 앞면, 배경 색으로 물든 그늘
import sys,glob,os
import numpy as np
from PIL import Image,ImageFilter
src,out=sys.argv[1:3];os.makedirs(out,exist_ok=True)
def bl(a,r):return np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)),np.float32)/255
def sh(a,dx,dy):
    b=np.zeros_like(a);h,w=a.shape
    b[max(0,dy):h+min(0,dy),max(0,dx):w+min(0,dx)]=a[max(0,-dy):h+min(0,-dy),max(0,-dx):w+min(0,-dx)];return b
for f in sorted(glob.glob(src+'/*.webp')):
    im=np.asarray(Image.open(f).convert('RGBA'),np.float32)/255;c,a=im[...,:3],im[...,3]
    H,W=a.shape;y=np.linspace(0,1,H)[:,None];L=(c@np.array([.3,.59,.11],np.float32))
    # 색을 가라앉히고 밝은 곳을 눌러 어두운 유화 톤으로
    s=L[...,None]+(c-L[...,None])*.80
    g=np.clip(1.02-.42*np.clip((y-.12)/.8,0,1),0,1)   # 얼굴은 보이게, 발로 갈수록 어둡게
    k=.70*np.power(np.clip(L,1e-3,1),.38)*g
    body=s*k[...,None]*np.array([1.03,.94,.93],np.float32)
    haze=np.array([.115,.085,.095],np.float32);body=body*(1-.10)+haze*.10*(1+y[...,None])
    lum=body@np.array([.3,.59,.11],np.float32);body+=((lum-bl(lum,2))*.6*(a>.98))[...,None]   # 윤곽을 또렷하게
    # 위와 양옆 뒤에서 오는 노을: 바깥 가장자리에 얇고 또렷하게
    soft=bl(a,1.2)
    rim=np.clip(soft-np.minimum.reduce([sh(soft,0,5),sh(soft,4,3),sh(soft,-4,3)]),0,1)
    wrap=np.clip(bl(a,14)-0,0,1);wrap=np.clip(1-wrap,0,1)*a
    fall=np.clip(1.1-y*.75,.25,1)
    body+=(rim*fall*(.35+.9*L))[...,None]*np.array([1.0,.50,.20],np.float32)*.95
    body+=(wrap*fall*(.2+.8*L))[...,None]*np.array([1.0,.42,.18],np.float32)*.24
    o=np.dstack([np.clip(body,0,1),a]);Image.fromarray((o*255+.5).astype(np.uint8)).save(out+'/'+os.path.basename(f),quality=92,method=5)
