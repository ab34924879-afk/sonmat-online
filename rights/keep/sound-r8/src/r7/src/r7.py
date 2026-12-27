from pathlib import Path as P
import os,sys,io,hashlib,csv
root=P(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'seed/src'))
import render6 as old
from pad import *
os.chdir(root)
F=44100
rows=list(csv.reader(open('sources.csv',encoding='utf-8-sig')))[1:]
def ref(k):
 p=root/'seed/wav'/(k+'_r6.wav')
 return wavfile.read(p)[1].astype(float)/32768
def mkref(row):
 k=P(row[0]).stem[:-3]
 os.chdir(root/'seed');P('wav').mkdir(exist_ok=True)
 p=P('wav/'+k+'_r6.wav')
 if not p.exists():old.render(next(a for a in old.rows if a[0]==str(p)))
 assert hashlib.sha256(p.read_bytes()).hexdigest()==row[2]
 os.chdir(root)
def kw(x):
 def bi(f,q,v=1,b=1):
  k=np.tan(np.pi*f/F);a=1+k/q+k*k
  return s.lfilter(np.array([v+b*k/q+k*k,2*(k*k-v),v-b*k/q+k*k])/a,[1,2*(k*k-1)/a,(1-k/q+k*k)/a],x)
 x=bi(1681.97445,.707175,1.5848647,1.25872)
 return bi(38.13547,.500327)
def roll(x,w=4410):
 z=np.cumsum(np.r_[0,x*x]);return np.sqrt(np.maximum((z[w:]-z[:-w])/w,0))
def mx(x):return 20*np.log10(max(roll(kw(x))))-.691
def times(x):
 a,b=np.flatnonzero(abs(x)>=.1*max(abs(x)))[[0,-1]]
 return np.round(np.array([a,b-a,np.argmax(abs(x))-a,np.argmax(abs(x))])/44.1,1)
def band(x):
 return s.sosfiltfilt(s.butter(4,[40,200],fs=F,btype='bandpass',output='sos'),x)
def dur(x,d):
 a=times(x)[0]*.001
 t=np.arange(len(x))/F
 return x*np.interp(t,[0,a+d-.035,a+d-.005,a+d+.015],[1,1,.67,0])
