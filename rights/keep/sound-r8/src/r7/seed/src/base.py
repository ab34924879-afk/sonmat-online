"""S2. Standalone deterministic DSP, no recorded or generated audio inputs."""
import numpy as np, scipy.signal as sg, json, csv, hashlib
from scipy.io import wavfile
from pathlib import Path
from meter import measure
root=Path(__file__).resolve().parents[1]
m=json.loads((root/'qa/baseline.json').read_text())
def synth(name,variant=0):
 f,n,on,_,goal,peak,hp=m[name+'.wav']
 rng=np.random.default_rng(int(hashlib.sha256((name+str(variant)).encode()).hexdigest()[:12],16))
 if name=='sp_thunder':n=int(1.78*f)
 gain={'sp_spring':-3,'sp_farrow':-2.5,'scorpion_attack':3,'worm_attack':4}.get(name,0)
 goal+=gain;hp+=gain
 v=variant-2
 t=np.arange(n)/f;u=rng.uniform; y=np.zeros(n)
 def env(at,d,a):
  x=np.maximum(t-at,0);return (1-np.exp(-x/a))*np.exp(-x/d)
 def air(at,d,lo,hi,g,a=.00065):
  d*=1+v*.10;hi*=1-v*.06;lo*=1+v*.07;at*=1+v*.07
  b=sg.sosfilt(sg.butter(2,[lo,hi],fs=f,btype='bandpass',output='sos'),rng.normal(size=n))
  y[:]+=b/np.std(b)*env(at,d,a)*g
 def ping(at,d,h,g,end=None,a=.0004):
  h*=1+v*.041;d*=1-v*.09;at*=1+v*.08
  e=h if end is None else end;x=np.maximum(t-at,0);r=.39*d
  y[:]+=g*np.sin(2*np.pi*(e*x+(h-e)*r*(1-np.exp(-x/r))))*env(at,d,a)
 def material(at,h,d,g,ratios=(1,1.52,2.28,3.82,5.16)):
  for i,r in enumerate(ratios):ping(at+u(0,.0006),d*u(.75,1.2)/(1+.18*i),h*r*u(.99,1.01),g/(1+i*.59))
 def crack(at,h,g):
  air(at,.004,1100,8200,g*.46,.00015);air(at,.015,350,2300,g*.35);material(at,h,.025,g)
 def gust(at,d,g,h=1):
  air(at,d*.26,115*h,920*h,g,.30*d);air(at+d*.24,d*.16,660*h,3600*h,g*.65,.25*d)
  ping(at+.12*d,.21*d,710*h,g*.22,132*h,.17*d)
 def sweep(at,d,lo,hi,g):
  # Turbulent wake with a changing spectral centre
  for i in range(11):
   b=(i+.5)/11;h=lo*(hi/lo)**(np.sin(b*np.pi*.83)**1.5)
   air(at+d*b*.69,d*.058,h*.47,min(12800,h*1.72),g*(.04+np.sin(b*np.pi)**2),d*.061)
 def grains(at,d,g,lo,hi,num):
  for _ in range(num+(variant-2)*3):
   dt=u(0,d);v=g*u(.28,1)*(1-dt/d)**.65
   h=u(lo,hi);ping(at+dt,u(.001,.007),h,v,h*u(.65,1.6),.00012)
 if name=='arrow_hit':
  crack(0,510,.73);ping(.001,.046,310,1.15,86);air(.006,.036,95,840,.52);material(.018,780,.054,.22);grains(.015,.09,.18,900,3100,14)
 elif name=='bow_release':
  air(0,.007,1100,7200,.44);ping(0,.022,882,.53,251);material(.003,389,.023,.42,(1,2.02,3.04,4.1,6.3))
  material(.016,321,.056,.27,(1,2.03,3.09));sweep(0,.175,430,3210,.69);air(.009,.028,2300,6300,.24);crack(.011,810,.46)
 elif name=='scorpion_attack':
  for a,g in [(0,.74),(.018,.28),(.058,1),(.073,.48)]:
   air(a,.006,1850,8700,g,.00015);material(a,1360,.008,g*.57)
  sweep(0,.103,700,3300,.48);grains(.012,.124,.63,2100,6900,43)
 elif name=='scorpion_hit':
  air(0,.003,1650,9000,.96,.00011);material(.001,1002,.013,.68);air(.002,.013,1030,7500,.43)
  air(.016,.004,870,6900,.35);grains(.003,.061,.72,1800,6900,26)
 elif name=='worm_attack':
  crack(.032,515,.46);ping(.024,.04,329,.73,108);sweep(0,.104,380,1480,.97);air(0,.023,280,2200,.36);grains(.002,.092,.45,320,1420,30);air(.052,.014,1440,5600,.19)
 elif name=='worm_hit':
  air(0,.036,95,670,.77);ping(.002,.047,244,1.24,68);crack(0,378,.73);grains(.004,.09,.7,390,1770,32);air(.014,.016,1150,3600,.24)
 elif name=='skill_strike':
  ping(.004,.064,227,1.48,74);air(.008,.05,92,608,.51);air(0,.012,1130,7600,.91,.00015);ping(.002,.027,389,.97,123);air(.003,.028,110,1350,.52);material(.007,1390,.021,.36);sweep(.002,.088,1180,3900,.59);grains(.022,.091,.29,730,4200,32)
 elif name=='sp_charge':
  ping(.016,.136,110,.78,402,.062);gust(.038,.24,.72);sweep(0,.27,152,1350,1.33);air(0,.063,118,460,.32);ping(.009,.074,375,.37,89);air(.12,.028,240,2000,.23)
 elif name=='sp_farrow':
  gust(.018,.245,.78,1.33);air(.051,.072,420,2740,.19,.023);air(0,.034,1440,6300,.23);sweep(.001,.163,1190,5140,1.08);grains(.002,.211,.26,1550,5700,69);air(.012,.056,265,1220,.31)
 elif name=='sp_frost':
  air(0,.106,2100,8500,.175);gust(0,.22,.5,1.9);crack(.002,1200,.48)
  for j in range(14):
   a=u(.002,.257);h=u(1180,3920);ping(a,u(.034,.113),h,.32*(1-a/.32),h*1.012,.001)
  grains(.002,.36,.35,1750,7100,47)
 elif name=='sp_heal':
  ping(0,.163,1292,.66,1288,.001);ping(0,.19,1296,.4,1293,.001)
  ping(.001,.074,3386,.35);ping(.004,.089,2060,.19);air(0,.044,2700,7500,.16)
  for j in range(6):ping(u(.012,.094),.07,u(2780,4760),.072)
 elif name=='sp_spring':
  air(0,.137,380,2850,.31,.016);air(0,.155,98,680,.29,.019);sweep(.007,.31,345,1840,.3)
  material(.009,1157,.104,.21,(1,1.98,2.74,4.03));grains(.004,.50,.21,830,3170,72)
  for _ in range(17):
   a=u(0,.36);h=u(670,2480);ping(a,u(.008,.022),h,.24*(1-a/.4),h*1.24,.002)
 elif name=='sp_thunder':
  for a,g in [(0,1),(.024,.45),(.097,.68),(.175,.33),(.321,.19)]:
   air(a,.018,530,7800,.67*g,.00025);air(a,.096,82,840,.93*g);ping(a,.108,206,1.1*g,54)
  for at,g in [(.20,.45),(.355,.37),(.56,.295),(.75,.205),(.945,.17),(1.079,.134),(1.261-v*.108,.119)]:
   a=at+u(-.032,.032)
   air(a,.199,55,266,g,.032);air(a,.168,174,691,g*.64,.055)
   air(a+.024,.098,350,1140,g*.27,.019)
  air(.026,.21,43,235,.98);grains(.002,.22,.41,910,4800,38)
 elif name=='bow_hit':
  crack(0,805,1);ping(.001,.024,427,1.3,124);air(.002,.015,320,2130,.62);material(.01,1125,.024,.32)
 elif name in ('dagger_attack','rapier_attack'):
  blade=name[0]=='d'
  if blade:
   sweep(0,.119,610,2040,1.47);air(.001,.034,360,1630,.19);air(.033,.012,1800,5200,.18)
  else:
   sweep(0,.139,2330,5620,1.1);air(0,.034,1800,9700,.17);air(.023,.021,900,2850,.31);ping(.037,.019,2720,.1,1450)
 elif name=='dagger_hit':
  ping(0,.022,248,1.75,89);air(.001,.016,108,530,.59);crack(0,902,.61);air(.003,.011,2140,4420,.24)
 elif name=='rapier_hit':
  air(0,.005,1850,9420,.97);material(0,1480,.018,.48,(1,1.86,3.22,4.71));ping(0,.018,860,.81,314);crack(.003,780,.32)
 elif name=='staff_hit':
  material(0,251,.052,1.3,(1,1.58,2.24,3.9));air(0,.019,92,530,.7);crack(.001,480,.47);ping(.002,.033,225,1,95)
 elif name=='sword_hit':
  ping(0,.035,393,1.04,106);crack(0,660,.95);material(.002,1070,.046,.7);air(.002,.02,260,1280,.49);grains(.001,.043,.32,1200,4700,14)
 else:raise ValueError(name)
 # compact early reflections and controlled decay
 for dt,g in [(.011,.084),(.019,-.056),(.032,.041),(.048,.031)]:
  lag=int(f*dt);y[lag:]+=g*y[:-lag]
 y=sg.sosfilt(sg.butter(2,55,fs=f,btype='highpass',output='sos'),y)
 y*=np.minimum(1,(t[-1]-t)/min(.025,t[-1]*.16))**2
 # retain initial offset used in the game
 def align(x):
  i=np.flatnonzero(abs(x)>.08*max(abs(x)))[0];delta=on-i
  return np.pad(x,(delta,0))[:n] if delta>=0 else np.pad(x[-delta:],(0,-delta))
 low=sg.sosfiltfilt(sg.butter(3,300,fs=f,output='sos'),y)
 y=align(y)
 low=sg.sosfiltfilt(sg.butter(3,300,fs=f,output='sos'),y)
 high=y-low
 factor=1
 for _ in range(3):
  x=high+factor*low;x=np.tanh(x/np.max(abs(x))*1.35)
  x=align(x);x[:on]=x[:on]*np.linspace(0,1,on);x[-64:]*=np.linspace(1,0,64)
  loud=measure(x,f)[0];mobile=measure(sg.sosfilt(sg.butter(2,300,'high',fs=f,output='sos'),x),f)[0]
  if abs((mobile-loud)-(hp-goal))<.55 or _==2:break
  factor=np.clip(factor*10**(((mobile-loud)-(hp-goal))/14),.42,2.85)
 x*=10**((goal-loud)/20)
 for _ in range(3):
  err=goal-measure(x,f)[0]
  if abs(err)<=.15:break
  x*=10**(err/20)
 x*=min(1,.89/np.max(abs(x)))
 return np.rint(x*32768).astype('<i2')
