from pad import *
import os,base
os.chdir(P(__file__).resolve().parents[1])
F=44100
rows=list(csv.reader(open('sources.csv',encoding='utf-8-sig')))[1:]
targets={P(r[0]).stem:list(map(float,r[1:])) for r in list(csv.reader(open('qa/replace-targets.csv',encoding='utf-8-sig')))[1:]}
def bins(x):return np.fft.rfftfreq(len(x),1/F)
def spec(x):return abs(np.fft.rfft(x))**2
def db(x,l,h):
 f=bins(x);return 10*np.log10(2*spec(x)[(f>=l)&(f<h)].sum()/len(x)+1e-25)
def filtergain(x,nodes):
 return np.fft.irfft(np.fft.rfft(x)*10**(np.interp(bins(x),*zip(*nodes))/20),len(x))
def span(x):
 q=np.flatnonzero(abs(x)>=.05*np.max(abs(x)));return (q[-1]-q[0]+1)*1000/F
def fade(x):
 x[:22]*=np.linspace(0,1,22);x[-390:]*=np.linspace(1,0,390)**2
 return x
def fixed(x,ms):
 a,b=0,2
 for _ in range(16):
  c=(a+b)/2;z=x*np.exp(-c*np.arange(len(x))/F*10)
  if span(z)>ms:a=c
  else:b=c
 return z
def bandmatch(x,weights):
 f=bins(x);idx=np.digitize(f,[200,1000,4000])
 for _ in range(4):
  e=spec(x);p=100*np.bincount(idx,weights=e)/sum(e);g=np.clip(10*np.log10(np.array(weights)/p),-15,15)
  x=fade(filtergain(x,[(0,g[0]),(165,g[0]),(240,g[1]),(855,g[1]),(1160,g[2]),(3630,g[2]),(4320,g[3])]))
 return x
def raw(k,j,r):
 _,ms,d,L,pk,cent,*rest=targets[k]
 t=np.arange(round(F*ms/1000))/F;x=np.zeros(len(t))
 def env(a,w,rise=.001):
  u=np.maximum(0,t-a);return (1-np.exp(-u/rise))*np.exp(-u/w)
 def air(a,w,l,h,g,rise=.001):
  b=s.sosfilt(s.butter(3,[l,h],btype='bandpass',fs=F,output='sos'),r.normal(size=len(t)))
  x[:]+=g*b/b.std()*env(a,w,rise)
 def ring(a,w,h,e,g,rise=.001):
  u=np.maximum(0,t-a)
  x[:]+=g*np.sin(2*np.pi*(e*u+(h-e)*w*.55*(1-np.exp(-u/(w*.55)))))*env(a,w,rise)
 if k.startswith('stone'):
  a=[0,.002,.024,.017][j]
  air(0,.026,270,1020,.32);air(a,.033,97,681,.83,.0005);air(a+.005,.015,1250,3810,.28)
  ring(a,.028,338+j*32,130,1.12);air(.046,.047,232,860,.31)
  for i in range(24):
   h=r.uniform(1250,3800);ring(r.uniform(.004,.079),.003,h,h*.9,.14,.0002)
  d=[0,139,148,129][j];L=-42.05
 elif k.startswith('orc_r'):
  a=.071 if j==2 else .021
  air(0,.077,180,1140,.33,.012);air(a,.035,247,1080,.85,.003)
  ring(a,.048,360+j*17,79,1.16);air(a+.005,.029,1060,2660,.4);air(.098,.063,212,738,.33)
  ring(.015,.043,634,230,.32)
 elif k.startswith('orc_fall'):
  air(0,.145,187,891,.14,.018);air(.035,.138,65,195,.25,.026)
  air(.182,.097,41,115,.65,.003);ring(.184,.136,127,46,1.32,.002)
  air(.195,.076,115,560,.26);air(.354,.153,41,149,.31,.007)
  ring(.379,.116,83,49,.34);air(.412,.137,70,241,.19)
 elif k.startswith('undead'):
  for i in range(9):
   a=.008+i*.019+r.uniform(-.003,.003)
   air(a,.025,425,900,.84*(1-i/11),.007)
   air(a,.014,1030,1770,.47*(1-i/11),.004)
  air(.004,.098,295,1410,.58,.019)
  air(.13,.042,490,1670,.26)
  q=np.interp(t,[0,.044,.077,.173,.26],[473,702,598,452,285])
  for i in range(5):
   phase=np.cumsum(q*(1+i*.031)*(1+.034*np.sin(t*221+i)))/F
   x+=.54*np.sin(2*np.pi*phase)*env(.001,.114,.021)
  d=257
 else:
  a=.045 if j==1 else .086
  for i in range(10):
   h=315+82*i;air(.08+i*.029,.082,h,h*1.9,.037,.026)
  for h,g in [(671,.41),(884,.41),(1244,.59),(1261,.24),(1662,.34),(2151,.27),(2982,.12)]:
   b=h*(1+.055*(j-2));u=np.maximum(t-a,0)
   w=.21+j*.023
   phase=b*(u-.058*.115*(1-np.exp(-u/.115)))
   x+=g*np.sin(2*np.pi*phase)*np.minimum(1,u/(.175 if j==1 else .258))**1.45*np.exp(-u/w)
   ring(a+.02,w,b*.979,b*1.006,g*.16,.08)
  air(a,.15,720,2370,.038,.085);air(a,.32,1240,3200,.021,.11)
  L=-22.3
 weights=np.maximum(rest[:4],.075);weights=weights/sum(weights)*100
 x=bandmatch(fade(x),weights)
 for _ in range(3):
  q=np.arange(len(x))/F
  x=bandmatch(fixed(x*np.exp(q*min(6,1.5/(ms/1000))),d),weights)
 if k.startswith(('orc_r','buff_')):
  for i in range(4):
   lev,peak=measure(x/max(abs(x))*.5,F)
   if peak-lev+L<pk+.45:break
   x=bandmatch(np.tanh(x/max(abs(x))*(1.19 if k.startswith("orc") else 1.45)),weights)
  x=bandmatch(fixed(x,d),weights)
 if k=='orc_r2_3':
  x*=np.interp(t,[.172,.197,.202,.29],[1,.94,.45,0])
 return x,L
