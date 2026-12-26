"""Render replacement effects from verified game assets and generated Foley.
Run from repo root with Python, NumPy, SciPy and FFmpeg. No reference recordings needed.
"""
from pathlib import Path
import hashlib,csv,json,re,subprocess,sys
import numpy as np
from scipy import signal as sg, ndimage as nd
from scipy.io import wavfile
def read(p):
 f,x=wavfile.read(p);assert x.ndim==1 and x.dtype=='int16';return f,x/32768.
def ebu(x,f):
 r=subprocess.run(['ffmpeg','-nostdin','-hide_banner','-threads','1','-filter_threads','1','-f','f32le','-ar',str(f),'-i','pipe:0','-af','apad=pad_dur=0.5,ebur128=peak=true','-f','null','-'],input=x.astype('<f4').tobytes(),capture_output=True,check=True).stderr.decode().split('Summary:')[-1]
 return [float(re.search(k+r':\s+([-\d.]+)',r)[1]) for k in ['I','Peak']]
def bands(x,f):
 z=np.fft.rfftfreq(len(x),1/f);b=2*abs(np.fft.rfft(x)/len(x))**2
 return np.array([10*np.log10(1e-12+b[(z>=a)&(z<h)].sum()) for a,h in [(40,300),(300,4000),(4000,15000)]])
def onset(x,f):return int(np.argmax(abs(x)>.085*max(abs(x))))
def envelope(x,f):
 return np.sqrt(np.maximum(nd.uniform_filter1d(x*x,int(.009*f)),1e-14))
def unit(x):return x/(np.sqrt(np.mean(x*x))+1e-10)
def detail(x,f):
 z=np.fft.rfftfreq(len(x),1/f)
 b=2*abs(np.fft.rfft(x)/len(x))**2
 return np.array([10*np.log10(1e-12+b[(z>=a)&(z<h)].sum()) for a,h in [(40,130),(130,300),(300,680),(680,1250),(1250,2000),(2000,4000),(4000,7600),(7600,15000)]])
