"""Palmarion R5 / 44.1 kHz. Python 3.12 + numpy, scipy, imageio-ffmpeg.
python places_r5.py NEW_FOLDER. No samples or recorded input.
Uses R3 metering and R4 wind, modal synthesis and seeded noise."""
import sys,io
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfilt
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'실감개선_r4'))
import palmarion_r4 as a
from palmarion_r4 import F,tvec,noise,modal,env,prev,wood,rock,steel,pi,sin,exp
zones=[
 ('solbit_day','솔빛 마을 낮','모닥불과 처마 밑 새, 장작을 놓는 소리',129,375,775),
 ('solbit_night','솔빛 마을 밤','잔불과 담장 너머의 풀벌레',93,242,576),
 ('dawn','여명의 마을','광장 우물의 도르래와 물결, 가죽과 수레바퀴',118,310,689),
 ('harbor','바람항 (나루 마을)','부두에 부딪히는 물, 계류줄과 나무 말뚝',94,271,602),
 ('ferry','솔빛 해협 · 여객선','뱃전의 포말과 갑판의 뒤틀림',74,199,470),
 ('sand_town','붉은모래 마을','천막의 펄럭임과 점토 그릇, 가는 모래',166,430,921),
 ('oasis','모래바람 오아시스','얕게 흐르는 물과 물가 풀, 마른 바람',124,357,756),
 ('frost_town','서리성 마을','성벽에 막힌 눈바람과 화로, 팽창하는 목재',83,221,482),
 ('ember','잿불 마을','화산섬 해안의 너울, 화덕과 먼 돌 울림',66,184,393),
 ('valor_tower','용기의 탑 층 내부','긴 돌계단 반사와 돌가루, 틈새 바람',76,202,528),
 ('airship','비행선 위','기낭과 천, 팽팽한 밧줄과 활공 바람',97,279,731)]
def scene(j):
 a.rng=g=np.random.default_rng(711500+j)
 R=g.uniform
 name,zone,detail,L,M,H=zones[j]
 t=tvec(30);y=np.zeros((len(t),2))
 def mod(n):
  q=R(-1,1,n)
  return np.interp(t,np.linspace(0,30,n+1),np.r_[q,q[0]])
 for l,h,v in [(L,M,.56),(M,H,.31),(H,2420,.062)]:
  w=noise(t,l,h)*.8
  m=1+.24*mod(7)+.082*mod(23)
  for c in range(2):y[:,c]+=v*(w+.59*noise(t,l,h))*np.roll(m,c*7361)
 def put(at,x,p):
  prev.mix(y,at,x,p)
  for delay,gain in echoes:prev.mix(y,at+delay,x*gain,-p*.77)
 echoes=[(.063,.28),(.142,.18),(.216,-.11),(.384,.084),(.58,.045)] if j==9 else [(.032,.092),(.061,-.067)]
 def gust(at,d,l,h,v,p):
  u=tvec(d)
  put(at,v*noise(u,l,h)*sin(pi*u/u[-1])**2*(1+.115*sin(18*u+sin(7*u))),p)
 def tap(at,f,v,p,mat=wood,r=.026):
  u=tvec(r*6)
  x=modal(u,f,r,mat)+.44*noise(u,540,2840)*exp(-u/.006)
  put(at,v*x*prev.fade(u,.0013,r),p)
 def groan(at,f,v,p,d):
  u=tvec(d);z=u/u[-1]
  cells=2*pi*np.cumsum(f*(.92+.11*sin(5*z)+.012*sin(34*z)))/F
  friction=(.7+.3*sin(2*pi*(19*u+2.2*sin(7*u))))*(1+.23*noise(u,17,86))
  put(at,v*friction*(sin(cells)+.41*sin(cells*1.77)+.33*noise(u,f*.8,f*1.95))*sin(pi*z)**2,p)
 def water(at,f,v,p):
  u=tvec(.16)
  put(at,v*env(u,.0017,.021)*(sin(2*pi*(f*u+1.3*exp(-u*185)))+.46*noise(u,610,2630)),p)
 if j in [0,1,7,8]:
  pos={0:-.28,1:-.32,7:.32,8:.5}[j]
  for i in range(13):
   at=i*2.31+R(-.69,.69)
   gust(at,R(2.2,4.4),210,930,.29,pos)
   for _ in range(g.integers(7,21)):
    u=tvec(.086)
    put(at+R(.17,2.9),R(.12,.49)*env(u,.00054,R(.0024,.014))*(noise(u,610,3360)+.41*sin(2*pi*R(350,930)*u)),pos+R(-.16,.16))
 if j in (0,2,6):
  for at in [2.35,11.77,22.56] if j!=2 else [5.36,18.41]:
   p=R(-.77,.78);f=R(1420,1830)
   for k in range(g.integers(2,5)):
    u=tvec(R(.085,.217));z=u/u[-1]
    hz=f*(1+.12*sin(5.6*z+k)+.047*sin(9.5*z)+k*.036)
    put(at,.126*sin(2*pi*np.cumsum(hz)/F)*sin(pi*z)**2,p)
    at+=u[-1]+R(.036,.145)
 if j==0:
  for at in [5.13,5.37,17.6,26.7]:
   tap(at,R(207,259),.39,.45);tap(at+.048,316,.21,.35)
 if j==1:
  for at in [1.1,4.13,5.47,13.12,15.08,21.87,25.2,28.4]:
   p=R(-.8,.84);f=R(1870,2490)
   for k in range(g.integers(3,7)):
    u=tvec(.054)
    put(at,.084*sin(pi*u/u[-1])**2*(sin(2*pi*f*u+.7*sin(74*u))+.26*noise(u,f-104,f+104)),p)
    at+=R(.075,.14)
 if j==2:
  for at in [2.7,16.4]:
   groan(at,330,.26,.36,1.14)
   for k in range(7):tap(at+k*.132+R(0,.036),R(310,411),.18,.32)
   gust(at+1.1,1.75,310,1830,.28,.29)
   for _ in range(16):water(at+R(1.44,2.7),R(620,1100),R(.11,.3),.31)
  for k in range(20):
   tap(8.41+k*.194+R(-.036,.036),R(145,220),.22*sin(pi*k/20),-.71+k*.064,rock,.046)
 if j in (3,4,8):
  for i,at in enumerate([.24,4.47,10.52,14.18,20.25,25.67]):
   p=R(-.67,.71);v={3:.49,4:.69,8:.31}[j];d=R(3.25,6.7)
   gust(at,d,86,377,v,p);gust(at+.7,d*.83,345,1550,v*.78,-p)
   gust(at+1.23,d*.72,850,2770,v*.31,p)
   if j==3:
    for _ in range(23):water(at+R(1.23,3.18),R(393,1100),R(.18,.39),p)
   if j==4:groan(at+R(.36,1.13),R(119,186),.34,p,1.43)
  if j==3:
   for at in [2.94,9.36,17.74,26.3]:
    groan(at,337,.23,-.46,.61);tap(at+.47,171,.43,-.41,wood,.053)
  if j==8:
   for at in [5.32,19.32,24.12]:
    gust(at,1.9,54,140,.51,-.29)
    for _ in range(8):tap(at+R(.61,1.62),R(139,382),.18,-.55,rock)
 if j in (5,6,10):
  for i in range(9):
   at=i*3.32+R(-1.25,1.25);p=R(-.62,.62)
   gust(at,3.51,675,2740,.195,p)
   if j!=6:
    for k in range(5):
     gust(at+.92+k*.13+R(-.04,.04),R(.071,.27),143,697,.34,p)
   if j==10:
    groan(at+1.55,R(306,404),.152,p,.71)
    gust(at,5.15,246,474,.51,-p)
  if j==5:
   for at in [3.7,12.47,21.68]:
    tap(at,503,.27,-.42,rock,.041);tap(at+.114,695,.235,-.4,rock,.034)
  if j==6:
   for i in range(15):
    gust(i*2.04,4.44,354,1830,.287,.34)
    for _ in range(17):water(i*2+R(0,2),R(505,1230),R(.092,.36),R(-.54,.58))
 if j==7:
  for at in [1.52,10.36,18.2,26.51]:
   gust(at,6.2,154,216,.36,-.57)
   tap(at+2.3,278,.24,-.37,wood,.071)
   groan(at+2.48,227,.18,-.36,.74)
 if j==9:
  for at in [1.7,8.44,14.68,22.86,26.41]:
   f=R(271,414);p=R(-.76,.76)
   gust(at,6.98,f-8,f+8,.31,p)
   for k in range(g.integers(3,8)):
    tap(at+.023*k*k,R(261,849),.263/(1+k*.26),p,rock,.047)
  for at in [4.61,19.47]:groan(at,122,.308,-.41,2.36)
 return prev.space(y,.181 if j==9 else .057)

