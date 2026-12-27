"""남자 목소리 25개 3차 후보. 게임에 연결하지 않은 청취 후보만 만든다.
python3 tools/voices659r3.py INPUTS OUT REFERENCE
INPUTS     rights/voice-inputs.csv의 HQ 미리듣기 네 개가 있는 폴더 (해시를 확인한다)
OUT        새 후보를 쓸 폴더
REFERENCE  이전 채택본(0922be9)의 같은 경로 파일이 있는 폴더. 음량과 대역의 기준으로 재기만 하고 소리는 섞지 않는다.

2차(voices659.py)와 다른 점
- 쓰러짐의 합성 숨소리: 기사 0, 요정 0, 법사 0.058 (2차는 모두 0.23)
- 대역별 보정: 300Hz 아래와 4kHz 위를 줄이고 500~2500Hz를 보완
- 500~2500Hz가 모자란 네 파일은 TAKE에 적은 다른 녹음 구간을 쓴다
길이, 시작 시점, 목표 음량은 2차와 같은 tools/targets32.json을 따른다."""
import csv,json,hashlib,sys,warnings
from pathlib import Path
import numpy as np
from scipy import signal as sg,ndimage as nd
from scipy.io import wavfile
import voices659 as v2
from sfx83 import ebu
F=48000
AIR={'knight':0,'elf':0,'mage':.058}
EDGE=[80,300,500,2500,4000,16000]
#        80-300    300-500  500-2500  2500-4000  4000+
LIMIT=[(-22,2),(-7,7),(0,11),(-7,4),(-20,0)]
# 2차에서 고른 녹음 구간으로는 500~2500Hz가 모자란 파일만 다른 구간을 쓴다: 번호, 시작, 끝, 속도
TAKE={'elf_m_dead':(413173,0,.456,.83),'elf_m_light2':(413173,0,.456,.924),'elf_m_light3':(413177,0,.456,.953),'mage_m_light2':(643670,15.18,15.62,.889)}
# 게임 안에서 충격음과 함께 났을 때의 음량을 이전 채택본에 맞추는 미세 조정 (LU, 허용 범위 ±0.5 안)
LIFT={'h/knight_m':-.4,'mage_m_heavy':.45,'mage_m_light':-.2}
def load(p):
 
 with warnings.catch_warnings():
  warnings.simplefilter('ignore');f,x=wavfile.read(p)
 assert x.ndim==1 and x.dtype=='int16';return f,x/32768.
def bands(x,f):
 z=np.fft.rfftfreq(len(x),1/f);b=abs(np.fft.rfft(x))**2
 return np.array([10*np.log10(2*b[(z>=a)&(z<h)].sum()/len(x)**2+1e-15) for a,h in zip(EDGE,EDGE[1:])])
def upper(x,f):
 """300Hz 이상, 가장 큰 0.4초의 음량 (이전 검수와 같은 방법)"""
 w=int(.4*f);y=np.pad(sg.sosfilt(sg.butter(4,300,'high',fs=f,output='sos'),x),(0,w))**2
 c=np.cumsum(np.r_[0,y]);return 10*np.log10(max((c[w:]-c[:-w]).max(),1e-12)/w)
def shape(x,f,g):
 """대역별 이득을 이어 붙인 부드러운 영위상 보정. 시작 시점을 옮기지 않는다."""
 z=np.fft.rfftfreq(4*len(x),1/f)
 at=np.log2([60,190,390,1100,3200,5200,12000]);gain=np.r_[g[0],g,g[4]]
 c=np.interp(np.log2(np.maximum(z,20)),at,gain)
 return np.fft.irfft(np.fft.rfft(x,4*len(x))*10**(c/20),4*len(x))[:len(x)]
def onset(x):return int(np.argmax(abs(x)>.085*max(abs(x))))
def place(y,on):
 s=onset(y)-on
 return np.r_[y[s:],np.zeros(s)] if s>0 else np.r_[np.zeros(-s),y[:s]] if s<0 else y
def level(y,f,n,on,goal,pk):
 """목표 음량에 맞추고 트루피크를 누른다. 2차와 같은 방법"""
 y=y.copy();y[:on]*=np.linspace(0,1,on)
 lim=10**(min(-1.65,pk+.08)/20);y/=max(abs(y));best=999
 for j in range(12):
  g=nd.maximum_filter1d(abs(sg.resample_poly(y,4,1)).reshape(n,4).max(1),int(.006*f))
  y/=np.maximum(1,nd.gaussian_filter1d(g,int(.0008*f))/lim)
  y*=min(1,lim/max(abs(sg.resample_poly(y,4,1))))
  z=np.rint(y*32768)/32768;l,peak=ebu(z,f)
  if abs(goal-l)<best:best=abs(goal-l);out=z,l,peak
  if best<.06:break
  y*=10**((goal-l)/20)
 return out
