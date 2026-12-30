"""팔마리온 R4. Python 3.12 / NumPy / SciPy / imageio-ffmpeg.
python palmarion_r4.py 새폴더
검수보완_r3의 규격·공통 계측 함수 사용. 새 음원은 수식만 사용.
비교 파일에 한해 공유 폴더 내 직접 합성한 이전 효과음을 읽음."""
from pathlib import Path
import sys,io
import numpy as np
from scipy import signal
from scipy.io import wavfile
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'검수보완_r3'))
import score_r3 as prev
F=44100
pi=np.pi
sin=np.sin
exp=np.exp
def tvec(d):return np.arange(round(d*F))/F
def noise(t,lo,hi):
 z=rng.standard_normal(len(t))
 b=signal.butter(2,[lo,hi],fs=F,btype='bandpass',output='sos')
 x=signal.sosfilt(b,np.r_[z[-6000:],z])[-len(z):]
 return x/np.std(x)
def modal(t,f,dec,rat):
 y=np.zeros_like(t)
 for k,r in enumerate(rat):
  y+=sin(2*pi*f*r*t)*exp(-t*(1+.38*k)/dec)/(1+.62*k)
 return y
def env(t,a,r):
 return (1-exp(-t/a))*exp(-t/r)
def reflect(x,delay,amount):
 i=round(F*delay)
 if i<len(x):x[i:]+=amount*x[:-i].copy()
