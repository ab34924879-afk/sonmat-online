"""New painted plants and stones (made by the operator with ChatGPT) -> art/field/new/<kind>.webp + art/field/new.js
usage: python3 tools/build_fieldnew.py <sheet 1> [<sheet 2> <sheet 3>]     (transparent PNG, objects in rows, not touching)

Each object is cut out, its see-through haze is removed, its greens are moved to the greens of the picture it replaces, and it is made as large as the
screen needs (Q pixels a game pixel at its usual height). Size and foot stay those of the old picture (art/field/meta.js), so nothing moves on the map."""
import sys,os,re,json,numpy as np
from PIL import Image,ImageFilter
HERE=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/art/field/'
# sheet: rows of (kind, first cell, how many, stored height in pixels)
PLAN=[[('shrub',0,4,76),('shrub',4,3,44),('mush',0,4,30)],[('tall',0,4,66),('reed',0,4,90)],[('rock',0,3,0),('rock',3,3,0)],[('flower',0,4,30),('tuft',0,4,30),('tuft',4,4,30)],[('srock',0,2,0),('srock',2,2,0)],[('spine',0,4,0)],[('cactus',0,3,0),('palm',0,3,0)]]
Q=3.0
TWIN={('tall',4):0}# five clumps on the map, four painted: the fifth is the first one seen from the other side
def petals(c):# white, yellow, violet and rose petals with their hearts; only the top third of that sheet has any
    r,g,b=c[...,0],c[...,1],c[...,2];l=lum(c);p=(l>168)&(b>g*.72)|(b>r*1.02)&(b>g*1.1)|(r-g>58)|(b<g*.45)&(r>g*1.08);p[len(p)//3:]=False
    return np.asarray(Image.fromarray(p.astype('u1')*255).filter(ImageFilter.ModeFilter(7)))>0
def key(a,flowers=False,snow=False):
    """a flat magenta background, its shade a little uneven -> transparent, with the pink taken out of the edges"""
    c=a[...,:3].astype('f4');K=np.median(c[:24].reshape(-1,3),0);m=(np.minimum(c[...,0],c[...,2])-c[...,1]).clip(0)/(min(K[0],K[2])-K[1])
    A=1-(m/.94).clip(0,1);F=((c-(1-A[...,None])*K)/np.maximum(A,.05)[...,None]).clip(0,255)
    if snow:# cold stone and snow: never redder than green; the rim is taken from inside, as with the flowers
        l=lum(F);n=np.dstack([np.minimum(F[...,0],F[...,1]),F[...,1],np.minimum(F[...,2],F[...,1]*1.22+4)]);n*=(l/np.maximum(lum(n),1))[...,None];near=np.asarray(Image.fromarray(((m>.6)*255).astype('u1')).filter(ImageFilter.MaxFilter(5)))>0;n=np.where((F[...,2]<F[...,1])[...,None],F,n)# bark stays brown
        return np.dstack([n.clip(0,255),np.where(near,np.minimum(A,.64),A)*255]).round().astype('u1')
    if not flowers:
        keep=(c[...,0]>190)&(c[...,2]>c[...,1]*.8)&(c[...,0]-c[...,1]>50)&(m<.45);keep[90:]=False# the pink flower on top of the middle cactus
        F[...,2]=np.where(keep,F[...,2],np.minimum(F[...,2],F[...,1]*.92));A=np.where(keep,1,A);return np.dstack([F,A*255]).round().astype('u1')# no leaf, ear or cattail here has more blue than green
    P=petals(c)&(m<.5);r,g,b=F[...,0],F[...,1],F[...,2];n=np.dstack([np.minimum(r,g*.98),g,np.minimum(b,g*.5)]);n*=(lum(F)/np.maximum(lum(n),1))[...,None]# leaves stained pink go back to green at the same brightness
    q=(lum(c)[...,None]*.18+c*.82)*.9;F=np.where(P[...,None],q,n);A=np.where(P,1,A)# petals keep their colour, a little calmer
    near=np.asarray(Image.fromarray(((m>.6)*255).astype('u1')).filter(ImageFilter.MaxFilter(5)))>0;A=np.where(near,np.minimum(A,.64),A)# the outermost two pixels take their colour from inside (clean)
    return np.dstack([F.clip(0,255),A*255]).round().astype('u1')
def runs(v,gap):# stretches of True, joined over gaps shorter than gap
    i=np.flatnonzero(v);c=np.split(i,np.flatnonzero(np.diff(i)>gap)+1);return[(a[0],a[-1]+1) for a in c if len(a)>12]
def lum(c):return c@np.float32([.3,.59,.11])
def clean(a):
    """haze off: alpha below LO is background, above HI is solid; the rim takes the colour of the solid pixels beside it"""
    LO,HI=.42,.86;A=((a[...,3]/255.-LO)/(HI-LO)).clip(0,1).astype('f4');c=a[...,:3].astype('f4');S=(A>.97).astype('f4');n=(c*S[...,None]).copy();w=S.copy()
    for _ in range(4):# grow the solid colours outwards
        nn=n.copy();ww=w.copy()
        for dy,dx in((0,1),(0,-1),(1,0),(-1,0),(1,1),(-1,-1),(1,-1),(-1,1)):nn+=np.roll(n,(dy,dx),(0,1));ww+=np.roll(w,(dy,dx),(0,1))
        m=(w==0)&(ww>0);n[m]=nn[m]/ww[m][:,None];w[m]=1
    n=np.where(w[...,None]>0,n,c);return n,A
def small(c,A,w,h):# premultiplied, averaged down
    P=np.dstack([c*A[...,None],A*255]).astype('f4');o=np.dstack([np.asarray(Image.fromarray(P[...,k],'F').resize((w,h),Image.BICUBIC if P.shape[0]<h*2 else Image.HAMMING)) for k in range(4)])
    al=(o[...,3]/255).clip(0,1);return np.dstack([(o[...,:3]/np.maximum(al,1e-3)[...,None]).clip(0,255),al*255]).round().astype('u1')
def greens(c,A):return(A>.9)&(c[...,1]>c[...,0]*.98)&(c[...,1]>c[...,2]*1.12)
def match(c,A,old,whole=False):
    """the greens' mean colour and spread of brightness go to the old picture's; caps, stems and stone keep theirs"""
    o=old[...,:3].astype('f4');oa=old[...,3]/255.;go=greens(o,oa);gn=greens(c,A)
    if whole==5:# snowy firs: much bluer and harder than the old ones as painted; calmed so they sit in the pale snow and do not twinkle while walking
        v=A>.9;l0=lum(o)[oa>.9].mean();l=lum(c)[...,None];c=l+(c-l)*.75;m=l[v].mean();return((c-m)*.95+l0).clip(0,255)
    if whole==6:# cactus and palm: painted much more vivid than the desert around them; calmed, and moved halfway to the old khaki
        v=A>.9;l=lum(c)[...,None];c=l+(c-l)*.7;mo,mn=o[oa>.9].mean(0),c[v].mean(0);q=lum(mo)/lum(mn);return(c*q**.75*(mo/mn/q)**.5).clip(0,255)
    if whole==4:# dark stone comes up a little, so it is not harder than the snow around it
        l=lum(c)[...,None];return(c*(1+.22*((120-l)/120).clip(0,1))).clip(0,255)
    if whole:# grasses: ears and yellow tips too, a little lighter than before
        mo,mn=o[oa>.9].mean(0),c[A>.9].mean(0);l=lum(mo)/lum(mn);k=l*{1:.97,2:1.1,3:1.}[whole]*(mo/mn/l)**(.8 if whole>2 else .55);c=c*k;return(lum(c)[...,None]*.1+c*.9).clip(0,255)
    if go.sum()<20 or gn.sum()<20:return c
    mo,mn=o[go].mean(0),c[gn].mean(0);l=lum(mo);mo=(l+(mo-l)*.95)*.97;# a touch calmer than the old picture, like the olive of the tall grass
    k=mo/mn;r=c[...,1]/np.maximum(c[...,0],1);u=((r-.92)/.12).clip(0,1)*((c[...,1]/np.maximum(c[...,2],1)-1.05)/.2).clip(0,1)
    return(c*(1+(k-1)*u[...,None]*.9)).clip(0,255)
if __name__=='__main__':
    M=json.loads(re.search(r'=\s*(\{.*\})',open(HERE+'meta.js').read(),re.S)[1]);HD=json.loads(re.search(r'=\s*(\{.*\})',open(HERE+'hd.js').read(),re.S)[1]);os.makedirs(HERE+'new',exist_ok=True)
    f=HERE+'new.js';R=json.loads(re.search(r'=\s*(\{.*\})',open(f).read(),re.S)[1]) if os.path.exists(f) else {}
    got={}
    for sheet,plan in zip(sys.argv[1:],PLAN):
        if sheet=='-':continue
        a=np.asarray(Image.open(sheet).convert('RGBA'));a=key(a,plan[0][0]=='flower',plan[0][0] in('srock','spine')) if a[...,3].min()>250 else a;T=a[...,3]>140;rows=runs(T.sum(1)>2,14);assert len(rows)==len(plan),rows
        for(y0,y1),(kind,i0,n,hh) in zip(rows,plan):
            cols=runs(T[y0:y1].sum(0)>1,14);assert len(cols)==n,(kind,cols)
            for i,(x0,x1) in enumerate(cols):
                c,A=clean(a[max(0,y0-6):y1+6,max(0,x0-6):x1+6]);v=A>.5;ys=np.flatnonzero(v.any(1));xs=np.flatnonzero(v.any(0));c=c[ys[0]:ys[-1]+1,xs[0]:xs[-1]+1];A=A[ys[0]:ys[-1]+1,xs[0]:xs[-1]+1]
                x,y,w,h,fx,fy=M[kind][i0+i][:6];old=np.asarray(Image.open(f'{HERE}{kind}.webp').convert('RGBA'))[y:y+h,x:x+w];c=match(c,A,old,dict(tall=2,reed=2,rock=1,srock=4,spine=5,cactus=6,palm=6,tuft=3).get(kind,0))
                ar=A.shape[1]/A.shape[0]
                if kind in('rock','srock'):# as wide as the old one, on the same spot: a rock blocks the way, and its collision does not change
                    W=w/2;H=W/ar;s=small(c,A,round(w*(1.5 if kind=='srock' else 1.3)),round(w*(1.5 if kind=='srock' else 1.3)/ar));got.setdefault(kind,{})[i0+i]=(s,W,H,fx/2,H-(h-fy)/2);continue
                b=hh or round(h/2*(2.4 if kind in('spine','palm') else Q));s=small(c,A,max(1,round(b*A.shape[1]/A.shape[0])),b);H=h/2;W=H*s.shape[1]/b
                if kind=='cactus':# painted with a flat cut foot: the pebbles and grass around the old one (sharper copy) go back in front of it, so it stands in the sand
                    hk,hc=HD[kind];hx,hw,hh2=hc[i0+i];q=Image.open(f'{HERE}hd/{kind}.webp').convert('RGBA').crop((hx,0,hx+hw,hh2));z=b/hh2;q=np.asarray(q.convert('RGBa').resize((round(hw*z),b),Image.LANCZOS).convert('RGBA')).astype('f4')
                    cx=lambda t:(lambda f:(f*np.arange(len(f))).sum()/f.sum())(t[int(b*.72):int(b*.84),:,3].astype('f4').sum(0));ox=round(cx(s)-cx(q));pad=max(0,-ox,ox+q.shape[1]-s.shape[1]);s=np.pad(s,((0,0),(pad,pad),(0,0)));t=np.zeros(s.shape,'f4');t[:,ox+pad:ox+pad+q.shape[1]]=q
                    v=((np.arange(b)/b-.885)/.05).clip(0,1)[:,None];gt=(t[...,1]>t[...,0]*1.04)&(np.abs(np.arange(s.shape[1])-cx(s))<b*.05);u=v*t[...,3]/255*np.where(gt,.0+(np.arange(b)[:,None]>b*.975),1);d=s.astype('f4');da=d[...,3]/255*(np.arange(b)[:,None]<b*.985);oa=u+da*(1-u)
                    s=np.dstack([(t[...,:3]*u[...,None]+d[...,:3]*(da*(1-u))[...,None])/np.maximum(oa,1e-3)[...,None],oa*255]).clip(0,255).round().astype('u1');got.setdefault(kind,{})[i0+i]=(s,h/2*s.shape[1]/b,h/2,cx(s)*h/2/b,fy/2);continue
                foot=A[int(A.shape[0]*.86):].sum(0);cx=(foot*np.arange(len(foot))).sum()/foot.sum()/A.shape[1]
                got.setdefault(kind,{})[i0+i]=(s,W,H,cx*W,fy/2)
    for(k,i),j in TWIN.items():
        if k in got:q,W,H,fx,fy=got[k][j];got[k][i]=(q[:,::-1],W,H,W-fx,fy)
    for kind,g in got.items():
        C=[]
        for i,m in enumerate(M[kind]):
            if i in g:C.append(g[i]);continue
            k,cells=HD[kind];x,w,h=cells[i];s=np.asarray(Image.open(f'{HERE}hd/{kind}.webp').convert('RGBA'))[:h,x:x+w];C.append((s,w/k/2,h/k/2,m[4]/2,m[5]/2))# not redrawn: the sharper copy
        O=np.zeros((max(c[0].shape[0] for c in C),sum(c[0].shape[1]+2 for c in C),4),'u1');x=0;P=[]
        for s,W,H,fx,fy in C:O[:s.shape[0],x:x+s.shape[1]]=s;P.append([x,s.shape[1],s.shape[0]]+[round(float(v),2) for v in(W,H,fx,fy)]);x+=s.shape[1]+2
        Image.fromarray(O).save(f'{HERE}new/{kind}.webp',quality=92,method=6);R[kind]=P;print(kind,O.shape,P)
    open(f,'w').write('/* made by tools/build_fieldnew.py: newly painted field pictures in art/field/new. {kind:[[x,w,h in the file, width,height,footX,footY in game px] of every object]} */\nwindow.FIELDART_NEW='+json.dumps(R,separators=(',',':'))+';\n')
