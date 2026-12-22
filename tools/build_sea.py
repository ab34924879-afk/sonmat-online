"""바다 그림 (fieldfx/sea.js): packs the gpt-image-2 paintings into art/field/wsea.webp and wseabed.webp.
usage: python3 tools/build_sea.py raw_dir     raw_dir: sea0.png, seabed0.png
 wsea.webp    open sea surface, seamless 768 px      wseabed.webp  sandy bottom, seamless 640 px
Originals stay in the project files (water-river/원본그림)."""
import sys
import numpy as np
from PIL import Image
R=sys.argv[1]+'/';OUT='art/field/'
def seamless(a,m):
    """cross-fade the last m px into the first m px on both axes, so the repeat has no seam"""
    for ax in(0,1):
        a=np.moveaxis(a,ax,0);n=a.shape[0]-m;t=np.linspace(0,1,m)[:,None,None];t=t*t*(3-2*t)
        h=a[:n].copy();h[:m]=a[:m]*t+a[n:]*(1-t);a=np.moveaxis(h,0,ax)
    return a
def flat(a,k):
    """take out slow brightness drift (it would show as a grid of blotches once repeated)"""
    im=Image.fromarray(a.astype('uint8')).resize((8,8),Image.BOX).resize(a.shape[1::-1],Image.BICUBIC)
    low=np.asarray(im,float);return np.clip(a-(low-a.mean((0,1)))*k,0,255)
def tex(src,out,k,gain,mean,size):
    """mean: the average colour the texture should end up with, gain: contrast round it"""
    a=np.asarray(Image.open(R+src).convert('RGB'),float);print(src,a.mean((0,1)).round(),a.std((0,1)).round())
    a=seamless(flat(a,k),120);a=np.clip((a-a.mean((0,1)))*gain+np.array(mean),0,255)
    Image.fromarray(a.astype('uint8')).resize((size,size),Image.LANCZOS).save(OUT+out,quality=84,method=6)
tex('sea0.png','wsea.webp',.8,1.0,(38,90,106),768);tex('seabed0.png','wseabed.webp',.8,.9,(122,124,104),640)