wood=(1,1.76,2.73,4.49,6.29)
steel=(1,1.398,2.19,2.95,4.16,5.57)
rock=(1,1.23,1.94,2.52,3.08,4.52)
bell=(1,1.494,2.013,2.68,3.77)
peaks={'spin':219.39,'slam':20.88,'armor_bounce':22.61,'mob_magic':30.61}
def fx(n,d,k):
 t=tvec(d); x=t*0; q=[.962,1.022,1.069][k]
 R=rng.uniform
 def hit(at,f,dec,v,mat=wood,a=.0007):
  u=np.maximum(0,t-at)
  x[:]+=v*modal(u,f*q,dec,mat)*(1-exp(-u/a))
 def grit(at,lo,hi,a,r,v):
  u=np.maximum(0,t-at)
  x[:]+=noise(t,lo,hi)*env(u,a,r)*v
 def sweep(center,width,lo,v):
  z=(t-center)/width
  x[:]+=v*(exp(-.5*z*z)*noise(t,lo,lo*2.7)+.44*exp(-1.5*(z+.33)**2)*noise(t,lo*2.5,lo*6.8)+.14*exp(-3*(z-.39)**2)*noise(t,lo*6,lo*12))
 def chips(at,num,f,mat,v):
  for i in range(num):
   s=at+R(0,.009)+.009*i+.0011*i*i
   hit(s,R(.68,1.64)*f,R(.006,.023),v*R(.4,1)/(1+i*.16),mat)
   grit(s,480,3100,.0006,.004,v*.45)
 if n=='spin':
  sweep(.062+k*.005,.028,182*q,.68);sweep(.218,.041,126*q,1.24)
  grit(.167,760,2080,.031,.044,.43);hit(.18,417,.071,.35,steel,.023)
  chips(.257,4,394,steel,.09)
 elif n=='slam':
  grit(0,95,410,.012,.076,.94);grit(.012,540,2850,.002,.032,.53)
  hit(.009,171,.084,.96,rock,.005);hit(.016,338,.041,.59,wood)
  x+=sin(2*pi*(77*q*t+2.8*(1-exp(-t*55))))*env(t,.009,.119)*1.06
  chips(.045,14,430,rock,.48);grit(.053,180,1080,.02,.13,.26)
 elif n=='mob_magic':
  sweep(.077,.048,279,.47);grit(0,220,600,.011,.095,.53)
  for i,at in enumerate([.008,.024,.029,.034,.052+k*.003,.094,.114,.162,.196]):
   grit(at,810,4280,.00048,R(.002,.009),[.36,.8,1.64,.74,.43,.51,.31,.22,.15][i])
   hit(at,322+R(-43,197),.012,.26,rock)
  grit(.027,340,1530,.001,.044,.74)
 elif n=='armor_bounce':
  grit(0,450,1770,.006,.018,.35);grit(.017,820,4100,.001,.009,.83)
  hit(.014,328,.045,.93,rock);hit(.019,782,.043,.88,steel)
  hit(.021,1102,.034,.49,steel);hit(.048+k*.007,508,.037,.38,steel)
  chips(.069,4,720,steel,.16)
 elif n=='orc_attack_3':
  grit(0,275,540,.016,.071,.82);grit(.011,700,1550,.019,.061,.41)
  x*=1+.21*sin(2*pi*(38*t+4*t*t))+.15*noise(t,9,47)
  sweep(.218,.058,114,1.15);hit(.204,232,.061,.32,wood,.012);chips(.24,4,248,wood,.18)
 elif n=='ui_click':
  hit(0,392,.008,.82);hit(.002,756,.005,.32,rock);grit(0,630,2670,.0006,.006,.47)
  hit(.012,241,.008,.29);grit(.011,310,1230,.001,.008,.16)
 elif n=='ui_open':
  hit(0,177,.023,.59);sweep(.061,.026,361,.53)
  for i in range(6):grit(.009+i*.014+R(0,.006),680,3480,.001,.008,.32)
  hit(.099,247,.018,.51);grit(.089,169,690,.006,.018,.54)
 elif n=='ui_buy':
  hit(0,261,.032,.85);grit(0,280,990,.003,.047,.48)
  for i,at in enumerate([.007,.023,.067+k*.006,.095+k*.009,.143+k*.015]):
   hit(at,R(815,1230),R(.022,.051),.66/(1+i*.12),steel)
   hit(at,417,.012,.43,wood);grit(at,770,3240,.0004,.005,.3)
  grit(.138,340,920,.01,.05,.23)
 elif n=='ui_pick':
  hit(0,243,.035,.92);sweep(.062,.029,195,.57)
  grit(.003,430,2170,.004,.074,.48);chips(.055,5,651,steel,.44)
  hit(.129+k*.005,468,.045,.5,steel)
 elif n=='door':
  hit(0,148,.047,.94);hit(.012,611,.026,.38,steel)
  grit(.001,180,1310,.002,.046,.33)
  for i in range(22):
   at=.033+.009*i+.00016*i*i
   hit(at,245+62*sin(.23*i)+R(-8,8),.014,.29*sin(pi*i/22),wood)
   grit(at,333,1260,.001,.009,.13)
  hit(.298,122,.047,1.2);grit(.292,135,792,.004,.032,.48);hit(.33,354,.019,.31,steel)
 elif n in ('tele_out','tele_in','job_open','job_change'):
  up=n in ('tele_out','job_open'); job=n.startswith('job')
  z=t/d if up else 1-t/d
  x+=(.09+sin(pi*t/d)**1.6)*((1-z)*noise(t,149,496)+z*noise(t,522,1690)*.58)
  for i,f in enumerate(([294,441,588,884] if up else [884,588,441,294])):
   hit(.004+i*d*.145,f,d*.27,.41 if job else .29,bell,.01+i*.004)
  if job:
   for i in range(11):hit(R(.01,d*.81),R(670,1470),.09,.072,steel,.006)
   if up:x*=.06+1.86*z**2
   else:hit(.013,735,.28,.86,bell,.003)
  if not up:hit(.084,147,.087,.61,rock,.02)
 elif n=='boss_appear':
  p=2*pi*(107*t+.57*exp(-t*22)+.023*sin(26*t)+.07*sin(9*t))
  x+=sum(v*sin(i*p+.016*i*sin(31*t)) for i,v in enumerate([0,.54,.99,.73,.56,.29,.18,.14,.08,.065]))*env(t,.038,.63)
  grit(0,162,740,.004,.27,.16);grit(.035,820,1510,.056,.4,.054)
  reflect(x,.112,.21);reflect(x,.18,.13)
 for delay,a in [(.009,.12),(.022,-.097),(.039,.071)]:reflect(x,delay,a)
 x=signal.sosfilt(signal.butter(3,4700,fs=F,output='sos'),x)
 if n in peaks:
  # 원래 파형의 가장 센 부분을 시간축에서 이동. 음을 끼워 넣지 않는다.
  mark=round(peaks[n]*44.1)
  width=round(F*(.025 if n=='spin' else .006))
  x*=.48+.84*exp(-.5*((np.arange(len(t))-mark)/width)**2)
  ix=np.argmax(abs(x))
  a=np.arange(len(t))
  x=np.interp(np.interp(a,[0,mark,len(t)-1],[0,ix,len(t)-1]),a,x)
 x*=prev.fade(t,.00085,min(.065,d*.18))
 x=np.tanh(x/(np.max(abs(x))*(.35 if n=='slam' else .96)))
 return x

