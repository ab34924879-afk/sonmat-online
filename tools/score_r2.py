"""Palmarion • 합성 악보 및 렌더러. Python 3.12, numpy, scipy, imageio-ffmpeg.
python score.py 1 (묶음 번호 1~5). 같은 이름이 있으면 중단. 외부 오디오 입력 없음."""
import sys,io,csv,subprocess,re,datetime as dt
from pathlib import Path
import numpy as np
from scipy import signal as sg
from scipy.io import wavfile
import imageio_ffmpeg
F=44100
T=np.pi*2
sin=np.sin
def time(d):return np.arange(round(d*F))/F
def fade(t,a,r):return np.minimum(1,t/a).clip(0)**2*(3-2*np.minimum(1,t/a))*np.minimum(1,(t[-1]-t)/r)**2
def rms(x):return np.sqrt(np.mean(x*x))
def band(t,l,h):
 s=sg.butter(2,[l,h],fs=F,btype='bandpass',output='sos')
 x=g.normal(size=len(t))
 y=sg.sosfilt(s,np.r_[x[-9000:],x])[len(x[-9000:]):]
 return y/rms(y)
def mix(out,start,x,p=0):
 i=round(F*start)%len(out)
 if out.ndim==2 and x.ndim==1:x=x[:,None]*np.sqrt([1-p,1+p])
 n=min(len(x),len(out)-i)
 out[i:i+n]+=x[:n]
 if n<len(x):out[:len(x)-n]+=x[n:]