def render(item):
 p,m=item;f,n,on,goal,pk=m[:5];dead='dead' in p
 k,a,b,r=next((v for q,v in TAKE.items() if q in p),None) or v2.take(p)
 who=next((w for w in AIR if w in p),'')
 x=v2.read(k)[int(a*F):int(b*F)]
 x=sg.sosfilt(sg.butter(2,82,fs=F,btype='high',output='sos'),x)
 x=x[np.argmax(abs(x)>.06*max(abs(x))):];x/=max(abs(x))
 t=(np.arange(n)-on)/f
 pos=t*r*(1-(.12 if dead else .03)*np.minimum(t*3,1))
 y=np.interp(pos*F,np.arange(len(x)),x,left=0,right=0)
 y*=np.minimum(1,np.maximum(0,(len(x)/F-pos)/(.09 if dead else .03)))
 end=np.clip((t[-1]-t)/(.09 if dead else .032),0,1)*np.clip((t+.001)/.002,0,1)
 air=0
 if dead:
  rng=np.random.default_rng(int(hashlib.sha256(p.encode()).hexdigest()[:8],16))
  air=AIR[who]*np.exp(-((t-.54)/.245)**2)*sg.sosfilt(sg.butter(2,[450,2600],fs=f,btype='bandpass',output='sos'),rng.normal(size=n))
  y*=np.exp(-1.2*t);air=air*np.exp(-1.2*t)*end
 y*=end
 if '/vo_m' in p:
  y=np.tanh(2.1*y/(np.std(y)+1e-9))*np.clip((t[-1]-t)/.012,0,1)
 fr,ref=load(Path(sys.argv[3])/p);assert (fr,len(ref))==(f,n),p
 want,up=bands(ref,f),upper(ref,f);want[4]=max(want[4],want[2]-22)
 g=np.zeros(5);low=0;best=None
 # 대역을 먼저 맞추고, 그다음 300Hz 아래의 양으로 300Hz 이상 음량을 맞춘다
 lift=next((v for q,v in LIFT.items() if q in p),0)
 for step in range(22):
  s=shape(y,f,g)
  if '/vo_m' in p:s=np.tanh(1.5*s/(np.std(s)+1e-9))*np.clip((t[-1]-t)/.012,0,1)
  s/=max(abs(s));s=place((s+air)*end,on)
  z,l,peak=level(s,f,n,on,goal+lift,pk);d=upper(z,f)-up
  score=abs(d)+4*max(0,abs(d)-.8)+3*max(0,abs(goal+lift-l)-.05)+.12*abs(np.clip((want-bands(z,f))[1:3],-30,30)).sum()
  if best is None or score<best[0]:best=score,z,l,peak,d,g.copy()
  e=want-bands(z,f)
  if step==12 and best[4]<-.9 and not lift:lift=.3  # 허용 범위 ±0.5 LU 안에서 300Hz 이상을 조금 올린다
  if step<8:g[1:]+=.6*e[1:]
  g[0]+=np.clip(1.6*d,-4,4)
  g=np.array([np.clip(v,*q) for v,q in zip(g,LIMIT)])
 _,z,l,peak,d,g=best
 dst=Path(sys.argv[2])/p;dst.parent.mkdir(parents=True,exist_ok=True)
 wavfile.write(dst,f,np.rint(z*32768).astype('<i2'))
 return [p,k,a,b,r,AIR.get(who,0) if dead else '',f,n,*[round(float(v),1) for v in g],goal,l,ebu(ref,f)[0],peak,round(d,2),onset(z),on,hashlib.sha256(dst.read_bytes()).hexdigest()]
if __name__=='__main__':
 from multiprocessing import Pool
 T=[(p,v) for p,v in json.loads(Path('tools/targets32.json').read_text()).items() if p.endswith('.wav') and '/mob/' not in p]
 with Pool(4) as pool:rows=pool.map(render,T)
 with open('rights/voice659r3.csv','w',encoding='utf-8-sig',newline='') as h:
  csv.writer(h).writerows([['경로','원본 번호','시작 초','끝 초','속도','합성 숨소리 계수','Hz','샘플 수',*['보정 %s dB'%b for b in ['300 아래','300~500','500~2500','2500~4000','4000 위']],'목표 LUFS','LUFS','이전 채택본 LUFS','트루피크 dBTP','300Hz 이상 차이 dB','시작 샘플','목표 시작 샘플','SHA256']]+rows)
 for r in rows:print(r[0][6:],r[1],r[8:13],'LUFS',r[14],r[15],'TP',r[16],'300+',r[17],'on',r[18:20])
