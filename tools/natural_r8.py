"""팔마리온 R8. 외부 입력 없는 직접 합성. python natural_r8.py 새폴더
Python, numpy, scipy. F=44100 PCM16 mono. 기존 파일을 덮어쓰지 않음."""
import numpy as np, sys,io
from scipy import signal as sg
from scipy.io import wavfile
from pathlib import Path
F=44100
def db(x): return 20*np.log10(max(1e-12,x))
def level(x):
 n=min(4410,len(x)); c=np.r_[0,np.cumsum(x*x)]
 return db(np.sqrt(max(c[n:]-c[:-n])/n))
def peak(x):return db(abs(sg.resample_poly(x,4,1)).max())
def render(kind,i):
 g=np.random.default_rng(713820+10*kind+i);r=g.uniform
 x=np.zeros(round(F*[.315,.36,.278,.39][kind]))
 q=[1,.94,1.055][i]
 def cloud(ms,attack,decay,lo,hi,v):
  a=round(ms*44.1);n=min(len(x)-a,round((attack+decay*6)*44.1))
  if n<18:return
  t=np.arange(n)/44.1
  z=sg.sosfilt(sg.butter(2,[lo*q,hi*q],fs=F,output='sos',btype='bandpass'),g.standard_normal(n+500))[500:]
  env=np.sin(np.minimum(t/attack,1)*np.pi/2)**2*np.exp(-np.maximum(0,t-attack)/decay)
  x[a:a+n]+=z/np.std(z)*env*v
 def grit(at,end,count,f,h,v,life):
  for _ in range(count):
   a=r(at,end);low=r(f,h)
   cloud(a,r(.14,1.2),life*r(.5,1.5),low,low*r(1.48,2.45),r(.22,1)*v)
 def water(ms,lo,v,life):
  # 짧은 난류를 겹쳐 크기가 다른 기포를 만든다.
  cloud(ms,2.3,life,lo,lo*2.28,v)
  cloud(ms+3,3,life*.66,lo*.61,lo*1.37,v*.72)
  cloud(ms+1,.9,life*.24,lo*2.4,lo*5.2,v*.19)
 if kind==0:
  # 응축된 공기가 갈라지면서 앞으로 빠져나간다.
  cloud(0,7,26,145,610,.88);cloud(1,2,12,650,2700,.31)
  cloud(8,23,34,320,1190,.76);cloud(17,37,42,770,2320,.29)
  cloud(45,39,43,102,455,.41);grit(2,38,13,780,2770,.17,2.6)
 elif kind==1:
  # 얼음판의 첫 파단, 뒤이어 떨어지는 작은 서리 조각
  cloud(0,2,22,340,1400,.78);cloud(0,6,37,139,465,.54)
  for a,v in [(0,.93),(r(10,23),.71),(r(31,57),.42),(r(72,101),.29)]:
   cloud(a,.45,5,1060,4190,v);grit(a,a+15,8,1380,3390,v*.65,2.8)
  cloud(15,39,52,588,2040,.34);grit(65,210,21,860,3150,.17,3.7)
 elif kind==2:
  # 병목에서 끊기는 액체와 한 번의 삼킴
  cloud(0,4,34,262,960,.26);cloud(6,31,45,510,1800,.13)
  for ms,lo,v in [(1,425,.51),(r(17,26),650,.22),(r(43,58),298,.72),(r(65,79),391,.31),(r(116,133),172,.84)]:
   water(ms,lo*r(.9,1.08),v,r(7,15))
  cloud(103,20,29,106,362,.54);grit(0,94,18,710,1730,.079,3)
 else:
  # 삼킴 뒤 숨과 함께 퍼지는 낮은 압력, 천 소매 마찰
  cloud(0,19,43,131,482,.59);cloud(9,53,62,276,763,.48)
  cloud(24,54,53,583,1640,.25);cloud(55,40,48,100,356,.51)
  cloud(58,29,43,1130,2850,.074);grit(26,96,12,484,1430,.066,6)
 x-=x.mean()
 x*=np.minimum(1,np.arange(len(x))/22)*np.minimum(1,np.arange(len(x))[::-1]/640)**2
 target=[-26.8,-27.8,-27.2,-30.2][kind]
 for _ in range(6):
  x*=10**((target-level(x))/20)
  if max(abs(x))<.39:break
  x=.33*np.tanh(x/.33)
 return x
def pcm(x):
 b=io.BytesIO();wavfile.write(b,F,np.rint(x*32767).astype('<i2'));return b.getvalue()
def generate():
 for j,key in enumerate(('arc','frost','sip','boost')):
  for i in range(3):
   data=pcm(render(j,i))
   y=wavfile.read(io.BytesIO(data))[1].astype(float)/32768
   assert peak(y)<-6 and y[0]==y[-1]==0 and np.any(y[:220]) and len(data)<60000
   yield f'{key}_{i+1}_r8.wav',data,y
if __name__=='__main__':
 dest=Path(sys.argv[1]);dest.mkdir(exist_ok=False)
 for name,data,y in generate():
  with (dest/name).open('xb') as f:f.write(data)
