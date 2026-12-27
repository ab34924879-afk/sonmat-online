import csv,hashlib,subprocess,re,json,numpy as np
from pathlib import Path as P
from scipy.io import wavfile
from scipy import signal as s
def measure(x,f):
 b=subprocess.run(['ffmpeg','-nostdin','-hide_banner','-threads','1','-filter_threads','1','-f','f32le','-ar',str(f),'-i','pipe:0','-af','adelay=500:all=1,apad=pad_dur=0.5,ebur128=peak=true','-f','null','-'],input=x.astype('<f4').tobytes(),capture_output=True,check=True).stderr.decode().split('Summary:')[-1]
 return [float(re.search(r'I:\s+([-\d.]+)',b)[1]),float(re.search(r'Peak:\s+([-\d.]+)',b)[1])]
F=44100
def kw(x):
 def bi(f,q,v=1,b=1):
  k=np.tan(np.pi*f/F);a=1+k/q+k*k
  return s.lfilter(np.array([v+b*k/q+k*k,2*(k*k-v),v-b*k/q+k*k])/a,[1,2*(k*k-1)/a,(1-k/q+k*k)/a],x)
 x=bi(1681.97445,.707175,1.5848647,1.25872)
 return bi(38.13547,.500327)
def roll(x,w=4410):
 z=np.cumsum(np.r_[0,x*x]);return np.sqrt(np.maximum((z[w:]-z[:-w])/w,0))
def mx(x):return 20*np.log10(max(roll(kw(x))))-.691
def stats(x):
 f=np.fft.rfftfreq(len(x),1/F);p=abs(np.fft.rfft(x))**2
 a=p[(f>=200)&(f<4000)]
 return [mx(x),*measure(x,F),np.ptp(np.flatnonzero(abs(x)>=.1*max(abs(x))))/44.1,100*p[(f>=200)&(f<1000)].sum()/p.sum(),100*p[(f>=1000)&(f<4000)].sum()/p.sum(),np.exp(np.log(a).mean())/a.mean(),np.argmax(abs(np.fft.rfft(x,F)))]
from scipy.optimize import least_squares
def design():
 t=np.arange(15324)/F
 rng=np.random.default_rng(8231)
 def noise(lo,hi):
  z=s.sosfilt(s.butter(3,[lo,hi],fs=F,btype='bandpass',output='sos'),rng.normal(size=len(t)))
  return z/z.std()
 trem=noise(26,84);air=noise(450,2260)+.22*noise(1860,3650)
 q=np.interp(t,[0,.016,.036,.071,.098,.146,.204,.26,.34],[205,248,275,273,261,201,152,106,87])
 ph=2*np.pi*np.cumsum(q*(1+.011*trem+.009*np.sin(249*t)))/F
 voice=(.43-.38*np.clip((t-.073)/.064,0,1))*np.sin(ph)+np.sin(2*ph+.47)+.44*np.sin(3*ph+1.7+1.8*np.sin(101*t))
 bright=sum(g*np.sin(i*ph+i*.63+.81*np.sin(136*t+i)) for i,g in [(4,.49),(5,.53),(6,.48),(7,.27),(8,.18),(9,.14)])
 env=np.interp(t,[0,.003,.013,.025,.048,.059,.087,.109,.133,.176,.224,.25,.265,.314],[0,.12,.52,.76,1,.89,.59,.31,.36,.24,.18,.114,.01,0])
 body=env*(1+.23*np.sin(193*t)+.065*trem)
 onset=np.exp(-((t-.044)/.003)**2)
 tail=np.clip((t-.085)/.053,0,1)
 def wave(v):
  h,n,b,c=v
  x=body*(voice+h*bright+n*air)*(1+.12*onset)*(1+tail*c)
  return np.tanh(b*x)/b
 def loss(v):
  x=wave(v);f=np.fft.rfftfreq(len(x),1/F);p=abs(np.fft.rfft(x))**2;a=p[(f>=200)&(f<4000)]
  pk=20*np.log10(abs(x).max())
  e=kw(x)**2
  return [100*p[(f>=200)&(f<1000)].sum()/p.sum()-75,100*(np.exp(np.log(a).mean())/a.mean()-.046),pk-mx(x)-10.9185,10*np.log10(e.sum()/max(roll(kw(x)))**2/4410)-.86]
 v=least_squares(loss,[.75,.18,.5,.2],bounds=([.1,.0001,.01,-.7],[2,1,4,3]),max_nfev=40).x
 x=wave(v);return x*(10**(-5/20)/max(abs(x)))
if __name__=='__main__':
 x=design();p=P('undead_d2_r8.wav');wavfile.write(p,F,np.rint(x*32768).astype('<i2'))
 x=wavfile.read(p)[1].astype(float)/32768;print(np.round(stats(x),5))
 f0=230+np.argmax(abs(np.fft.rfft(x,F))[230:311])
 with open('results.csv','w',encoding='utf-8-sig') as fp:
  w=csv.writer(fp);w.writerow(['file','K100ms','LUFS','dBTP','10% ms','200-1000 Hz %','1000-4000 Hz %','flatness 200-4000 Hz','peak Hz','fundamental band peak Hz','SHA256'])
  w.writerow([p.name,*[round(float(a),5) for a in stats(x)],f0,hashlib.sha256(p.read_bytes()).hexdigest()])