def landscape(j):
 t=tvec(30);out=np.zeros((len(t),2));R=rng.uniform
 lo,mid,hi,air=[(106,332,870,.11),(86,230,645,.059),(95,322,822,.136),(69,210,546,.1),(145,438,958,.09),(57,182,465,.047),(48,153,423,.045),(73,191,384,.033),(91,295,632,.08)][j]
 def drift(rate):
  v=rng.normal(size=rate)
  return np.interp(t,np.linspace(0,30,rate+1),np.r_[v,v[0]])
 for a,b,v in [(lo,mid,.74),(mid,hi,.36),(hi,2750,air)]:
  m=.96+.17*np.tanh(drift(9))+.093*np.tanh(drift(27))
  shared=noise(t,a,b)*.79
  for c in range(2):out[:,c]+=v*(shared+.63*noise(t,a,b))*np.roll(m,c*8631)
 def add(at,x,p):
  prev.mix(out,at,x,p)
  if j in (2,7):
   for r,v in [(.061,.23),(.118,.13),(.201,.085),(.323,.067)]:prev.mix(out,at+r,x*v*(1 if j==7 else .37),-p*.69)
 def wash(at,d,a,b,v,p):
  u=tvec(d);z=u/d
  add(at,v*noise(u,a,b)*sin(pi*z)**2*(1+.14*sin(12*u+sin(8*u))+.07*sin(42*u)),p)
 if j==0:
  for at in [1.6,9.38,16.17,25.8]:
   p=R(-.72,.72);f=R(1490,2080)
   for k in range(rng.integers(2,5)):
    u=tvec(R(.073,.22));z=u/u[-1]
    hz=f*(1+.13*sin(z*4.7+k)+.036*sin(z*13)+.035*k)
    add(at,.142*sin(2*pi*np.cumsum(hz)/F)*sin(pi*z)**2,p)
    at+=u[-1]+R(.027,.154)
 if j==1:
  for at in [1.29,3.08,3.9,7.63,12.86,14.63,16.25,21.47,25.23,28.91]:
   p=R(-.84,.84);f=R(2020,2630)
   for k in range(rng.integers(3,8)):
    u=tvec(R(.039,.082))
    add(at,.089*(sin(2*pi*f*u+1.1*sin(82*u))+.29*noise(u,f-164,f+164))*sin(pi*u/u[-1])**2,p)
    at+=R(.094,.17)
 if j in (0,1,2,4):
  for _ in range([17,9,31,0,20][j]):
   at=R(0,30);p=R(-.83,.83)
   wash(at,R(.6,2.1),528 if j!=4 else 945,2780,.135 if j!=1 else .067,p)
   for _ in range(13 if j in (2,4) else 4):
    u=tvec(R(.014,.109))
    add(at+R(.13,1.42),noise(u,910,3610)*sin(pi*u/u[-1])**2*R(.03,.127),p)
 if j==2:
  for at in [4.26,16.83,23.24]:
   for i in range(19):
    u=tvec(.071);add(at+.017*i+.00051*i*i,.109*modal(u,197+2*i+R(-8,11),.018,wood)*sin(pi*i/19),.47)
 if j==3:
  for at in [.3,5.2,11.7,15.83,21.23,26.42]:
   d=R(3.6,6.3);p=R(-.64,.64)
   wash(at,d,89,380,.79,p);wash(at+.49,d*.81,286,1180,.62,-p)
   wash(at+1.33,d*.72,773,2960,.227,.4*p)
   for _ in range(30):
    u=tvec(R(.022,.19));add(at+R(1.75,4.27),.099*noise(u,590,2420)*sin(pi*u/u[-1])**2,R(-.9,.9))
 if j in (4,5,7,8):
  f={4:435,5:179,7:128,8:328}[j]
  for i in range(9):
   h=f*R(.83,1.26);wash(i*3.32+R(-1,1),R(3.9,8.9),h-16,h+16,.34,R(-.73,.73))
 if j==6:
  for _ in range(83):
   u=tvec(.103); f=R(280,1020)
   add(R(0,30),R(.16,.57)*env(u,.0009,.012)*(noise(u,620,2960)+.67*sin(2*pi*f*u)),R(-.83,.83))
  for at in [2.24,8.3,14.72,20.4,27.41]:wash(at,3.7,65,279,.72,.13)
 if j==7:
  for at in [2.7,10.13,11.02,21.14,27.8]:
   u=tvec(.63);f=R(470,956)
   x=env(u,.002,.083)*(sin(2*pi*(f*u+1.76*exp(-u*107)))+.29*noise(u,615,2414)*exp(-u*67))
   add(at,.81*x,R(-.7,.7))
 if j==8:
  for at in [0,6.8,11.3,19.2,25.1]:wash(at,8.8,182,742,.47,R(-.72,.72))
 return prev.space(out,.19 if j==7 else .071)
