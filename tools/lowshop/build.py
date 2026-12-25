"""사람 크기 상점 그림 묶기: python3 build.py KIND...  (out/KIND.png 닫힌 문, KIND_o.png 열린 문, KIND-b.png 실내, 모두 1536x1024, 월드 1px = 4px)
겉모습은 모형(in/)의 앞 모서리에 맞춰 옮기고, 열린 문은 문틀 안만 닫힌 그림 위에 얹고, 실내는 바닥과 벽의 모서리를 모형에 맞춰 폄. 결과: art/shop/low/ (월드 1px = 3px)"""
import sys,os,json,numpy as np
from PIL import Image,ImageDraw,ImageFilter
from guide import G,SH,DOFF
OUT=os.environ.get('LOW_OUT','/home/user/sonmat-online/art/shop/low/')
PTS=json.load(open('pts.json'))   # 그림에서 잰 모서리: KIND: {"f":[x,y] 겉 앞 모서리, "L","R","F","B": 실내 바닥 왼쪽, 오른쪽, 앞, 뒤 모서리}
def load(p):
    im=Image.open(p).convert('RGBA');a=np.asarray(im).copy()
    if a[2,2,3]>250:   # 자홍색 바탕으로 온 그림
        c=a.astype(int);m=np.minimum(c[...,0],c[...,2])-c[...,1];a[...,3]=np.clip(255-(m-40)*255//170,0,255)*(m>40)+255*(m<=40)
    a[...,3]=np.where(a[...,3]>=250,255,a[...,3]);a[a[...,3]<8]=0
    c=a.astype(int);r=(a[...,3]<255)&(a[...,3]>0);s=np.minimum(c[...,0],c[...,2])-c[...,1];k=r&(s>0);c[k,0]-=s[k];c[k,2]-=s[k];a[...,:3]=c[...,:3].clip(0,255)
    return Image.fromarray(a,'RGBA')
def premul(im):a=np.asarray(im).astype(np.float32);a[...,:3]*=a[...,3:]/255;return Image.fromarray(a.clip(0,255).astype(np.uint8),'RGBA')
def unmul(im):a=np.asarray(im).astype(np.float32);al=a[...,3:];a[...,:3]=np.where(al>0,a[...,:3]*255/np.maximum(al,1),0);return Image.fromarray(a.clip(0,255).astype(np.uint8),'RGBA')
def save(im,n):unmul(premul(im).resize((1152,768),Image.LANCZOS)).save(f'{OUT}{n}.webp',quality=92,method=6)
def tri(src,dst,S,D):
    A=np.array([[x,y,1] for x,y in D],float);cx=np.linalg.solve(A,[p[0] for p in S]);cy=np.linalg.solve(A,[p[1] for p in S])
    w=src.transform(src.size,Image.AFFINE,(*cx,*cy),Image.BICUBIC);m=Image.new('L',src.size,0);c=np.mean(D,0);ImageDraw.Draw(m).polygon([tuple(p) for p in D],fill=255);dst.paste(w,(0,0),m)
for k in sys.argv[1:]:
    g=G(k);P=PTS[k];w,d=g.w,g.d;f=g.Q(0,0);t=(round(P['f'][0]-f[0]),round(P['f'][1]-f[1]));mv=lambda im:im.transform(im.size,Image.AFFINE,(1,0,t[0],0,1,t[1]))
    c=mv(load(f'out/{k}.png'));save(c,k)
    if os.path.exists(f'out/{k}_o.png'):
        o=mv(load(f'out/{k}_o.png'));bc=-(w/2+DOFF[k]);m=Image.new('L',c.size,0);ImageDraw.Draw(m).polygon([g.Q(0,bc-.56,3),g.Q(0,bc+.56,3),g.Q(0,bc+.56,62),g.Q(0,bc-.56,62)],fill=255);m=m.filter(ImageFilter.GaussianBlur(2));q=o.copy();q.putalpha(c.getchannel('A'));save(Image.composite(q,c,m),k+'-o')
    if os.path.exists(f'out/{k}-b.png'):
        s=premul(load(f'out/{k}-b.png'));Q=lambda a,b,z=0:g.Q(a,b,z);H=60
        T={'L':Q(-d,0),'R':Q(0,-w),'F':Q(0,0),'B':Q(-d,-w),'TL':Q(-d,0,H),'T':Q(-d,-w,H),'TR':Q(0,-w,H)};S={**T,**{n:tuple(v) for n,v in P.items() if n!='f'}}
        # 가장자리가 잘리지 않게 바깥으로 조금 넓힌 삼각형들
        r=Image.new('RGBA',s.size)
        for n in(('TL','T','B'),('TL','B','L'),('T','TR','R'),('T','R','B'),('L','B','F'),('B','R','F')):tri(s,r,[S[v] for v in n],[T[v] for v in n])
        m=Image.new('L',s.size,0);ImageDraw.Draw(m).polygon([T[v] for v in('TL','T','TR','R','F','L')],fill=255);r=unmul(r);r.putalpha(Image.fromarray(np.minimum(np.asarray(m),np.asarray(r)[...,3])));save(r,k+'-b')
        t2=r.copy();dr=ImageDraw.Draw(t2);a1=-d+1.35;a0=a1-.4;dr.line([Q(a0,-w+.12,20),Q(a1,-w+.12,20),Q(a1,-w+.12,0),Q(a1,-.12,0),Q(a0,-.12,0),Q(a0,-.12,20),Q(a0,-w+.12,20)],fill=(0,255,255,255),width=2);bg=Image.new('RGBA',t2.size,(70,80,60,255));bg.alpha_composite(t2);bg.convert('RGB').save(f'chk_{k}.jpg')
