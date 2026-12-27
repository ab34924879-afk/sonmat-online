"""Offline. Verify the four CC0 HQ previews in rights/voice-inputs.csv before rendering."""
import csv,json,hashlib,subprocess,sys
from pathlib import Path
import numpy as np
from scipy import signal as sg,ndimage as nd
from scipy.io import wavfile
from sfx83 import ebu
F=48000
def read(k):
 p=Path(sys.argv[1])/(str(k)+'.mp3')
 assert hashlib.sha256(p.read_bytes()).hexdigest()==src[str(k)]
 b=subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-ac','1','-ar','48000','-f','s16le','-'])
 x=np.frombuffer(b,'<i2').astype(float)
 return x/np.max(abs(x))
def take(p):
 name=Path(p).stem
 i=int(name[-1])-1 if name[-1].isdigit() else 0
 dead='dead' in p;heavy='heavy' in p
 if 'knight' in p:
  j=2 if dead else (i+int(heavy))%3
  return 256603,[.25,3.61,6.96][j],[.91,4.18,7.57][j],(.79 if dead else .81+.034*i)
 if 'elf' in p:
  k=413177 if dead or (i+int(heavy))%2 else 413173
  return k,0,.456,.83 if dead else .895+i*.029
 j=8 if dead else (i+4 if heavy else i+9 if 'vo_m' in p else i)
 a,b=[(.08,.61),(1.08,1.48),(2.1,2.44),(3.16,3.68),(4.28,4.64),(5.41,5.89),(6.78,7.03),(7.82,8.3),(9.09,9.69),(10.44,10.87),(11.75,12.1),(12.94,13.27),(14.05,14.47)][j]
 return 643670,a,b,.76 if dead else .87+.019*i
def render(item):
 p,m=item; f,n,on,goal,pk=m[:5];k,a,b,r=take(p)
 rng=np.random.default_rng(int(hashlib.sha256(p.encode()).hexdigest()[:8],16))
 x=read(k)[int(a*F):int(b*F)]
 x=sg.sosfilt(sg.butter(2,82,fs=F,btype='high',output='sos'),x)
 x=x[np.argmax(abs(x)>.06*max(abs(x))):];x/=max(abs(x))
 t=(np.arange(n)-on)/f;dead='dead' in p
 pos=t*r*(1-(.12 if dead else .03)*np.minimum(t*3,1))
 y=np.interp(pos*F,np.arange(len(x)),x,left=0,right=0)
 y*=np.minimum(1,np.maximum(0,(len(x)/F-pos)/.03))
 if dead:
  air=sg.sosfilt(sg.butter(2,[450,2600],fs=f,btype='bandpass',output='sos'),rng.normal(size=n))
  y+=air*.23*np.exp(-((t-.54)/.245)**2)
  y*=np.exp(-1.2*t)
 y*=np.clip((t[-1]-t)/(.09 if dead else .032),0,1)*np.clip((t+.001)/.002,0,1)
 if '/vo_m' in p:
  y=np.tanh(2.1*y/(np.std(y)+1e-9))
  y*=np.clip((t[-1]-t)/.012,0,1)
 shift=int(np.argmax(abs(y)>.085*max(abs(y))))-on
 if shift>0:y=np.r_[y[shift:],np.zeros(shift)]
 elif shift<0:y=np.r_[np.zeros(-shift),y[:shift]]
 y[:on]*=np.linspace(0,1,on)
 lim=10**(min(-1.65,pk+.08)/20)
 y/=max(abs(y))
 best=999
 for j in range(12):
  g=nd.maximum_filter1d(abs(sg.resample_poly(y,4,1)).reshape(n,4).max(1),int(.006*f))
  y/=np.maximum(1,nd.gaussian_filter1d(g,int(.0008*f))/lim)
  y*=min(1,lim/max(abs(sg.resample_poly(y,4,1))))
  z=np.rint(y*32768)/32768
  l,peak=ebu(z,f);err=goal-l
  if abs(err)<best:best=abs(err);out=z;qa=[l,peak,int(np.argmax(abs(z)>.085*max(abs(z))))]
  if best<.14:break
  y*=10**(err/20)
 dst=Path(sys.argv[2])/p;dst.parent.mkdir(parents=True,exist_ok=True)
 wavfile.write(dst,f,np.rint(out*32768).astype('<i2'))
 return [p,k,a,b,r,f,n,goal,*qa,on,hashlib.sha256(dst.read_bytes()).hexdigest()]
src={r[0]:r[-1] for r in list(csv.reader(open('rights/voice-inputs.csv',encoding='utf-8-sig')))[1:]}
if __name__=='__main__':
 from multiprocessing import Pool
 with Pool(4) as pool:rows=pool.map(render,[(p,v) for p,v in json.loads(Path('tools/targets32.json').read_text()).items() if p.endswith('.wav') and '/mob/' not in p])
 with open('rights/voice659.csv','w',encoding='utf-8-sig') as f:
  csv.writer(f).writerows([['path','source','start','end','rate','Hz','frames','target LUFS','LUFS','dBTP','onset sample','target sample','sha256']]+rows)
