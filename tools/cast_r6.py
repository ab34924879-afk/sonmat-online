"""팔마리온 몬스터 주문. Python, numpy, scipy. 샘플·발진기·음계 없이 마찰, 공기, 파편을 직접 합성.
python cast_r6.py 새폴더"""
import sys,io
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy import signal as sg
F=44100
defs=[
('soul','banshee','영혼 / 숨이 번지며 멀어지는 찬 기류'),
('void','banshee2','공허 / 안쪽으로 빨려드는 압력과 낮은 파열'),
('hex','orcs','주술 / 마른 뿌리와 잎이 으스러지는 소리'),
('sand','djinn','모래 / 돌가루가 바람에 쓸리는 소리'),
('fire','fimp fspirit','화염 / 불길이 짧게 터지며 휘감는 소리'),
('ember','ashm','잿불 / 재가 흩날리며 작은 불티가 튐'),
('storm','gsham','폭풍 / 갈라지는 벼락과 낮은 천둥'),
('crystal','cgolem sboss','수정 / 두꺼운 결정이 갈라져 쏟아짐'),
('ice','iwitch iqueen fcsham fcpriest','얼음 / 얇은 얼음의 균열과 서릿바람'),
('curse','mark','저주 낙인 / 가시가 조여들다 땅에서 터짐'),
('neutral','fallback','미분류 마력탄 / 짧은 바람과 압력')]
def db(x):return 20*np.log10(max(x,1e-10))
def meter(y):
 a=np.cumsum(np.r_[0.,y*y,np.zeros(4410)])
 return db(np.sqrt(np.max(a[4410:]-a[:-4410])/4410))
def wav(y):
 b=io.BytesIO();wavfile.write(b,F,np.rint(y*32767).astype('<i2'));return b.getvalue()
def final(x,target):
 x=x-np.mean(x)
 x*=np.minimum(1,np.arange(len(x))/30)*np.minimum(1,np.arange(len(x))[::-1]/410)**2
 for i in range(6):
  x*=10**((target-meter(x))/20)
  if abs(x).max()<.58:break
  x=.49*np.tanh(x/.49)
 y=wavfile.read(io.BytesIO(wav(x)))[1].astype(float)/32768
 peak=db(abs(sg.resample_poly(y,4,1)).max())
 assert abs(meter(y)-target)<.15 and peak<=-3 and np.any(y[:220]) and not y[-1]
 return y,f'100ms RMS {meter(y):.2f} dB / {peak:.2f} dBTP / {len(y)/F:.3f}초'
def cast(j,k):
 g=np.random.default_rng(711600+j*10+k);R=g.uniform
 x=np.zeros(round(F*.348));q=[.94,1,1.065][k]
 def layer(ms,attack,tail,lo,hi,level):
  start=round(ms*44.1);n=min(len(x)-start,round(44.1*(attack+5*tail)))
  if n<24:return
  t=np.arange(n)/44.1
  z=sg.sosfilt(sg.butter(2,[lo*q,hi*q],btype='bandpass',fs=F,output='sos'),g.normal(size=n+600))[600:]
  e=np.minimum(t/attack,1)**1.4*np.exp(-np.maximum(0,t-attack)/tail)
  x[start:start+n]+=z/np.std(z)*e*level
 def grains(count,at,end,lo,hi,life,v):
  for _ in range(count):
   f=R(lo,hi)
   layer(R(at,end),R(.12,.82),R(.36,1.31)*life,f,f*R(1.51,2.55),R(.29,1)*v)
 def rush(start,width,f,v):
  layer(start,width*.59,width*.34,f,f*3.31,v)
  layer(start+width*.31,width*.34,width*.22,f*2.46,f*6.7,v*.51)
 layer(0,2,18,180,941,.122)
 if j==0:
  rush(0,191,165,.67);layer(51,101,63,626,1507,.42);layer(127,54,44,1300,2810,.126)
 elif j==1:
  layer(0,119,13,172,706,.89);layer(5,89,20,706,1419,.28)
  layer(112,6,53,68,215,1.12);layer(113,4,30,242,511,.48)
 elif j==2:
  grains(17,2,78,388,1320,5,.63);layer(10,18,43,229,661,.74)
  rush(39,167,179,.56);grains(10,86,224,721,1550,3,.29)
 elif j==3:
  rush(0,203,284,.45);grains(137,9,257,387,1840,2.1,.27)
  layer(38,116,56,1106,3118,.23);layer(88,29,44,145,341,.36)
 elif j==4:
  layer(0,14,67,94,352,1);layer(4,22,41,305,1140,.55);rush(23,155,124,.86)
  grains(41,19,233,655,1800,3,.28)
 elif j==5:
  layer(0,6,61,331,905,.44);grains(29,1,178,510,1790,3.1,.54)
  rush(48,154,257,.41);grains(12,155,284,368,1184,2.7,.33)
 elif j==6:
  layer(0,2,19,667,3530,.79);layer(4,9,71,69,232,1.03)
  for at in (6,21,47,93):layer(at,1,13,278,1411,R(.43,.87))
  layer(62,26,72,126,368,.59)
 elif j==7:
  layer(0,4,33,220,639,.73);layer(18,1.6,24,578,1570,.76)
  grains(26,11,119,682,1970,5,.59);grains(14,93,257,298,965,6,.32)
 elif j==8:
  layer(0,3,28,404,901,.57);grains(33,1,94,913,2014,2.3,.67)
  layer(31,69,64,655,2074,.38);rush(51,177,228,.49)
 elif j==9:
  grains(35,2,131,299,1250,4,.39);layer(0,97,14,242,816,.52)
  layer(95,5,62,115,325,.99);grains(21,94,155,471,1628,5,.51)
 else:
  rush(0,121,157,.81);layer(7,8,39,367,1532,.34)
  layer(53,18,64,155,408,.42)
 for delay,v in [(R(7,13),.129),(R(19,31),-.08),(R(39,59),.051)]:
  h=round(delay*44.1);x[h:]+=v*x[:-h].copy()
 x=sg.sosfilt(sg.butter(3,4290,fs=F,output='sos'),x)
 x=np.tanh(x/(np.std(x)*3.1))
 x[-2350:]*=np.linspace(1,0,2350)**2
 return final(x,-27.7)
def create(dest):
 dest.mkdir(exist_ok=False)
 rows=[];reel=[]
 for j,(n,who,what) in enumerate(defs):
  for k in range(3):
   y,info=cast(j,k);file=f'mob_{n}_{k+1}_r6.wav'
   with (dest/file).open('xb') as f:f.write(wav(y))
   rows.append((file,who,what+' / '+info))
   if k==0:reel.extend([y,np.zeros(F-len(y))])
 y=np.concatenate(reel);file='LISTEN_magic_r6.wav'
 with (dest/file).open('xb') as f:f.write(wav(y))
 rows.append((file,'청취 전용','1초씩 / '+' → '.join(n for n,_,_ in defs)))
 return rows
if __name__=='__main__':create(Path(sys.argv[1]))
