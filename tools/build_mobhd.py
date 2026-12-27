"""Sharper, larger copies of the monster sheets that the game draws bigger than they are stored -> art/mobs/hd/ + art/mobs/hd.js
usage: python3 tools/build_mobhd.py <weights dir> [type ...]     (torch, numpy, Pillow; THREADS=1 to run several at once)

Nothing is redrawn and no file in art/mobs or art/mobs/soft is changed. For every frame:
  1. the painted frame is enlarged S times with a Lanczos filter on premultiplied colour: this stays the picture, its outline, colours and edge included;
  2. Real-ESRGAN's small general model (realesr-general-x4v3 with -wdn at half strength, github.com/xinntao/Real-ESRGAN, BSD-3-Clause) enlarges the same
     frame, and only the fine detail it finds (what is left after a 7 px mean is taken away) is added to 1, at most LIM, and only inside the body.
So light, colour, pattern and silhouette stay the painting's, and the network never touches the rim."""
import sys,os,re,json,numpy as np,torch
from torch import nn
import torch.nn.functional as F
from PIL import Image,ImageFilter
S,K,LIM=1.3,.9,.25
BIG=dict(iboar=1.9,bslime=1.6,ispider=1.6,slime=1.6,mushr=1.6,fwolf=1.5)# small kinds the game shows much larger than they are painted (build 670)
torch.set_num_threads(int(os.environ.get('THREADS','4')))
HERE=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/art/mobs/'
class SR(nn.Module):
    def __init__(s,nf=64,nc=32,up=4):
        super().__init__();b=[nn.Conv2d(3,nf,3,1,1),nn.PReLU(nf)]
        for _ in range(nc):b+=[nn.Conv2d(nf,nf,3,1,1),nn.PReLU(nf)]
        b.append(nn.Conv2d(nf,3*up*up,3,1,1));s.body=nn.ModuleList(b);s.up=up
    def forward(s,x):
        o=x
        for l in s.body:o=l(o)
        return F.pixel_shuffle(o,s.up)+F.interpolate(x,scale_factor=s.up,mode='nearest')
def net(d,dn=.5):
    a,b=[torch.load(f'{d}/{n}.pth',map_location='cpu',weights_only=True)['params'] for n in('realesr-general-x4v3','realesr-general-wdn-x4v3')]
    m=SR();m.load_state_dict({k:a[k]*dn+b[k]*(1-dn) for k in a});return m.eval()
def bleed(rgb,al,n=12):
    """colour spread outward under the see-through part, so the network never sees a dark surround"""
    c=rgb*(al>.5)[...,None];w=(al>.5).astype('f4')
    for _ in range(n):
        s=np.zeros_like(c);t=np.zeros_like(w)
        for q in((0,1),(0,-1),(1,0),(-1,0)):s+=np.roll(c,q,(0,1));t+=np.roll(w,q,(0,1))
        k=(w==0)&(t>0);c[k]=s[k]/t[k][:,None];w[k]=1
    c[w==0]=.35;return c
def rs(a,w,h,box):return np.stack([np.asarray(Image.fromarray(a[...,i]).resize((w,h),Image.LANCZOS,box=box)) for i in range(a.shape[2])],-1)
def mean(x,r=3):
    n=2*r+1
    for ax in(0,1):
        c=np.cumsum(np.pad(x,[(r+1,r) if q==ax else (0,0) for q in range(3)],mode='edge'),ax,dtype='f8');m=c.shape[ax]
        x=((np.take(c,range(n,m),ax)-np.take(c,range(m-n),ax))/n).astype('f4')
    return x
@torch.no_grad()
def cell(m,c,thin=False):
    """c: one frame, RGBA u1 (thin: leaves and grass, the detail goes right up to the edge). Returns the frame S times larger (size rounded up, so the foot is exactly at S times its old place)"""
    h,w=c.shape[:2];W,H=int(np.ceil(w*S)),int(np.ceil(h*S));a=np.pad(c,((0,4),(0,4),(0,0))).astype('f4')/255
    p=rs(np.dstack([a[...,:3]*a[...,3:],a[...,3]]),W,H,(0,0,W/S,H/S));al=p[...,3].clip(0,1);b=(p[...,:3]/np.maximum(p[...,3:],1e-3)).clip(0,1)*(al>.004)[...,None]
    v=np.argwhere(a[...,3]>.5)
    if not len(v):return (np.dstack([b,al])*255+.5).astype('u1')
    (y0,x0),(y1,x1)=np.maximum(v.min(0)-6,0),v.max(0)+7;q=bleed(a[...,:3],a[...,3]);x=torch.from_numpy(q[y0:y1,x0:x1]).permute(2,0,1)[None]
    g=q.repeat(4,0).repeat(4,1);y1,x1=y0+x.shape[2],x0+x.shape[3]  # only the part with the figure
    g[y0*4:y1*4,x0*4:x1*4]=m(F.pad(x,(8,)*4,mode='replicate'))[0,:,32:-32,32:-32].clamp(0,1).permute(1,2,0).numpy();g=rs(np.ascontiguousarray(g),W,H,(0,0,4*W/S,4*H/S))
    d=np.clip(((g-mean(g))-(b-mean(b)))*K,-LIM,LIM)
    if thin:e=((al-.5)*2).clip(0,1)
    else:e=np.asarray(Image.fromarray((al*255).astype('u1')).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.BoxBlur(1))).astype('f4')/255;e=((e-.75)*4).clip(0,1)
    return (np.dstack([(b+d*e[...,None]).clip(0,1),al])*255+.5).astype('u1')
if __name__=='__main__':
    M=json.loads(re.search(r'=\s*(\{.*\})',open(HERE+'meta.js').read(),re.S)[1]);m=net(sys.argv[1]);os.makedirs(HERE+'hd',exist_ok=True)
    for t in sys.argv[2:]:
        S=BIG.get(t,1.3)
        for an in('idle','walk','atk','die'):
            if an not in M[t]:continue
            n,w,h=M[t][an][:3];im=np.asarray(Image.open(f"{HERE}{'soft/' if M[t].get('rim')=='soft' else ''}{t}_{an}.webp").convert('RGBA'));W,H=int(np.ceil(w*S)),int(np.ceil(h*S));O=np.zeros((5*H,n*W,4),'u1')
            assert im.shape[:2]==(5*h,n*w),(t,an,im.shape)
            for r in range(5):
                for k in range(n):O[r*H:r*H+H,k*W:k*W+W]=cell(m,im[r*h:r*h+h,k*w:k*w+w])
            Image.fromarray(O).save(f'{HERE}hd/{t}_{an}.webp',quality=90,method=5)
        print(t,flush=True)
    L=sorted({f.rsplit('_',1)[0] for f in os.listdir(HERE+'hd') if f.endswith('.webp')})
    open(HERE+'hd.js','w').write(f'/* made by tools/build_mobhd.py: these monsters have s (or k, by kind) times larger, sharper sheets in art/mobs/hd */\nwindow.MOBART_HD={{s:1.3,t:{json.dumps(L)},k:{json.dumps({k:v for k,v in BIG.items() if k in L})}}};\n')
