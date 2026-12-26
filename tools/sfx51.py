"""Render from scalar targets only, with no audio inputs. Python + numpy + scipy."""
from pathlib import Path
import json, numpy as np
from scipy import signal as sg
from scipy.io.wavfile import write
F=32000
def filt(x,hz,kind='bandpass'):
 return sg.sosfilt(sg.butter(2,hz,kind,fs=F,output='sos'),x)
def rms(x):return np.sqrt(np.mean(x*x)+1e-18)
def db(x):return 20*np.log10(x+1e-12)
def level(x):
 y=filt(x,48,'highpass')
 return db(rms(y+.57*filt(y,1600,'highpass')))
def stats(x):
 a=np.abs(x)
 peaks=np.maximum.reduceat(a,np.arange(0,len(a),32))
 freq=np.fft.rfftfreq(len(x),1/F)
 spec=abs(np.fft.rfft(x))**2*2/len(x)**2
 bands=[db(np.sqrt(spec[(freq>=a)&(freq<b)].sum())) for a,b in [(45,300),(300,4000),(4000,12800)]]
 return [len(x),int(np.argmax(peaks>.085*a.max())),round(db(a.max()),2),round(level(x),2),*[round(z,2) for z in bands]]
def make(item):
 name,target=item
 N,on,pk,l,*bands,goal=target
 rng=np.random.default_rng(20261227+sum((i+3)*ord(v) for i,v in enumerate(name)))
 u=rng.uniform
 y=np.zeros(N); D=N/F
 group,kind=name.split('_',1); k=kind.rstrip('123'); j=int(kind[-1]) if kind[-1].isdigit() else 1
 def add(x,t,g):
  a=round(t*F);m=min(len(x),N-a)
  if m>0:y[a:a+m]+=x[:m]*g/(np.max(abs(x))+.000001)
 def time(d):return np.arange(max(2,int(F*d)))/F
 def sine(f):return np.sin((2*np.pi/F)*np.cumsum(f))
 def ping(t,f,end,d,g,a=.0007,dec=5):
  x=time(d);add(sine(end+(f-end)*np.exp(-5*x/d))*(1-np.exp(-x/a))*np.exp(-dec*x/d),t,g)
 def grit(t,lo,hi,d,g,a=.001,dec=5):
  x=time(d);z=filt(rng.normal(size=len(x)),[lo,hi])
  add(z*(1-np.exp(-x/a))*np.exp(-dec*x/d),t,g)
 def thump(t,g,f,d):
  ping(t,f*2.55,f*.77,d,g,.001,4)
  grit(t,58,225,d,g*.85,.002,4)
  grit(t,135,920,d*.46,g*.45)
 def shards(t,m,g,h=1):
  modes={'bone':[530,940,1430,2130],'hard':[420,887,1390,2531],'metal':[380,684,1117,1834,2980],'shell':[630,1230,1870,2300]}
  d={'bone':.084,'metal':.45,'shell':.065,'hard':.135}[m]
  for i,f in enumerate(modes[m]):
   f*=h*u(.988,1.012);ping(t,f*1.03,f,d/(1+i*.18),g/(1+i*.45))
  grit(t,400,7100,.045,g*1.6)
 def gel(t,d,g,num):
  grit(t,240,5400,d,g*.65,.005)
  for i in range(num):
   a=t+d*u(0,.73);f=u(145,1380)
   ping(a,f,f*u(1.3,2.95),u(.012,.08),g*u(.12,.54),.002)
 def cry(t,who,d,g):
  # Glottal pulse train with turbulent breath, vocal resonances and an irregular release.
  f0,F1,F2,F3,rough={'beast':(338,710,1320,3000,.29),'big':(96,430,920,2010,.5),
    'small':(241,810,1650,2820,.21),'undead':(101,332,950,1950,.62),
    'boar':(142,510,1030,2700,.51),'cute':(530,990,1840,3450,.09),'insect':(213,1150,2630,4410,.68)}[who]
  x=time(d);q=x/d
  r=np.interp(x,np.arange(0,d+.01,.007),rng.normal(size=len(np.arange(0,d+.01,.007))))
  f=f0*(1 if j==1 else .81)*np.interp(q,[0,.12,.3,.65,1],[.8,1.29,1.07,.76,.45])
  f*=1+.035*np.sin(x*42)+r*.073*rough
  ph=np.cumsum(f)/F
  air=rng.normal(size=len(q))
  voice=(np.exp(-8*(ph%1))-.125)*(1+rough*np.sin(2*np.pi*ph*.49))+.075*air*(rough+q)
  voice*=1+.32*np.sin(x*2*np.pi*u(21,39))+.09*r
  z=0
  for fq,gain in [(F1,1),(F2,.56),(F3,.24)]:
   for fac,env in [(1,1-q),(.69,q)]:
    z+=gain*env*sg.lfilter(*sg.iirpeak(fq*fac,5,fs=F),voice)
  z+=.14*voice+.085*np.sin(2*np.pi*ph)
  env=(1-np.exp(-x/.009))*(1-q)**.84*(.77+.23*np.sin(10*q))
  if who=='boar':env*=.72+.28*np.sin(x*52)
  if who=='insect':env*=np.sin(x*73)**4
  add(np.tanh(z*4.3)*env,t,g)
  grit(t+d*.26,320,3900,d*.72,.16*g,d*.09,3)
 if group=='hit':
  thump(0,1,u(75,109),D*.85)
  grit(0,850,8500,.036,.56,.0002)
  if k=='slime':gel(.002,D*.87,1,23)
  elif k=='flesh':
   grit(.006,310,2100,.092,.64);grit(.017,100,610,.23,.43)
   gel(.014,.068,.18,7)
  else:
   m='metal' if k=='crit' else k
   shards(.001,m,.6,[1.03,.88,1.18][j-1])
   for i in range(2 if k!='crit' else 5):shards(.012+i*.033+u(0,.008),m,.23/(1+i),u(.68,1.6))
   if k=='crit':thump(.039,.7,65,.53);grit(.003,2500,10800,.33,.4)
 elif group=='mc':cry(0,k,D*.95,1)
 elif group=='die':
  if k in ('metal','bone','stone','insect'):
   m={'stone':'hard','insect':'shell'}.get(k,k)
   if k=='insect':cry(0,k,.5,.8)
   for i in range(15):
    t=(i/15)**.81*D*.7
    shards(t,m,.65*np.exp(-t*1.75),u(.55,1.5))
    thump(t,.66*np.exp(-t*2),u(75,172),.33)
   grit(0,73,840,D*.8,.53,.024)
  elif k=='slime':gel(0,.92,1,46);gel(.57,.65,.47,24)
  elif k=='cute':
   cry(0,k,.45,1);gel(.24,.26,.33,7)
   for i in range(3):ping(.38+i*.115,850/(i+1),370/(i+1),.19,.37/(1+i))
   ping(.49,u(2300,2900),2450,.57,.09)
  else:
   cry(0,k,D*.65,1)
   grit(.14,60,350,.82,.25,.11)
  if k!='cute':
   thump(D*.37,.76,u(59,95),D*.5);thump(D*.49,.32,105,.35)
   grit(D*.37,300,2700,.44,.17)
 elif k=='heal':
  for i,r in enumerate([1,2.01,3.98,5.33,6.02]):
   ping(i*.012,523*r,524*r,D*.91,.55/(i+1),.009,3.7)
  grit(.01,2900,9500,.95,.15,.08,3)
  for i in range(18):
   f=u(3200,8200);ping(u(.02,.49),f,f,.22,.044)
 elif k in ('charge','farrow','fire_cast'):
  x=time(D*.87);noise=rng.normal(size=len(x));q=x/x[-1]
  for i,f in enumerate([180,420,960,2100,4500,6400]):
   add(filt(noise,[f*.56,f*1.61])*np.exp(-((q-.13-i*.093)/.22)**2)*np.minimum(x*300,1),0,.71)
  ping(0,190,64,D,.61)
  if k=='charge':ping(.012,380,1450,.43,.23,.035,3)
  if k=='farrow':ping(.002,1550,480,.24,.27);grit(0,620,8000,.19,.61)
  if k=='fire_cast':
   for i in range(25):grit(u(.002,.55),950,7600,.039,u(.09,.25))
 else:
  thump(0,1,69,.66);grit(0,540,11500,.15,.76);grit(.01,58,390,D,.82,.012)
  for i in range(9):
   t=u(.01,D*.62);thump(t,.4*np.exp(-t),u(50,125),.49)
   grit(t,160,5100,.21,.41*np.exp(-t*2))
  if k=='thunder':
   for i in range(8):grit(u(0,.135),1200,10500,.025,.63)
   grit(.21,49,206,1.77,.51,.13,3)
 # Short diffuse room plus early reflections. No recorded impulse response.
 x=time(min(.46,D*.45))
 ir=filt(rng.normal(size=len(x)),[120,5600])*np.exp(-6*x/x[-1]);ir[:190]=0
 y+=sg.fftconvolve(y,ir)[:N]*(.24/np.linalg.norm(ir))
 y=filt(y,39,'highpass')
 # Match broad playback bands and reserve headroom.
 freq=np.fft.rfftfreq(2*N,1/F)
 for _ in range(5):
  delta=np.clip(np.array(bands)-stats(y)[4:],-9,9)
  eq=np.interp(freq,[0,228,405,3350,4660,13800,16000],[delta[0]]*2+[delta[1]]*2+[delta[2]]*2+[-65])
  y=np.fft.irfft(np.fft.rfft(y,2*N)*10**(eq/20))[:N]
 y*=np.minimum(1,np.arange(N)/9)*np.minimum(1,np.arange(N)[::-1]/512)
 for _ in range(3):
  shift=(on-stats(y)[1])*32
  if shift>0:y=np.r_[np.zeros(shift),y[:-shift]]
  if shift<0:y=np.r_[y[-shift:],np.zeros(-shift)];y[:16]*=np.linspace(0,1,16)
  lim=10**((pk-.65)/20)
  y*=10**((l-level(y))/20)
  from scipy.ndimage import maximum_filter1d,gaussian_filter1d
  g=gaussian_filter1d(maximum_filter1d(abs(y),321),43)
  y/=np.maximum(1,g/lim)
 y*=np.minimum(1,np.arange(N)[::-1]/320)
 # Final tuning uses only scalar loudness and presence targets.
 import subprocess,re
 from scipy.ndimage import maximum_filter1d,gaussian_filter1d
 def loud(z):
  r=subprocess.run(['ffmpeg','-nostdin','-hide_banner','-f','f32le','-ar',str(F),'-ac','1','-i','pipe:0','-af','apad=pad_dur=0.5,ebur128=peak=true','-f','null','-'],input=z.astype('<f4').tobytes(),capture_output=True,check=True)
  return float(re.search(rb'I:\s+([-0-9.]+) LUFS',r.stderr.split(b'Summary:')[-1])[1])
 if name=='mc_small1':y=np.tanh(3.2*y)
 if name=='die_cute1':y=np.tanh(1.45*y)
 best=1e6
 for it in range(9):
  # oversampled look-ahead peak protection, 3 ms smoothing
  over=sg.resample_poly(y,4,1)
  gain=gaussian_filter1d(maximum_filter1d(abs(over).reshape(-1,4).max(1),385),49)
  y/=np.maximum(1,gain/lim)
  y*=min(1,lim/abs(sg.resample_poly(y,4,1)).max())
  diff=goal-loud(y);mid=bands[1]-stats(y)[5]
  score=abs(diff)+.20*abs(mid)+.06*abs(stats(y)[6]-bands[2])
  if score<best:best=score;out=y.copy()
  if abs(diff)<.16 and abs(mid)<.6 and abs(stats(y)[6]-bands[2])<1.5:break
  if it<6:
   adj=np.clip(mid-diff,-4,4)
   hi=np.clip(bands[2]-stats(y)[6]-diff,-5,5)
   eq=np.interp(freq,[0,205,340,3500,4900,16000],[0,0,adj,adj,hi,hi])
   y=np.fft.irfft(np.fft.rfft(y,2*N)*10**(eq/20))[:N]
  y*=10**(diff/20)
 y=out
 shift=(on-stats(y)[1])*32
 if shift>0:y=np.r_[np.zeros(shift),y[:-shift]]
 if shift<0:y=np.r_[y[-shift:],np.zeros(-shift)]
 y[:8]*=np.linspace(0,1,8);y[-80:]*=np.linspace(1,0,80)
 write('audio/sfx/'+name+'.wav',F,np.rint(y*32767).astype('<i2'))
if __name__=='__main__':
 from multiprocessing import Pool
 with Pool(4) as pool:pool.map(make,json.loads(Path('tools/sfx51-targets.json').read_text()).items())