def skill(k,j,r):
 z=base.synth(k,j).astype(float)/32768
 x=z.copy()
 def extend(ms):
  nonlocal x
  x=np.pad(x,(0,max(0,round(ms*44.1)-len(x))))
  return np.arange(len(x))/F
 if k=='sp_thunder':L=-35.5
 if k=='sp_frost':
  L=-35.7
  for _ in range(5):
   p=10**((db(x,2000,5000)-db(x,0,22051))/10)
   g=10*np.log10(.4*(1-p)/(.6*p))
   x=filtergain(x,[(0,0),(1830,0),(2030,g),(4940,g),(5220,0)])
 if k=='sp_heal':
  L=-39.4;t=extend(795);u=np.maximum(t-.14,0)
  x+=max(abs(x))*.189*np.sin(2*np.pi*(1290+(j-2)*50)*u)*(1-np.exp(-u/.085))*np.exp(-u/.267)
 if k=='sp_spring':L=-37.5
 if k=='skill_strike':
  x=filtergain(x,[(0,4),(190,5.25),(243,0),(303,-7),(22050,-7)])
  L=[0,-27.94,-27.99,-28.21][j]
 if k=='sp_charge':
  t=extend(424);x=np.pad(z,(round(.093*F),0));x=np.pad(x,(0,len(t)-len(x)))
  u=t;w=np.sin(2*np.pi*(68*u+172*u**2))*np.interp(t,[0,.04,.131,.211,.31,.38],[0,.16,.8,.52,.29,0])
  w+=s.sosfilt(s.butter(2,[53,175],fs=F,btype='bandpass',output='sos'),r.normal(size=len(t)))*np.interp(t,[0,.12,.265,.385],[0,3,3,0])
  x+=w*10**((db(z,40,200)+[0,11.6,14.6,14.5][j]-db(w,40,200))/20)
  # Taper after the rising rush. Keep low oscillations audible at the end.
  tail=np.sin(2*np.pi*(121+(j-2)*7)*t)*np.interp(t,[0,.26,.33,.37,.39],[0,0,.119,.084,0])
  x+=max(abs(x))*tail
  L=[0,-32.92,-33.19,-33.08][j]
 if k=='sp_farrow':
  t=extend(405);u=np.maximum(0,t-.049)
  w=s.sosfilt(s.butter(3,[66,196],fs=F,btype='bandpass',output='sos'),r.normal(size=len(t)))
  w=w/w.std()*(1-np.exp(-u/.035))*np.exp(-u/.101)
  x+=w*10**((db(z,40,200)+19.6-db(w,40,200))/20)
  x+=.016*s.sosfilt(s.butter(2,[496,3190],fs=F,btype='bandpass',output='sos'),r.normal(size=len(t)))*(1-np.exp(-u/.017))*np.exp(-u/.102)
  b=s.sosfilt(s.butter(2,[330,1890],fs=F,btype='bandpass',output='sos'),r.normal(size=len(t)))
  x+=max(abs(x))*.126*b/b.std()*np.interp(u,[0,.054,.121,.216,.273,.318],[0,.57,1,.56,.23,0])
  x*=np.interp(t,[0,.063,.103,.16,.28],[.56,.56,.78,1.2,1.14])
  L=-34.9
 if k=='staff_hit' or k=='dagger_hit':
  staff=k=='staff_hit';t=extend(245 if staff else 118);u=np.maximum(0,t-(.035 if staff else .019))
  for f,g in ([(1532,.17),(2358,.073)] if staff else [(4570,.19),(4651,.14)]):
   x+=max(abs(x))*g*np.sin(2*np.pi*(f+23*j)*u)*(1-np.exp(-u/.001))*np.exp(-u/(.059 if staff else .009))
  L=-32.6 if staff else -33.6
 return fade(x),L,z
def render(row):
 p=P(row[0]);k=p.stem[:-3];j=int(k[-1]);r=np.random.default_rng(int(hashlib.sha256(k.encode()).hexdigest()[:12],16))
 z=None
 if k in targets:x,L=raw(k,j,r)
 else:x,L,z=skill(k[:-2],j,r)
 x=x/max(abs(x))*.69
 for _ in range(3):
  l,pk=measure(x,F);x*=10**(min(L-l,-1.2-pk)/20)
  if abs(l-L)<.06:break
 assert max(abs(x))<1
 wavfile.write(p,F,np.rint(x*32768).astype('<i2'))
 if z is not None:return (k,*(round(db(x,l,h)-db(z,l,h),2) for l,h in [(40,200),(300,22050)]))
if __name__=='__main__':
 from multiprocessing import Pool
 with Pool(5) as pool:r=pool.map(render,rows)
 print([a for a in r if a and a[0].startswith(('skill','sp_charge','sp_farrow'))])
