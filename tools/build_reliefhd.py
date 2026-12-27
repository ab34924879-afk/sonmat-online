"""The relit buildings (art/field/<kind>r.webp, tools/build_relief.py) at the size of the sharper copies -> art/field/hd/<kind>r.webp + hd.js
usage: python3 tools/build_reliefhd.py

The light is taken as the ratio relit / original, enlarged, and laid over the sharper copy that is already there (tools/build_fieldhd.py), so walls keep
their fine detail and nothing is sharpened twice. Run it again after either of the two changes. Originals are not touched."""
import os,re,json,numpy as np
from PIL import Image
H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/art/field/'
J=lambda f:json.loads(re.search(r'=\s*(\{.*\})',open(H+f).read(),re.S)[1])
def op(f):return np.asarray(Image.open(f).convert('RGBA')).astype('f4')
M=J('meta.js');M.update(tbld1o=M['tbld1'],tbld2o=M['tbld2']);R=J('hd.js')
for k in('dbld1','dbld2','tbld1','tbld2','tbld1o','tbld2o','sbld'):
    o,r,h=op(f'{H}{k}.webp'),op(f'{H}{k}r.webp'),op(f'{H}hd/{k}.webp');O=h.copy();s,P=R[k]
    for(x,y,w,hh),(X,W,HH) in zip([q[:4] for q in M[k]],P):
        a,b=o[y:y+hh,x:x+w],r[y:y+hh,x:x+w];v=(a[...,3:]>200)*1.;q=np.where(v>0,(b[...,:3]+10)/(a[...,:3]+10),1).clip(.2,2.5).astype('f4')
        up=lambda t:np.asarray(Image.fromarray(t.astype('f4'),'F').resize((W,HH),Image.BICUBIC));vv=np.maximum(up(v[...,0]),.05)
        for c in range(3):f=np.where(up(v[...,0])>.3,up(q[...,c]*v[...,0])/vv,1).clip(.2,2.5);O[:HH,X:X+W,c]=((O[:HH,X:X+W,c]+10)*f-10).clip(0,255)
    Image.fromarray(O.round().astype('u1')).save(f'{H}hd/{k}r.webp',quality=90,method=5);R[k+'r']=R[k];json.dump(R[k],open(f'{H}hd/.{k}r.json','w'));print(k,O.shape)
R={k:R[k] for k in sorted(R)}
open(H+'hd.js','w').write('/* made by tools/build_fieldhd.py: larger, sharper copies of these pictures in art/field/hd. {kind:[times larger,[[x,w,h] of every object]]} */\nwindow.FIELDART_HD='+json.dumps(R,separators=(',',':'))+';\n')