def build(k,z):
 r=np.random.default_rng(711+int(k[-1]));j=int(k[-1])
 t=np.arange(len(z))/F
 def air(l,h):
  y=s.sosfilt(s.butter(3,[l,h],fs=F,btype='bandpass',output='sos'),r.normal(size=len(t)))
  return y/np.std(y)
 if k.startswith('sp_charge'):
  low=band(z);mid=z-low
  u=np.maximum(t-.001,0)
  head=np.sin(2*np.pi*((77+j*3)*u+2.19*(1-np.exp(-u/.028))))*(1-np.exp(-u/.004))*np.exp(-u/.036)
  l=low*np.interp(t,[0,.042,.093,.145,.27,.32],[0,.23,.56,.81,.78,1.05])+max(abs(low))*1.68*head
  l+=max(abs(low))*.167*np.sin(2*np.pi*(116+j*4)*t)*np.interp(t,[0,.266,.335,.352,.368],[0,0,.1,1,0])
  l*=np.linalg.norm(low)/np.linalg.norm(l)
  mid*=np.interp(t,[0,.109,.18,.3,.34,.367],[1,1,1,1,1,0])
  l*=np.interp(t,[0,.34,.358,.367],[1,1,.85,0])
  return l+mid*[0,.886,.935,.905][j]+max(abs(low))*.155*air(247,840)*(1-np.exp(-u/.006))*np.exp(-u/.028),-33.06
 if k=='orc_fall_r3':
  x=z*np.interp(t,[0,.332,.405,.495,.565,.614,.704],[1,1,1.56,1.9,1.84,1.73,1])
  x+=max(abs(z))*.189*air(46,138)*np.interp(t,[0,.395,.457,.538,.587,.633],[0,0,.93,.63,.45,0])
  x+=max(abs(z))*.151*np.sin(2*np.pi*79*t)*np.exp(-((t-.582)/.022)**2)
  return dur(x,.604),-23.2
 if k=='undead_d2':
  q=np.interp(t,[0,.034,.071,.128,.20,.28],[160,139,133,132,109,83])
  ph=np.cumsum(q*(1+.034*np.sin(213*t)+.032*air(13,53)))/F
  env=np.interp(t,[0,.01,.048,.076,.127,.174,.213,.241,.267,.3],[0,.26,1,.75,.45,.56,.34,.23,.08,0])
  voice=sum(g*np.sin(2*np.pi*i*ph+.81*i*i) for i,g in enumerate([0,.25,1,.34,.13,.08,.12,.09,.05,.03,.08,.05,.03]))
  x=(voice+.68*air(510,1350)+.38*air(1430,2700))*env
  x+=.78*air(600,2300)*np.interp(t,[0,.031,.072,.12,.176,.232,.264],[0,.54,.23,.12,.48,.34,0])
  x+=.68*air(1350,2350)*np.exp(-((t-.059)/.029)**2)
  x*=1+.27*np.sin(2*np.pi*39*t)
  x+=air(600,1360)*np.interp(t,[0,.018,.055,.117,.152,.23,.267],[0,.53,.68,.12,.52,.15,0])
  x+=.48*air(1720,3850)*np.exp(-((t-.146)/.025)**2)
  x+=.26*air(396,1040)*np.exp(-((t-.243)/.012)**2)
  x=dur(x,.255)
  # Match the short vocal crest without raising integrated loudness
  core=x.copy();attack=np.exp(-((t-.046)/.004)**2)
  lo,hi=0.,4.
  for _ in range(8):
   a=(lo+hi)/2;x=core*(1+a*attack)
   loud,peak=measure(x/max(abs(x))*.57,F)
   if peak-loud<17.1:lo=a
   else:hi=a
  return x,-22.1
 if k.startswith('buff'):
  h,a,b=(1510,.222,.672) if j==1 else (1800,.297,.827)
  rise=np.minimum(1,t/a);dec=np.maximum(t-a,0)
  x=np.zeros(len(t))
  for ratio,g in [(1,1),(1.006,.17),(.53,.43),(.64,.33),(1.482,.22),(1.97,.152),(2.691,.066)]:
   phase=h*ratio*(t-.003*np.exp(-((t-.034)/.082)**2))
   x+=g*np.sin(2*np.pi*(phase-h*ratio*a)+np.pi/2)
  x*=rise**1.35*np.exp(-dec/(.205 if j==1 else .246))
  x+=air(410,1360)*.22*np.exp(-((t-a+.06)/.064)**2)
  x+=air(2050,4220)*.057*rise*np.exp(-dec/.101)
  if j==3:x*=1+.156*np.exp(-((t-.291)/.064)**2)
  x+=air(530,1600)*.14*np.interp(t,[0,.002,.03,.14,.22],[0,1,.64,.35,0])
  return x,(-21.7 if j==1 else -22.23)
def render(row):
 k=P(row[0]).stem[:-3];z=ref(k)
 if row[-1].endswith('dB'):x=z*10**(float(row[-1].split()[0])/20)
 else:
  x,L=build(k,z);x[:40]*=np.linspace(0,1,40);x[-730:]*=np.linspace(1,0,730)
  x=x/max(abs(x))*.58
  for _ in range(3):
   l,pk=measure(x,F);x*=10**((L-l)/20)
   if abs(l-L)<.051:break
 assert max(abs(x))<.99
 wavfile.write(row[0],F,np.rint(x*32768).astype('<i2'))
def inspect(row):
 k=P(row[0]).stem[:-3];z=ref(k);f,x=wavfile.read(row[0]);x=x.astype(float)/32768
 l,p=measure(x,F);m,q=measure(z,F)
 power=lambda x:np.linalg.norm(band(x))
 peak=int(np.argmax(abs(np.fft.rfft(x,F))))
 y=roll(band(x),441)
 return [k,m,l,round(mx(z),2),round(mx(x),2),q,p,*times(x),peak,round(20*np.log10(power(x)/power(z)),2),round((np.argmax(y)+220)/44.1,1),round(20*np.log10(max(y[:882])/max(y)),2),hashlib.sha256(P(row[0]).read_bytes()).hexdigest()]
def task(row):
 mkref(row);render(row);return inspect(row)
if __name__=='__main__':
 from multiprocessing import Pool
 P('wav').mkdir(exist_ok=True)
 with Pool(4) as pool:a=pool.map(task,rows)
 with open('qa/results.csv','w',encoding='utf-8-sig') as f:
  w=csv.writer(f);w.writerow('키 r6LUFS r7LUFS r6최대100ms r7최대100ms r6dBTP r7dBTP 시작ms 길이ms 시작대비정점ms 파일정점ms 최대주파수Hz 저역변화dB 저역10ms정점ms 첫25ms저역상대dB SHA256'.split());w.writerows(a)
 for x in a:print(*x[:-1])
