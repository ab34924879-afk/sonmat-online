"""강물 그림 (fieldfx/water.js): packs the gpt-image-2 paintings into art/field/w*.webp.
usage: python3 tools/build_water.py raw_dir     raw_dir: bed0.png, deep0.png, rocks0.png
 wbed.webp   shallow river bed, seamless 640 px        wdeep.webp  deep water surface, seamless 640 px
 wrock.webp  bank stones cut from magenta (the moving ripples are drawn by water.js itself)
Cell boxes [x,y,w,h] are written to art/field/water.js. Originals stay in the project files (water-river/원본그림)."""
import sys,json
import numpy as np
from PIL import Image
R=sys.argv[1]+'/';OUT='art/field/';Z=640;meta={'Z':Z}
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
def tex(src,out,k,gain,tint=(1,1,1)):
    a=np.asarray(Image.open(R+src).convert('RGB'),float);a=flat(a,k);a=seamless(a,120)
    a=np.clip((a-a.mean((0,1)))*gain+a.mean((0,1)),0,255);a=np.clip(a*np.array(tint),0,255)
    Image.fromarray(a.astype('uint8')).resize((Z,Z),Image.LANCZOS).save(OUT+out,quality=84,method=6)
tex('bed0.png','wbed.webp',.7,1.05,(1.12,1.14,1.1));tex('deep0.png','wdeep.webp',.8,1.4,(1.45,1.68,1.78))
def pack(cells,W,out,q):
    x=y=rh=0;box=[]
    for c in cells:
        if x+c.width>W:x=0;y+=rh+2;rh=0
        box.append([x,y,c.width,c.height]);x+=c.width+2;rh=max(rh,c.height)
    S=Image.new('RGBA',(W,y+rh))
    for c,b in zip(cells,box):S.paste(c,(b[0],b[1]))
    S.save(OUT+out,quality=q,method=6);return box
def cells(im,nx,ny,alpha,scale):
    out=[];w,h=im.width//nx,im.height//ny
    for j in range(ny):
        for i in range(nx):
            c=im.crop((i*w,j*h,i*w+w,j*h+h));b=c.getchannel('A').point(lambda v:255 if v>alpha else 0).getbbox()
            c=c.crop(b);out.append(c.resize((max(1,round(c.width*scale)),max(1,round(c.height*scale))),Image.LANCZOS))
    return out
a=np.asarray(Image.open(R+'rocks0.png').convert('RGB'),float);mg=np.minimum(a[...,0],a[...,2])-a[...,1]
al=np.clip(1-(mg-30)/150,0,1);rgb=a.copy();ex=np.clip(mg,0,None)*(mg>8);rgb[...,0]-=ex;rgb[...,2]-=ex
al[al<.35]=0
im=Image.fromarray(np.dstack([np.clip(rgb,0,255),al*255]).astype('uint8'),'RGBA')
meta['rock']=pack(cells(im,4,3,40,.34),420,'wrock.webp',88)
open(OUT+'water.js','w').write('window.WATER_META='+json.dumps(meta,separators=(',',':'))+';\n');print(meta)
