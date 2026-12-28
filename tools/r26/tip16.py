"""python3 tools/r26/tip16.py : 큰 몬스터(폭 45px 이상, 우두머리 포함)의 공격 그림이 어느 쪽으로 어디까지 닿는지 잰다. 그림은 바꾸지 않는다.
지도 각도 0~360도를 22.5도짜리 16칸으로 나누고(0번 칸 = 0~22.5도, 0도 = 몬스터가 기사의 +x 쪽에 섬), 칸마다 2.25도 간격으로 재서 가장 짧은 값을 적는다.
게임과 같은 줄과 좌우 뒤집기(mobSD), 같은 표시 높이(heights.json)를 쓴다. 기사는 폭 16, 키 50 기둥. 진하기 120/255 를 넘는 그림만 세고 모든 공격 장을 본다. 기본 그림과 soft 그림 가운데 짧은 쪽.
화면 위나 아래로 칠 때는 무기가 아니라 큰 몸이나 머리가 기사 그림 위에 그냥 겹쳐 보여 길게 재진다. 그래서 어느 쪽이든 옆으로 칠 때(4~7, 12~15번 칸)의 가장 긴 값보다 길게 적지 않는다. 그 전의 값은 raw 를 덧붙이면 나온다.
그림은 조금 늦게 돌아서므로 쪽이 바뀌는 화면각 ±8도 안에서는 두 줄을 다 재서 짧은 쪽을 쓴다.
단위: 가운데에서 가운데까지, 세로를 1.15배로 보정한 1배 px (space.js 의 K.yk 와 같음)"""
import re,json,sys,os,csv,math,functools,numpy as np
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..');rd=lambda p:open(R+'/'+p).read()
A=json.JSONDecoder().raw_decode(rd('art/mobs/meta.js').split('window.MOBART_META=')[1])[0]
HT=json.loads(rd('tools/r26/heights.json'));ROW=[2,1,0,1,2,3,4,3]
fix=lambda s:json.loads(re.sub(r'([{,])(\w+):',r'\1"\2":',s))
@functools.lru_cache(None)
def pix(k,sub,row):
  p=f'{R}/art/mobs/{sub}{k}_atk.webp'
  if not os.path.exists(p):return None
  n,w,h,fx,fy=A[k]['atk'][:5];im=np.array(Image.open(p).convert('RGBA'))[row*h:(row+1)*h,:,3];q,v=np.nonzero(im>120);s=HT[k]/A[k]['h'];z=np.unique(np.stack([(v%w-fx)*s,(q-fy)*s],1),axis=0);return z[:,0],z[:,1]
def reach(k,x,y,d,hh=50):
  """기사 기둥을 (x,y) 쪽으로 밀어 낼 때 그림의 어느 점과든 겹치는 가장 먼 거리"""
  o=[]
  for sub in('','soft/'):
    z=pix(k,sub,ROW[d])
    if z is None:continue
    X=z[0]*(-1 if d in(0,1,7) else 1);Y=z[1]
    def lim(P,u,a,b):# a < P - u t < b
      if abs(u)<1e-9:return np.where((P>a)&(P<b),0.,1e9),np.where((P>a)&(P<b),1e9,-1.)
      p,q=(P-b)/u,(P-a)/u;return np.minimum(p,q),np.maximum(p,q)
    l,h=lim(X,x,-8,8);b,t=lim(Y,y,-hh,0);lo=np.maximum(np.maximum(l,b),0);hi=np.minimum(h,t);o.append(float(hi[hi>lo].max(initial=0)))
  return min(o)
def at(k,deg,m=.14):
  a=math.radians(deg);u,v=math.cos(a),math.sin(a);x,y=-32*(u-v),-16*(u+v);l=math.hypot(x,y*1.15);S=math.atan2(-(u+v)/2,-(u-v));return min(reach(k,x/l,y/l,(round((S+e)/(math.pi/4))+16)%8) for e in(-m,0,m))
if __name__=='__main__':
  W=csv.writer(sys.stdout);W.writerow(['id','표시높이']+[f'{i*22.5}~{i*22.5+22.5}도' for i in range(16)])
  for k,b in re.findall(r'\n(\w+):(\{.*\})',rd('world/spacemeta.js')):
    q=fix(b)
    if 'tip' in q:
      T=[int(min(at(k,i*22.5+j*2.25) for j in range(11))) for i in range(16)];c=max(T[4:8]+T[12:]);W.writerow([k,HT[k]]+(T if 'raw' in sys.argv else [min(t,c) for t in T]));sys.stdout.flush()
