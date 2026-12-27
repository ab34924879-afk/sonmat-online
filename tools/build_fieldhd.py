"""Sharper, larger copies of the painted field pictures that the phone draws bigger than they are stored -> art/field/hd/ + art/field/hd.js
usage: python3 tools/build_fieldhd.py <weights dir> [cat ...]     (the method and the weights are those of tools/build_mobhd.py)

SC: how many times larger each kind is made, from what the screen shows (2.37 screen pixels a game pixel on a phone, 2.52 on a 1080p PC; the files hold 2).
The originals in art/field are not changed. Small plants also get a firmer edge: their see-through rim, two or three times enlarged, is what looked foggy."""
import sys,os,re,json,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import build_mobhd as B
from PIL import Image
SC=dict(shrub=2.4,mush=1.7,tall=1.5,reed=1.5,spine=1.5,srock=1.5,tbld1=1.3,tbld1o=1.3,tbld2=1.3,tbld2o=1.3)
for k in'tuft flower rock broad fir dead wruin gruin pillar vprop vprop2 amast garden cactus palm dbld1 dbld2 dwell sbld icry ithrone guard ftree fcol frock fbone fnest fvent ctower totem board stand'.split():SC[k]=1.3
SOFT={'shrub','mush','tall','reed','tuft','flower','spine','broad','fir','dead','palm','garden'}
KK=dict(shrub=.5,mush=.6,rock=.6,wruin=.6,gruin=.6,pillar=.6,srock=.6,frock=.6)# the detail of the others is added at .9; on small round leaves and bare stone that sparkled
HERE=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/art/field/'
if __name__=='__main__':
    M=json.loads(re.search(r'=\s*(\{.*\})',open(HERE+'meta.js').read(),re.S)[1]);M.update(tbld1o=M['tbld1'],tbld2o=M['tbld2']);m=B.net(sys.argv[1]);os.makedirs(HERE+'hd',exist_ok=True)
    for t in sys.argv[2:] or [k for k in SC if k in M]:
        s=B.S=SC[t];B.K=KK.get(t,.9);im=np.asarray(Image.open(f'{HERE}{t}.webp').convert('RGBA'));cs=[]
        for x,y,w,h in[q[:4] for q in M[t]]:
            c=B.cell(m,im[y:y+h,x:x+w],t in SOFT)
            if t in SOFT:a=c[...,3]/255.;g=1+(s-1)*.7;c=c.copy();c[...,3]=(((a-.5)*g+.5).clip(0,1)*(a>.02)*255+.5).astype('u1')
            cs.append(c)
        W,H=sum(c.shape[1]+2 for c in cs),max(c.shape[0] for c in cs);O=np.zeros((H,W,4),'u1');x=0;P=[]
        for c in cs:O[:c.shape[0],x:x+c.shape[1]]=c;P.append([x,c.shape[1],c.shape[0]]);x+=c.shape[1]+2
        Image.fromarray(O).save(f'{HERE}hd/{t}.webp',quality=90,method=5);json.dump([s,P],open(f'{HERE}hd/.{t}.json','w'));print(t,O.shape,flush=True)
    R={f[1:-5]:json.load(open(HERE+'hd/'+f)) for f in sorted(os.listdir(HERE+'hd')) if f.startswith('.')}
    open(HERE+'hd.js','w').write('/* made by tools/build_fieldhd.py: larger, sharper copies of these pictures in art/field/hd. {kind:[times larger,[[x,w,h] of every object]]} */\nwindow.FIELDART_HD='+json.dumps(R,separators=(',',':'))+';\n')
