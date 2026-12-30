"""팔마리온 R9. 외부 입력 없는 직접 합성. python natural_r9.py 새폴더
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
 g=np.random.default_rng(715900+10*kind+i);r=g.uniform
 x=np.zeros(round(F*[.235,.354,.329][kind]))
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
 if kind==0:
  # 나뭇결이 눌리는 짧은 마찰과 통목의 둔탁한 울림. 발진기 없이 난류로만 구동.
  cloud(0,.56,4.4,770,2880,.54)
  cloud(0,1.5,15,172,483,.92)
  cloud(.9,1.9,9,392,839,.59)
  cloud(r(4,7),1.1,6.7,323,662,.49)
  cloud(8,4.9,23,112,312,.41)
  grit(.2,13,11,790,2000,.21,1.1)
  cloud(12,11,26,506,1610,.118)
 elif kind==1:
  # 찬 공기가 찢어져 중심이 꺼지고 희미하게 흐트러지는 잔향
  cloud(0,2,14,540,2150,.44)
  cloud(0,11,30,180,541,.68)
  cloud(4,14,26,920,2420,.21)
  cloud(12,24,50,375,1130,.54)
  cloud(44,41,74,130,385,.42)
  cloud(72,33,47,531,1320,.15)
  # 세기가 다른 아주 짧은 산란 반사
  dry=x.copy()
  for delay in r(13,81,11):
   p=round(delay*44.1)
   x[p:]+=dry[:-p]*r(.038,.1)*(1 if g.random()>.5 else -1)
 else:
  # 발사 직전 손에서 뭉치는 눈과 얼음 가루, 뒤이어 짧게 스치는 바람
  cloud(0,4,32,390,1140,.32)
  cloud(1,21,27,800,2560,.21)
  grit(1,44,20,1080,2890,.22,1.55)
  cloud(13,47,28,182,612,.64)
  cloud(24,42,27,658,1810,.31)
  a=r(63,79)
  cloud(a,1.4,10,475,1580,.49)
  grit(a,a+30,11,1230,2880,.24,1.95)
  cloud(a+3,9,33,212,927,.67)
  cloud(a+8,15,33,1290,3410,.17)
 x-=x.mean()
 x*=np.minimum(1,np.arange(len(x))/22)*np.minimum(1,np.arange(len(x))[::-1]/640)**2
 target=[-30.5,-31.5,-28.5][kind]
 for _ in range(6):
  x*=10**((target-level(x))/20)
  if max(abs(x))<.39:break
  x=.33*np.tanh(x/.33)
 return x
def pcm(x):
 b=io.BytesIO();wavfile.write(b,F,np.rint(x*32767).astype('<i2'));return b.getvalue()
def generate():
 for j,key in enumerate(('staffwood','spiritair','frostcast')):
  for i in range(3):
   data=pcm(render(j,i))
   y=wavfile.read(io.BytesIO(data))[1].astype(float)/32768
   assert peak(y)<-6 and y[0]==y[-1]==0 and np.any(y[:220]) and len(data)<60000
   yield f'{key}_{i+1}_r9.wav',data,y
if __name__=='__main__':
 dest=Path(sys.argv[1]);dest.mkdir(exist_ok=False)
 for name,data,y in generate():
  with (dest/name).open('xb') as f:f.write(data)