def render(item):
 p,m=item;f,n,on,goal,pk,lo,mid,hi,peak,shape=m['target']
 name=Path(p).stem
 rng=np.random.default_rng(int(hashlib.sha256(p.encode()).hexdigest()[:8],16))
 t=np.arange(n)/f
 u=rng.uniform
 def noise(a,b):
  return unit(sg.sosfilt(sg.butter(2,[a,b],fs=f,btype='band',output='sos'),rng.normal(size=n)))
 def tone(freq,drop=0):
  return np.sin(2*np.pi*(freq*t+drop*.042*(1-np.exp(-t/.042))))
 def decay(d,delay=0):
  a=np.maximum(t-delay,0);return np.minimum(a*1800,1)*np.exp(-a/d)
 def layer(path,rate,delay):
  assert hashlib.sha256(Path(path).read_bytes()).hexdigest()==m['inputs'][path]
  sr,x=read(path);x=x[max(0,int(np.argmax(abs(x)>.04*max(abs(x))))-int(sr*.001)):]
  speed=rate*sr/f
  if speed>1.05:x=sg.sosfilt(sg.butter(6,.92/speed,output='sos'),x)
  return unit(np.interp((t-delay)*f*speed,np.arange(len(x)),x,left=0,right=0))
 def impacts(count,bottom,upper):
  a=np.zeros(n)
  for j in range(count):
   freq=u(bottom,upper);delay=u(0,.7*n/f)
   a+=tone(freq)*decay(u(.006,.044),delay)*u(.2,1)
  return unit(a)
 kind=m['family'];src=list(m['inputs'])
 rate={'over':.85,'staff':.85,'two':.76,'thrust':1.15,'dagger':1.21,'spirit':.81,'giant':.75,'stone':.86,'insect':1.15,'wolf':1.07}.get(kind,1.)
 x=layer(src[0],rate*u(.93,1.08),0)
 if len(src)>1:x+=layer(src[1],u(.76,1.21),u(.006,.041))*(.48 if kind!='voice' else .08)
 if kind in ('back','side','two','over','staff','thrust','dagger','bow'):
  base={'staff':390,'two':510,'over':670,'thrust':1470,'side':1020,'back':890,'dagger':1940,'bow':1290}[kind]*u(.85,1.18)
  wind=noise(base*.55,base*2.2)
  sweep=np.interp(t*(1.22-.33*t/t[-1]),t,wind,right=0)
  x+=.85*sweep+.31*noise(160,760)
  if kind=='staff':x+=1.4*decay(.029,.048)*(tone(410,50)+.4*tone(865))
  elif kind=='bow':x+=decay(.054,.012)*(tone(436,125)+.65*tone(1300,170))
  else:x+=.32*noise(2400,7300)
 elif kind in ('metal','great','fail','break'):
  root=u(545,895) if kind!='great' else u(330,510)
  for j,mult in enumerate([1,1.47,2.18,3.66,5.38]):
   x+=tone(root*mult,u(8,32))*decay(.19/(1+j*.32),.002)*(.45 if kind!='fail' else .82)
  x+=2.6*decay(.032)*(tone(105,143)+noise(450,3500))
  if kind=='break':x+=1.65*impacts(34,1280,9500)+.42*noise(2000,9100)
 elif kind in ('golem','stone','shell'):
  x+=.54*impacts(18,350,3800)+1.6*tone(u(80,164),190)*decay(.058)
  x+=noise(370,5500)*(.22+1.6*decay(.044))
 elif kind=='snow':
  x=.67*x+.8*noise(450,2200)+.4*noise(3300,9000)
  x*=.35+np.abs(noise(30,190))
  x+=.38*impacts(45,1250,6200)
 elif kind=='fire':
  x+=.76*noise(130,1050)+.27*noise(1300,5100)
  x+=noise(4000,11000)*nd.gaussian_filter1d((rng.random(n)>.997)*38.,5)
  if 'hit' in name or 'd1' in name:x+=2.5*tone(79,240)*decay(.064)
 elif kind=='spirit':
  x+=.54*noise(420,1830)
  x+=.6*tone(u(420,640),-140)+.3*tone(u(860,1140),160)
  if 'hit' in name:x+=3.2*decay(.057)*(noise(230,3100)+tone(90,250))
  x=sg.fftconvolve(x,np.r_[1.,rng.normal(size=int(f*.22))*.018*np.exp(-np.arange(int(f*.22))/(f*.048))])[:n]
 elif kind=='slime':
  for j in range(11):
   a=t-u(0,t[-1]*.76);x+=np.sin(6.28*(u(210,790)*a+u(-1800,7100)*a*a))*np.exp(-((a-.011)/.008)**2)
 elif kind in ('insect','lizard'):
  x+=noise(840,5800)*(.5+.42*np.sin(t*6.28*u(32,64)))**3
  x+=.38*impacts(14,810,4300)
 elif kind=='bolt':x+=.74*tone(820,920)*decay(.095)+.36*noise(1900,7300)
 elif kind!='voice':x+=.22*noise(150,1900)+.18*noise(2100,6700)
 # Impose a coarse intensity curve only. No old PCM, phase or frequency bins.
 target=np.interp(np.arange(n),np.arange(len(shape))*int(.012*f),shape)
 target=np.maximum(target,.52*np.exp(-((np.arange(n)-peak)/(.005*f))**2))
 x=unit(x)
 x=x/(envelope(x,f)+.11)*target
 x-=x.mean()
 freq=np.fft.rfftfreq(n,1/f)
 wanted=np.array([lo,mid,hi]);lim=10**(min(-1.2,pk+.18)/20)
 def edge(y):
  y=y.copy()
  y[:on]=np.clip(y[:on],-.079*max(abs(y)),.079*max(abs(y)))
  y[:on]*=np.minimum(1,np.arange(on)/(.001*f))
  # Smooth onset using a short raised pulse with the first transient's polarity.
  a=y[on:on+int(f*.0012)]
  if abs(a[0])<.09*max(abs(y)):
   a+=np.sign(a[np.argmax(abs(a))])*(.098*max(abs(y))+abs(a[0]))*np.linspace(1,0,len(a))**2
  y[-int(.005*f):]*=np.linspace(1,0,int(.005*f))
  return y
 x*=10**((mid-bands(x,f)[1])/20)
 best=999
 for i in range(9):
  if 'detail' in m:
   err=m['detail']-detail(x,f)
   adj=np.clip(err-np.median(err[2:6]),-11,11)*.93
   eq=np.interp(freq,[0,32,94,165,255,363,580,770,1100,1370,1770,2240,3700,4370,6990,8360,14500,f/2],[-36,*np.repeat(adj,2),adj[-1]])
  else:
   err=wanted-bands(x,f)
   adj=np.clip(err-err[1],-10,10)*.85
   eq=np.interp(freq,[0,30,205,360,3550,4650,15000,f/2],[-36,adj[0],adj[0],0,0,adj[2],adj[2],adj[2]])
  x=np.fft.irfft(np.fft.rfft(x)*10**(eq/20),n)
  if 'balance' in m:
   # Match energy proportions of the 100ms EBU loudness blocks.
   step=f//10
   energy=np.add.reduceat(x*x,np.arange(0,n,step))/sum(x*x)
   gain=np.sqrt(np.maximum(m['balance'],.000001)/(energy+1e-12))
   x*=nd.uniform_filter1d(np.repeat(gain.clip(.25,3),step)[:n],int(.008*f))
  x=edge(x)
  overs=sg.resample_poly(x,4,1)
  g=nd.maximum_filter1d(abs(overs).reshape(n,4).max(axis=1),int(f*.007))
  x/=np.maximum(1,nd.gaussian_filter1d(g,int(f*.0009))/lim)
  if 'detail' in m:
   amp=max(abs(x))
   if amp<lim*.89:
    j=np.argmax(abs(x))
    x*=1+min(.7,lim*.965/amp-1)*np.exp(-((np.arange(n)-j)/(.00093*f))**2)
  if 'balance' in m:
   x*=np.minimum(1,np.arange(n)[::-1]/(.006*f))
  x[:on]=np.clip(x[:on],-.079*max(abs(x)),.079*max(abs(x)))
  x*=min(1,lim/max(abs(sg.resample_poly(x,4,1))))
  y=np.rint(x*32768)/32768
  l,tp=ebu(y,f);delta=goal-l;dev=abs(wanted-bands(y,f))
  cost=abs(delta)+.11*dev[1]+.035*(dev[0]+dev[2])+2*max(0,tp+.95)
  if cost<best:out=y.copy();best=cost
  if abs(delta)<.15 and dev[1]<(.5 if 'detail' in m else .95) and max(dev)<(1.3 if 'detail' in m else 2.1):break
  x*=10**(delta/20)
 return f,out
def build(item):
 f,x=render(item)
 path=Path(sys.argv[1])/item[0];path.parent.mkdir(parents=True,exist_ok=True)
 wavfile.write(path,f,np.rint(x*32768).astype('<i2'))
if __name__=='__main__':
 from multiprocessing import Pool
 if len(sys.argv)!=2:raise SystemExit('Usage: python tools/sfx83.py OUTPUT_DIRECTORY')
 with Pool(5) as pool:pool.map(build,json.loads(Path('tools/sfx83.json').read_text()).items(),chunksize=1)
