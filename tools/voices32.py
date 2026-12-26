"""Re-edit the project's existing CC0 male grunt. No speech generation."""
from sfx83 import read,unit,ebu,envelope
import numpy as np,hashlib,json,sys
from pathlib import Path
from scipy import signal as sg,ndimage as nd
from scipy.io import wavfile
voice='audio/sonmat_new/mon_r2/orc_hurt_r2.wav'
def ingredients(p):
 return [voice]+(['audio/wep/miss_a'+p[-5]+'.wav'] if '/human_c' in p else [])
def render(item):
 p,m=item
 f,n,on,goal,peak,low,mid,high,pk,profile=m
 sr,x=read(voice)
 assert hashlib.sha256(Path(voice).read_bytes()).hexdigest()=='aaddbec434299224125e0a8781584f329c730dad3505bc8ae6ab30e1f386f569'
 rng=np.random.default_rng(int(hashlib.sha256(p.encode()).hexdigest()[:8],16))
 u=rng.uniform;name=Path(p).stem
 dead='dead' in name;heavy='heavy' in name;human='human' in name
 j=int(name[-1])-1 if not dead else 0
 rate=.81 if 'knight' in name else 1.035 if 'elf' in name else .907 if 'mage' in name else .905
 rate*=u(.967,1.036)
 t=np.arange(n)/f
 # Different cuts and speed contours retain a single performer's timbre.
 start=(.003 if dead or heavy else [.089,.026,.114,.058][j])+u(0,.009)
 speed=rate*([.97,.9,1.08,1][j] if not dead else .89)
 cursor=start+t*speed*(1.035+u(-.1,.09)*np.sin(t*18)-(.16 if dead else .054)*np.minimum(t*4,1))
 y=np.interp(cursor*sr,np.arange(len(x)),x,right=0)
 y/=max(abs(y))
 def band(a,b):
  return unit(sg.sosfilt(sg.butter(2,[a,b],btype='band',fs=f,output='sos'),rng.normal(size=n)))
 breath=.57*band(620,1230)+.26*band(1650,2700)+.12*band(3500,6500)
 breath*=.78+.22*band(12,45)
 if dead:
  # Decaying low groan into an unvoiced exhale. Last syllable uses the same recorded tail.
  slow=np.interp((.126+(t-.226)*.55)*sr,np.arange(len(x)),x,left=0,right=0)
  y+=.38*unit(slow)*np.exp(-((t-.357)/.106)**2)
  y+=breath*(.05+.32*np.exp(-((t-.51)/.23)**2))
  y*=np.exp(-t*1.8)
 elif heavy:
  y+=breath*(.055+.18*np.exp(-((t-.224)/.098)**2))
 else:y+=breath*(.04+.11*(j%2))
 if human:
  r,w=read(ingredients(p)[1])
  y+=.24*unit(np.interp(t*r*(.96+.05*j),np.arange(len(w)),w,right=0))
 y=sg.sosfilt(sg.butter(2,88,fs=f,btype='high',output='sos'),y)
 env=np.interp(np.arange(n),np.arange(len(profile))*int(.012*f),profile)
 y=y/np.maximum(.043,envelope(y,f))**.74*(.04+env)**.78
 y*=np.minimum(1,t[::-1]/(.065 if dead else .018))
 y[:on]*=np.linspace(0,1,on)
 lim=10**(min(-1.45,peak+.14)/20)
 if name in ('vo_m1','vo_m4'):
  y=np.tanh(y*1.2/np.std(y))
 y*=lim/max(abs(y))
 best=999
 for i in range(12):
  g=nd.maximum_filter1d(abs(sg.resample_poly(y,4,1)).reshape(n,4).max(1),int(.005*f))
  y/=np.maximum(1,nd.gaussian_filter1d(g,int(f*.0008))/lim)
  amp=max(abs(y));y[:on]=np.clip(y[:on],-.077*amp,.077*amp)
  a=y[on:on+int(.001*f)]
  if abs(a[0])<.09*amp:a+=np.sign(a[np.argmax(abs(a))])*(.098*amp+abs(a[0]))*np.linspace(1,0,len(a))**2
  y*=min(1,lim/max(abs(sg.resample_poly(y,4,1))))
  z=np.rint(y*32768)/32768
  l,pk=ebu(z,f);err=goal-l
  if abs(err)<best:out=z;best=abs(err)
  if best<.14:break
  y*=10**(err/20)
 dst=Path(sys.argv[1])/p;dst.parent.mkdir(parents=True,exist_ok=True)
 wavfile.write(dst,f,np.rint(out*32768).astype('<i2'))
 print(name,round(best,2),pk,int(np.argmax(abs(out)>.085*max(abs(out))))-on,flush=True)
if __name__=='__main__':
 from multiprocessing import Pool
 with Pool(5) as pool:pool.map(render,[(p,v) for p,v in json.loads(Path('tools/targets32.json').read_text()).items() if p.endswith('.wav')])