def build(dest,guard=lambda:None):
 rows=[];bank={}
 dest.mkdir(exist_ok=False)
 def save(n,b,z,info):
  with (dest/n).open('xb') as f:f.write(b)
  rows.append((n,z,info));print(n,info,flush=True)
 for j,(n,z,description,*_) in enumerate(zones):
  guard()
  x=scene(j)
  data,_,info=prev.render(x,-24)[0]
  del x
  y=wavfile.read(io.BytesIO(data))[1].astype('f')/32768
  step=np.abs(y[0]-y[-1]).max()/np.std(np.diff(y[:F],axis=0))
  mono=y.mean(1)
  loss=prev.db(prev.rms(mono)/prev.rms(y))
  short=prev.db(np.max(np.sqrt(np.mean(y.reshape(300,-1)**2,axis=1)))/prev.rms(y))
  assert loss>=-3.1 and step<5 and short<6 and len(y)==30*F,(step,loss,short)
  save('amb_'+n+'_r5.wav',data,z,description+' / '+info+f' / 모노 {loss:.2f}dB / 경계 차분 {step:.2f}σ / 100ms 최대 편차 +{short:.1f}dB')
  bank[j]=y
 guard()
 for name,js in [('솔빛에서잿불',[0,3,4,8]),('여명에서서리성',[2,10,7]),('모래와돌',[5,6,9]),('솔빛낮밤',[0,1])]:
  length=7*F;overlap=round(.82*F)
  out=np.zeros((len(js)*(length-overlap)+overlap,2))
  for i,j in enumerate(js):
   # 첫 구간은 루프의 끝과 처음을 가로질러 듣는다
   seg=np.vstack((bank[j][-2*F:],bank[j][:5*F])) if i==0 else bank[j][:length].copy()
   up=sin(np.linspace(0,pi/2,overlap))[:,None]
   seg[:overlap]*=up;seg[-overlap:]*=up[::-1]
   start=i*(length-overlap);out[start:start+length]+=seg
  assert abs(out).max()<.68
  save('LISTEN_'+name+'.wav',prev.wav(out),'청취 전용 / 게임 제외',' → '.join(zones[j][1] for j in js)+' / 첫 2초에 반복 경계 / 820ms 전환')
 return rows
if __name__=='__main__':build(Path(sys.argv[1]))
