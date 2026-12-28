"""python3 tools/r26/tip.py : 공격 그림에서 무기 끝이 닿는 거리를 잰다 (art/mobs/*_atk.webp, 그림은 바꾸지 않음).
단위는 게임 화면 1배의 px. 몬스터 발밑에서 캐릭터 발밑까지. 캐릭터는 폭 16, 키 50 기둥으로 본다. 진하기 120/255 를 넘는 그림만 센다.
tip = 옆(W)과 비스듬한 두 방향(SW, NW, 세로를 1.15배로 보정) 가운데 가장 짧은 값. 확인: 옆 값은 spacemeta 의 miss 로 되짚은 값과 맞아야 한다"""
import re,json,sys,os,csv,numpy as np
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..');t=open(R+'/art/mobs/meta.js').read();sm=open(R+'/world/spacemeta.js').read()
fix=lambda s:json.loads(re.sub(r'([{,])(\w+):',r'\1"\2":',s))
def J(k):
  i=re.search(r'"?\b'+k+r'"?:\{',t)
  if not i:return None
  s=t[i.end()-1:];d=0
  for n,c in enumerate(s):
    d+=c=='{';d-=c=='}'
    if d==0:break
  return fix(s[:n+1])
W=csv.writer(sys.stdout);W.writerow('id,몸폭px,팔자료px,몸반+기사반px,옆W,비스듬SW보정,비스듬NW보정,뒤N,tip,miss로되짚은옆값'.split(','))
for k,b in re.findall(r'\n(\w+):(\{.*\})',sm):
  q=fix(b);M=J(k);p=f'{R}/art/mobs/{k}_atk.webp'
  if not M or 'atk' not in M or not os.path.exists(p):continue
  n,w,h,fx,fy=M['atk'][:5];im=np.array(Image.open(p).convert('RGBA'))[...,3];s=q['tall']/M['h'];o=[]
  for r,(ux,uy) in ((2,(-1,0)),(1,(-.7071,.7071)),(3,(-.7071,-.7071)),(4,(0,-1))):
    best=0
    for f in range(n):
      ys,xs=np.nonzero(im[r*h:(r+1)*h,f*w:(f+1)*w]>120);X=(xs-fx)*s;Y=(ys-fy)*s
      for d in np.arange(160,best,-1.):
        if ((abs(X-d*ux)<8)&(Y-d*uy>-50)&(Y-d*uy<0)).any():best=d;break
    o.append(best)
  g=[o[0],o[1]*1.077,o[2]*1.077];m=q.get('miss');W.writerow([k,q['long'][0] if 'long' in q else q['ground'],q['arm'],(q['long'][1] if 'long' in q else q['ground'])/2+11,round(o[0]),round(g[1]),round(g[2]),round(o[3]*1.15),round(min(g)),round(54.3-m[6]) if m and m[6] else ''])