def space(x,k):
 y=x.copy()
 for i,d in enumerate([.037,.053,.089,.123,.179,.241,.333,.418,.536,.719,.924,1.24]):
  y+=np.roll(x[:,::-1] if i%2 else x,round(d*F),axis=0)*k*(-1)**(i//2)*np.exp(-d*2)
 return y
def ambient(j):
 t=time(30); out=np.zeros((len(t),2))
 lo,hi,mid,air=[(110,390,730,2400),(80,245,520,1300),(99,320,870,2700),(70,270,620,1750),(145,430,810,3100),(62,215,410,1050),(51,164,390,920),(68,220,480,990),(90,300,665,1580)][j]
 for l,h,v in [(lo,hi,1),(hi,mid,.46),(mid,air,.09 if j!=2 else .17)]:
  phase=g.uniform(0,T,3)
  env=1+sum(a*sin(T*n*t/30+b) for n,a,b in zip([2,5,11],[.17,.13,.07],phase))
  shared=band(t,l,h)
  for c in range(2):
   out[:,c]+=v*env*(shared*.7+band(t,l,h)*.71)
 if j in [2,3,4,5,8]:
  for i in range([0,0,36,6,17,5,0,0,6][j]):
   d={2:1.7,3:6,4:2.6,5:7,8:5}[j]*g.uniform(.7,1.3); u=time(d)
   e=sin(np.pi*u/d)**2*(1+.12*sin(26*u))
   a,b,v={2:(650,2900,.23),3:(190,920,.98),4:(900,3150,.23),5:(130,290,.57),8:(240,620,.44)}[j]
   x=band(u,a,b)*e*v
   if j==3:x+=.34*band(u,550,2200)*e**3
   mix(out,i*30/([0,0,36,6,17,5,0,0,6][j])+g.uniform(-.8,.8),x,g.uniform(-.76,.76))
 if j in [0,1,2,6,7]:
  for start in [[2.4,10.83,23.3,26.91],[.43,3.7,5.1,11,14.52,15.9,21,25.5,28.73],[5.2,19.7,27],[],[],[],sorted(g.uniform(0,30,67)),[3.77,12.28,12.91,24.4]][j]:
   pan=g.uniform(-.74,.74)
   for n in range({0:g.integers(1,4),1:g.integers(3,8)}.get(j,1)):
    u=time({0:.19,1:.058,2:.73,6:.047,7:.58}[j]*g.uniform(.76,1.23)); z=u/u[-1]
    if j==0:x=.23*sin(T*(g.uniform(1380,1950)*u+21*sin(3.9*z)+2*sin(11*z)))*sin(np.pi*z)**2
    if j==1:x=.13*sin(T*(g.uniform(2120,2350)*u+1.3*z*z))*sin(np.pi*z)**2
    if j==2:x=.33*sin(T*(219*u+5*z*z+.04*sin(110*u)))*sin(np.pi*z)**2*(1+.54*sin(137*u+4*sin(32*u)))
    if j==6:x=.39*band(u,540,2600)*np.exp(-z*6)*fade(u,.001,.004)
    if j==7:
     f=g.uniform(420,750)
     x=(sin(T*(f*u-3.3*(1-np.exp(-u*76))))+.23*sin(T*f*2.34*u))*np.exp(-u*12)*fade(u,.003,.08)*.88
    mix(out,start,x,pan);start+=u[-1]+g.uniform(.022,.072)
 if j in (4,5,7,8):
  for c in range(2):
   f=[0,0,0,0,415,182,0,129,350][j]+c*12
   out[:,c]+=.24*band(t,f-8,f+8)*(1+.5*sin(T*t/10+c))
 return space(out,.24 if j==7 else .09)
def effect(name,d):
 t=time(d); x=np.zeros(len(t)); q=g.uniform(.92,1.08)
 def body(at,f,v,r,rat=(1,1.57,2.49,3.86),a=.001):
  u=(t-at).clip(0)
  for k,h in enumerate(rat):
   x[:]+=v/(1+k*.8)*sin(T*f*q*h*u)*np.exp(-u*(1+.45*k)/r)*np.minimum(u/a,1)
 def brush(at,l,h,v,w,a):
  u=(t-at).clip(0)
  x[:]+=v*band(t,l,h)*np.exp(-u/w)*np.minimum(1,u/a)**1.6
 def arc(at,w,v,f):
  z=np.clip((t-at)/w,0,1)
  x[:]+=v*sin(np.pi*z)**2*(band(t,f,2*f)*(1-z)+band(t,f*2,6*f)*z*.54)
 if name=='ui_click':
  body(0,468,1,.009);body(.002,1120,.43,.005);brush(0,690,3600,.37,.006,.0007)
 if name=='ui_open':
  body(0,226,.58,.025);brush(0,380,3260,.43,.04,.005);arc(.013,.119,.9,465);body(.087,288,.36,.021)
 if name=='ui_buy':
  for i,at in enumerate([0,g.uniform(.032,.068),g.uniform(.11,.156)]):
   body(at,[1485,1132,1650][i],.83,.044,(1,1.83,2.41));brush(at,610,3900,.55,.008,.001);body(at,417,.68,.012)
 if name=='ui_pick':
  body(0,327,1,.038);brush(0,260,2400,.46,.066,.002);arc(.025,.17,.85,250)
  for at in [.034,.048,.11]:body(at,914,.58,.036,(1,1.44,2.81))
 if name=='door':
  body(0,146,1,.066);brush(0,170,920,.33,.048,.002)
  x+=.51*sin(T*(317*q*t-97*t*t+.057*sin(177*t)))*sin(np.pi*t/d)**2*(1+.45*sin(223*t))
  body(.255,182,.62,.034);brush(.25,300,1700,.3,.025,.003)
 if name.startswith('tele') or name.startswith('job'):
  up=name in ('tele_out','job_open')
  z=t/d if up else 1-t/d
  x+=((.04+z**1.6)*band(t,390,1820)*.42+band(t,130,510)*.38)*(.1+sin(np.pi*t/d)**1.3)
  for i,f in enumerate(([293,440,587,880] if up else [880,587,440,293])):
   body(i*d*.17,f,.25+.16*i if up else .72,d*.29,(1,2.01,2.74),.028)
  if name=='job_open':x*=.05+z**2
  if name=='job_change':body(.013,1174,.52,.28,(1,1.51,2.32))
 if name=='spin':
  brush(0,140,790,.15,.034,.002);arc(0,.166,.74,168);arc(.127,.212,1.12,142);body(.185,407,.22,.052,a=.018)
 if name=='slam':
  brush(0,68,461,.52,.113,.018);brush(.012,480,2800,.33,.042,.005)
  x+=1.4*sin(T*(61*q*t+3.8*(1-np.exp(-t*40))))*np.exp(-t*10)*np.minimum(t/.014,1)
  body(.013,188,.75,.093)
  for k in range(14):body(g.uniform(.06,.33),g.uniform(190,850),.21,.027)
 if name=='mob_magic':
  brush(0,290,1470,.43,.075,.012);arc(.014,.273,.53,243)
  for at in [.012,.026,.043,.081,.138,.145]:brush(at,850,4210,.63,.009,.001)
 if name=='armor_bounce':
  brush(0,540,3400,.42,.033,.014);body(.014,671,1,.058,(1,1.43,2.19,3.7,5.13));body(.02,1047,.68,.047);body(.068,451,.32,.043)
 if name=='orc_attack_3':
  brush(0,210,585,.57,.093,.028);brush(.01,700,1320,.21,.084,.025);arc(.087,.318,1.04,113);body(.2,236,.3,.053,a=.026)
 if name=='boss_appear':
  ph=T*(109*q*t+.44*(np.exp(-t*29)-1)+.026*sin(28*t))
  x+=sum(sin(k*ph)*v for k,v in enumerate([0,.66,1,.67,.42,.21,.13]))*(1-np.exp(-t*23))*np.exp(-1.45*t)
  brush(0,170,710,.125,.35,.003)
 x*=fade(t,.001,.024 if d>.1 else .009)
 if name in ('spin','slam','mob_magic','armor_bounce'):
  ms=dict(spin=219.39,slam=20.88,mob_magic=30.61,armor_bounce=22.61)[name]
  u=t-round(ms*44.1)/F
  x=np.tanh(x/(rms(x)*3.4))
  w=np.exp(-(u/.0014)**2)
  x=x*(1-w)+np.sign(x[round(ms*44.1)])*w*np.cos(T*740*u)
 return x
# 악보의 음높이는 각 선법의 0부터 세는 음계도, 쉼표는 - 기호
def score(j):
 beat=[.6,.81,.69,.71,.66,.78][j]
 key=[38,41,38,43,40,41][j]
 scale=[(0,1,3,5,7,8,10),(0,2,3,5,7,9,10),(0,1,4,5,7,8,10),(0,2,4,6,7,9,11),(0,2,4,5,7,9,10),(0,2,4,5,7,9,11)][j]
 roots=[
 '00150341005031345031641000153104',
 '05236541056324153602514605236541',
 '01035061031054063510541301036510'+'03560140',
 '03245143054231043521465003245140',
 '06301453031640523641502306301450'+'36041560',
 '03514340325041365031425003514340'][j]
 lines=[
 ['0--1-40-','3-21--0-','-45-310-','6-43-10-','001-4-53','1--6-43-','3-4-106-','1---0---'],
 ['4---6-5-','2-----3-','-104----','6--52---','3-60--1-','5---42--','-315--4-','2-----0-'],
 ['0-140--3','4--51-0-','36-4--31','0---1-60','41-3-540','6-51--34','1-04-1--','3--10---'],
 ['2--43-6-','4-20--1-','-234-52-','1---30--','5-64--23','42-1-60-','-3542-1-','4---0---'],
 ['4-32-060','1--34-5-','6-43-21-','-02-4---','3-5-61-3','42--0-16','5-342--1','6--10---'],
 ['2---4-32','1--0-2--','4-5-2-10','3---4---','5--4-20-','1-3-6---','-452--31','2---0---']][j]
 out=np.zeros((round(len(roots)*4*beat*F),2))
 cache={}
 def voice(at,n,b,v,p,kind):
  f=key+12*(n//7)+scale[n%7]
  hz=440*2**((f-69)/12)
  variant=int(g.integers(3)); tag=(kind,f,b,variant)
  if tag not in cache:
   dur=beat*b; u=time(dur)
   h=hz*(1+(variant-1)*.0014)
   ph=T*(u*h+.012*sin(T*(4.37+variant*.23)*u)*np.minimum(1,u*3))
   if kind in ('bow','horn','pipe'):
    amp={'bow':[1,.41,.24,.13,.09,.05],'horn':[.61,1,.62,.31,.19,.08],'pipe':[1,.19,.078,.033]}[kind]
    x=sum(a*sin(k*ph+.13*k) for k,a in enumerate(amp,1))
    if kind=='bow':x=.53*x+.34*sin(ph*1.004)+.31*sin(ph*.996+.5)+.15*sin(2.007*ph)
    x+=band(u,370,1380)*(.049 if kind=='pipe' else .025)
    x*=fade(u,min(.33 if kind=='bow' else .069,dur*.26),min(dur*.37,.43))*(.82+.18*sin(np.pi*u/dur)+.026*sin(29*u))
   elif kind=='drum':
    x=(sin(T*(68*u+1.83*(1-np.exp(-u*53))))+.42*sin(T*142*u)+.37*band(u,90,470))*np.exp(-u*7.4)*fade(u,.005,.09)
   else:
    ratios=[1,2.004,2.706,4.095] if kind=='bell' else [1,2.001,3.004,4.017,5.03]
    x=sum(sin(ph*r)*np.exp(-(1+.47*k)*u*(1.25 if kind=='bell' else 3.7))/(1+k*.94) for k,r in enumerate(ratios))
    x+=.13*band(u,390,1940)*np.exp(-u*55)
    x*=fade(u,.006,.16)
   cache[tag]=x.astype('f')
  mix(out,at*beat+g.uniform(-.011,.011),cache[tag]*v*g.uniform(.92,1.06),p)
 for i,r in enumerate(map(int,roots)):
  a=i*4; base=r if r<4 else r-7
  v=.84+.14*sin(T*i/len(roots)*2+.34)
  voice(a,base,4.65,.58,0,'bow')
  for k,step in enumerate([4,9,11]):
   if k==2 and i%8 in (0,7):continue
   voice(a+.08*k,base+step,4.59,v*[.37,.32,.23][k],[-.5,.54,-.26][k],'bow')
  if j==0:
   for z in ([0,1.5,2.25,3.5] if i%4==3 else [0,2,2.75]):
    voice(a+z,0,1.35,.91 if z==0 else .51,.08,'drum')
   for z in [0,.75,1.5,2,3.25]:voice(a+z,base+(4 if z==1.5 else 0),.69,.8,-.27,'horn')
  if j>=2:
   pattern=[[0,4,7,9,11,4],[0,7,9,11,9,4],[0,4,9,7,11,9],[0,7,4,9,11,7]][j-2]
   for k,z in enumerate([[0,.75,1.5,2,2.5,3.5],[0,.5,1.5,2,3,3.5],[0,1,1.5,2.25,3,3.5],[0,1,1.5,2,3,3.5]][j-2]):
    if i%4==3 and k>=4:break
    voice(a+z,base+pattern[k]+(2 if i%8==5 and k==3 else 0),1.85,(.77 if j==2 else .46)*v,(-1)**k*.45,'pluck')
  if j in (1,5) and i in (1,6,13,17,22,29):voice(a+1.5,base+18,4,.23,.58,'bell')
  if i%8==7 or (j==1 and i%4==0):continue
  line=lines[(i+([0,3,5,0,2][i//8]))%8]
  notes=[(k,int(n)) for k,n in enumerate(line) if n!='-']
  for idx,(k,n) in enumerate(notes):
   end=notes[idx+1][0] if idx+1<len(notes) else 8
   kind=['horn','bow','pluck','pipe','pluck','bow'][j]
   if i//8==2 and j in (2,4,5):kind=['pipe','bow','pluck'][j-2]
   if k in (0,4):
    n=min([r+b+w for b in (0,2,4) for w in (-7,0,7)],key=lambda z:abs(n-z))
   voice(a+k*.5,n+(7 if j==0 else 14),2.3 if kind=='pluck' else (end-k)*.5+.14,[.74,.43,.73,.54,.68,.44][j]*v,.13,kind)
  if i//8==2:voice(a+2,base+11,2.3,.32,-.44,'bow')
 out=space(out,.23 if j==1 else .145)
 return sg.sosfilt(sg.butter(2,1090,fs=F,output='sos'),np.vstack([out[-1000:],out]),axis=0)[1000:]
ff=imageio_ffmpeg.get_ffmpeg_exe()
def run(data,args):
 return subprocess.run([ff,'-hide_banner','-threads','1','-filter_threads','1','-i','pipe:0']+args,input=data,capture_output=True,check=True,creationflags=0x08000000)
def meter(data):
 log=run(data,['-af','ebur128=peak=true','-f','null','-']).stderr.decode(errors='ignore')
 s=log.split('Summary:')[-1]
 return float(re.search(r'I:\s+([-\d.]+)',s)[1]),float(re.search(r'Peak:\s+([-\d.]+)',s)[1]),max(map(float,re.findall(r'M:\s*([-\d.]+)',log)),default=-99)
def wav(x):
 b=io.BytesIO();wavfile.write(b,F,np.rint(x*32767).astype('<i2'));return b.getvalue()
def db(x):return 20*np.log10(x)
def loud(x):
 a=np.cumsum(np.r_[0,x*x,np.zeros(4410)])
 return db(np.sqrt(np.max(a[4410:]-a[:-4410])/4410))
def render(x,target):
 if x.ndim==1:
  x*=10**((target-loud(x))/20)
  assert abs(x).max()<.69,abs(x).max()
  b=wav(x); y=wavfile.read(io.BytesIO(b))[1]/32768
  p=db(abs(sg.resample_poly(y,4,1)).max())
  assert p<=-3 and abs(loud(y)-target)<.1 and len(b)<200000 and np.any(y[:220]) and y[-1]==0
  return [(b,'wav',f'100ms {loud(y):.2f} dB / {p:.2f} dBTP / 피크 {abs(y).argmax()/44.1:.2f} ms')]
 music=target==-17
 x/=rms(x)*7
 for i in range(7):
  x=np.tanh(x*1.5)/1.5 if i<3 else np.tanh(x*2.4)/2.4
  m,p,h=meter(wav(x))
  x*=10**((target-m)/20)
  if abs(x).max()<(.67 if music else .485):break
 assert abs(x).max()<(.808 if music else .49),abs(x).max()
 b=wav(x); result=[]
 for ext in (['wav','mp3'] if music else ['wav']):
  if ext=='mp3':
   import tempfile
   with tempfile.TemporaryDirectory() as tmp:
    path=Path(tmp)/'loop.mp3'
    run(b,['-c:a','libmp3lame','-b:a','128k',str(path)])
    b=path.read_bytes()
  m,p,h=meter(b)
  assert abs(m-target)<=1 and p<=(-1.5 if music else -6) and len(b)<(25000000 if music else 6000000) and (music or h-m<=6),(m,p,h)
  result.append((b,ext,f'{m} LUFS / {p} dBTP / 최대 M {h} LUFS / {len(x)/F:.2f}초'))
 return result
items={1:[('amb_'+n,u,1,30,-24) for n,u in zip('field_day field_night forest sea desert snow lava cave'.split(),'들판낮_바람과새 들판밤_바람과풀벌레 숲_잎과나무 항구_파도 사막_모래 설원_눈바람 화산_불씨 던전_물방울'.split())],
2:[('ui_click','버튼_목재',3,.054,-35.7),('ui_open','창_책장',1,.148,-32.6),('ui_buy','상점_동전',3,.29,-26.7),('ui_pick','장비습득_가죽과쇠',3,.28,-25.4),('door','문_경첩',2,.397,-33.6),('tele_out','순간이동출발',1,.69,-27.3),('tele_in','순간이동도착',1,.49,-24.9)],
3:[('bgm_'+n,u,1,0,-17) for n,u in zip('boss frost desert town_dawn town_sand town_frost'.split(),'보스전_금관과북 서리왕국_현과종 사막_발현과저음현 여명마을_피리 붉은모래마을_발현 서리성마을_현과종'.split())],
4:[('spin','회전',3,.4,-25.8),('slam','내려찍기',3,.59,-16.3),('mob_magic','몬스터마법',3,.34,-27.7),('armor_bounce','갑옷튕김',3,.342,-24.2),('orc_attack_3','오크공격_비성대바람',1,.47,-26)],
5:[('job_open','전직시작',1,1.5,-27.4),('job_change','전직변화',1,.8,-27.1),('boss_appear','보스등장',1,1.93,-22),('intro_wind','오프닝_하늘',1,30,-24)]}
def tasks():
 for m,rows in items.items():
  for j,(name,use,count,d,target) in enumerate(rows):
   for k in range(count):yield m,j,k,name,use,count,d,target
def build(row):
 global g
 m,j,k,name,use,count,d,target=row
 g=np.random.default_rng(708000+m*1000+j*10+k)
 x=ambient(j if m==1 else 8) if d==30 else score(j) if m==3 else effect(name,d)
 return render(x,target)
def write(row):
 m,j,k,name,use,count,d,target=row
 dest=Path(__file__).resolve().parent
 folder=dest/f'묶음{m}';folder.mkdir(exist_ok=True)
 stem=name+(f'_{k+1}' if count>1 else '')
 files=[]
 for data,ext,info in build(row):
  path=folder/(stem+'.'+ext)
  with path.open('xb') as f:f.write(data)
  print(path.name,info,flush=True)
  files.append((path,use,info))
 return files
if __name__=='__main__':
 for row in tasks():
  if row[0]==int(sys.argv[1]):write(row)