def generate(folder,guard=lambda:None):
 global rng
 folder.mkdir(exist_ok=False)
 rows=[];bank={}
 def save(name,data,use,note):
  with (folder/name).open('xb') as f:f.write(data)
  rows.append((name,use,note))
 for m,j,k,n,use,count,d,target in prev.tasks():
  if m==3:continue
  guard()
  rng=np.random.default_rng(7110400+m*10000+100*j+k)
  stem=n+(f'_{k+1}' if count>1 else '')
  x=landscape(j if m==1 else 8) if d==30 else fx(n,d,k)
  data,_,info=prev.render(x,target)[0]
  y=wavfile.read(io.BytesIO(data))[1].astype(float)/32768
  if n in peaks:assert abs(np.argmax(abs(y))/44.1-peaks[n])<.05,n
  if d==30:
   edge=np.max(abs(y[0]-y[-1]))/np.std(np.diff(y[:F],axis=0))
   assert edge<5,edge
   info+=f' / 경계 차분 {edge:.2f}σ'
  save(stem+'_r4.wav',data,use,info)
  print(stem,info,flush=True)
  if k==0:bank[n]=(m,stem,y)
 def compare(names,label,interval):
  tracks=[]
  for n in names:
   m,stem,new=bank[n]
   base=root/(f'묶음{m}' if m in (1,2) else '검수보완_r3')
   rate,old=wavfile.read(base/(stem+'.wav'));assert rate==F
   for x in (old/32768,new):
    if x.ndim==1:x=np.column_stack([x,x])
    clip=np.zeros((round(F*interval),2))
    start=round(1.35*F) if len(x)>F*20 else 0
    q=x[start:start+len(clip)-round(.13*F)].copy()
    if start:q*=prev.fade(tvec(len(q)/F),.055,.14)[:,None]
    clip[:len(q)]=q
    tracks.append(clip)
  save(label+'.wav',prev.wav(np.vstack(tracks)),'비교 전용 / 게임 제외',f'각 {interval}초씩 이전 합성본→R4 / '+','.join(names))
 compare(['spin','slam','mob_magic','armor_bounce','orc_attack_3'],'AB_전투',.95)
 compare(['ui_click','ui_open','ui_buy','ui_pick','door','tele_out','tele_in'],'AB_화면',.91)
 compare(['job_open','job_change','boss_appear'],'AB_연출',2.14)
 compare(['amb_field_day','amb_field_night','amb_forest','amb_sea','amb_desert','amb_snow','amb_lava','amb_cave','intro_wind'],'AB_공간',4.8)
 for stage in ['amb_forest','amb_cave']:
  y=bank[stage][2][:F*10].copy()*.62
  for at,n,pan,v in [(.7,'orc_attack_3',-.32,.8),(.91,'armor_bounce',.07,.86),(1.41,'spin',0,.9),(1.64,'slam',-.05,.72),(2.7,'mob_magic',.42,.84),(3.01,'armor_bounce',0,.7),(4.65,'spin',-.24,.87),(4.88,'mob_magic',.35,.93),(5.05,'slam',.09,.67),(6.64,'ui_pick',0,.76),(7.45,'tele_out',0,.83),(8.61,'tele_in',0,.82)]:
   prev.mix(y,at,bank[n][2]*v,pan)
  y*=prev.fade(tvec(10),.1,.4)[:,None]
  y*=min(1,.69/abs(y).max())
  save('MIX_'+stage+'.wav',prev.wav(y),'겹침 청취용 / 게임 제외','R4 직접 합성 환경음+전투+획득+귀환 / 오크 미승인 후보 포함')
 return rows
if __name__=='__main__':generate(Path(sys.argv[1]))
