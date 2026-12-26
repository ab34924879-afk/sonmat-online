"""Four original looping scores. Input is the duration and LUFS table only.
Python + NumPy + SciPy, FFmpeg/libmp3lame. Run from project root with an output directory.
"""
import math,sys,json,re,subprocess
from pathlib import Path
import numpy as np
from scipy import signal as s,ndimage
F=24000
pi=math.pi
# key, bars, beats/bar, modal intervals, bass degrees, melodic phrases
scores={
 'desert':(50,16,4,[0,1,4,5,7,8,10],[0,0,1,0,3,1,6,0,5,3,1,0,3,6,1,0],
 [[4,5,4,2],[3,2,1,0],[1,3,5,4],[2,1,0,-3],[5,7,6,5],[4,3,1,3],[2,1,-1,1],[0,2,1,0]]),
 'orc':(43,36,4,[0,2,3,5,7,8,10],[0,0,5,3,0,2,6,4,5,6,0,0,3,2,5,4],
 [[0,4,3,1],[2,0,-1,-3],[5,4,2,3],[1,-1,0,1],[4,6,5,3],[2,4,0,-1],[1,3,2,0],[-3,-1,1,0]]),
 'sea':(48,48,6,[0,2,4,5,7,9,10],[0,4,5,3,0,6,3,4,5,2,3,0,6,3,4,0],
 [[2,4,6,7],[8,6,4,1],[2,5,4,2],[3,5,1,0],[4,7,9,8],[6,4,3,1],[5,3,2,4],[2,-1,0,0]]),
 'volcano':(40,40,4,[0,1,3,5,7,8,10],[0,1,0,5,3,0,6,1,0,3,5,6,1,3,1,0],
 [[0,1,4,3],[5,4,1,-1],[0,-3,1,0],[2,1,-1,-3],[4,5,7,6],[5,3,1,0],[1,2,5,4],[3,1,0,-3]])}
def meter(p):
 a=subprocess.run(['ffmpeg','-hide_banner','-i',str(p),'-af','ebur128=peak=true','-f','null','-'],capture_output=True,check=True).stderr.decode().split('Summary:')[-1]
 return [float(re.search(k+r':\s+([-\d.]+)',a)[1]) for k in ['I','Peak']]
def make(zone,out):
 key,bars,beats,scale,roots,phrases=scores[zone]
 path='audio/bgm/'+zone+'.mp3';samples,goal,pk=json.loads(Path('tools/targets32.json').read_text())[path]
 rng=np.random.default_rng(639+key);u=rng.uniform
 N=round(samples*F/44100);beat=N/F/(beats*bars);mix=np.zeros((2,N))
 def hz(deg):return 440*2**((key+scale[deg%7]+12*(deg//7)-69)/12)
 def add(y,at,pan):
  a=int(at*beat*F)%N;cut=min(len(y),N-a)
  for i,vol in enumerate([math.sqrt((1-pan)/2),math.sqrt((1+pan)/2)]):
   mix[i,a:a+cut]+=vol*y[:cut];mix[i,:len(y)-cut]+=vol*y[cut:]
 def note(kind,at,d,length,vol,pan=0):
  freq=hz(d);dur=beat*length
  tail={'string':.52,'horn':.31,'reed':.19,'bass':.19,'wire':1.45,'harp':1.85,'bell':3.8}[kind]
  t=np.arange(int((dur+tail)*F))/F
  if kind in ('wire','harp','bell'):
   y=np.zeros_like(t)
   for j in range(1,12):
    ratio=[1,2.003,2.71,4.18,5.42,6.8,8.7,9.2,10.1,11,12][j-1] if kind=='bell' else j*(1+j*j*.000047)
    if freq*ratio>10200:break
    amp=(.93 if j==1 else math.sin(j*.62)/j**(.68 if kind=='wire' else 1.28))
    y+=amp*np.sin(2*pi*freq*ratio*t+u(-.18,.18))*np.exp(-(3.5+j*.91)*t/tail)
   y+=rng.normal(size=len(t))*.08*np.exp(-t*104)
   y*=np.minimum(t/.003,1)
  else:
   attack={'string':.21,'bass':.048,'horn':.109,'reed':.073}[kind]
   attack=min(attack,.43*dur)
   e=np.sin(np.minimum(1,t/attack)*pi/2)**1.5*np.exp(-np.maximum(0,t-dur)*5/tail)
   e*=.85+.14*np.sin(.2+pi*t/(dur+.05))
   y=np.zeros_like(t);voices=4 if kind=='string' else 2 if kind=='horn' else 1
   for i in range(voices):
    vib=(.001 if kind=='bass' else .0045)*np.sin(2*pi*u(4.35,5.48)*t+u(0,6))*np.minimum(t*3,1)
    phase=2*pi*freq/F*np.cumsum(1+vib+u(-.003,.003)-.018*np.exp(-t/.038))
    for j in range(1,min(14,int(9800/freq))):
     power={'bass':1.62,'string':1.14,'horn':1.38,'reed':1.89}[kind]
     amp=j**-power
     if kind=='horn':amp*=1+1.3*np.exp(-((freq*j-570)/280)**2)
     y+=amp*np.sin(j*phase+u(0,6))/math.sqrt(voices)
   if kind=='reed':y+=s.sosfilt(s.butter(2,[850,5200],fs=F,btype='band',output='sos'),rng.normal(size=len(t)))*(.065+.19*np.exp(-t/.08))
   y*=e
  y[-240:]*=np.linspace(1,0,240)
  add(y*vol*u(.92,1.06),at+u(-.015,.015),pan)
 def drum(at,freq,v,pan=0):
  t=np.arange(int(F*.88))/F;w=rng.normal(size=len(t))
  if freq:
   y=sum(np.sin(2*pi*ratio*(freq*t+1.42*(1-np.exp(-t*48))))*np.exp(-t*decay)*amp for ratio,decay,amp in [(1,6,1),(1.52,10,.42),(2.37,18,.23)])
   y+=s.sosfilt(s.butter(2,2200,fs=F,output='sos'),w)*np.exp(-t*53)*.59
  else:y=s.sosfilt(s.butter(2,4800,fs=F,btype='high',output='sos'),w)*np.exp(-t*30)
  add(y*np.minimum(1,t*580)*v,at+u(-.009,.009),pan)
 sea=zone=='sea';dark=zone in ('orc','volcano');des=zone=='desert'
 for b in range(bars):
  a=b*beats;section=b//8;r=roots[b%16];r=r if r<4 else r-7
  intensity=[.64,.94,.49,1,.79,.56][section]
  if b>=bars-2:intensity=.49
  note('bass',a,r-7,beats*.91,.28)
  chord=[r,r+4,r+7,r+(9 if b%4!=3 else 8)]
  for k,d in enumerate(chord):
   note('string',a+.044*k,d,beats-.06,.117*intensity+.03,[-.27,.42,-.49,.18][k])
  if dark and section!=2:
   for j in ([0,1.5,2.5,3.25] if zone=='orc' else [0,.75,1.5,2,3.5]):
    note('bass',a+j,r+(4 if j==1.5 else 0),.32,.21*intensity,-.16)
  if not dark or b%4 in (1,3) or section==2:
   pat=[0,1,3,2,1,3] if sea else [0,1,2,1,3,2,1,2]
   for i,k in enumerate(pat):
    if (i+b)%5==3:continue
    d=chord[k]+(7 if sea or des or section==2 else 0)
    note('wire' if des else 'harp',a+i*beats/len(pat),d,.57,(.14 if i%3 else .2)*(.86 if dark else 1),.38 if i%2 else -.38)
  if intensity>.55 or b%2==0:
   for j in ([0,3] if sea else [0,2.5] if des else [0,1.5,2,3.5]):
    drum(a+j,([88,120] if des else [57,91] if dark else [74,107])[int(j!=0)],(.53 if j==0 else .31)*intensity,u(-.21,.21))
   if b%4==3:drum(a+beats-.5,140,.21,-.38)
   if not dark or intensity>.8:
    for j in range(beats):drum(a+j+.5,0,.066*intensity,.45)
  if b%8 in [0,4] and not des:note('bell',a+.06,r+14,1,.066,.22)
  if b%2==0 and b<bars-1:
   motif=phrases[(b//2+section*3)%8]
   voice=('horn' if dark else 'reed') if section not in [2,4] else ('reed' if dark else 'string')
   shift=7 if not dark or voice=='reed' else 0
   times=([.25,2.5,4,6.5] if sea else [.18,1.5,3,5]) if b%4==0 else ([0,3.5,5,7] if sea else [.55,2.5,4,4.75])
   for j,(d,t0) in enumerate(zip(motif,times)):
    dur=(times[j+1] if j<3 else 2*beats-.32)-t0
    if j==3 and b%8==6:dur*=.58
    if des and j==1:note('reed',a+t0-.16,d+shift+1,.13,.12,-.11)
    note(voice,a+t0,d+shift,dur*.87,.21 if voice=='horn' else .265,-.105)
    if section in (1,3) and j in (0,2):note('string',a+t0+.05,d+shift-7,dur*.9,.155,.23)
 # Circular convolution keeps room reflections across the loop point.
 mono=mix.mean(0)
 for ch in range(2):
  t=np.arange(int(F*2.15))/F
  ir=s.sosfilt(s.butter(2,[160,5100],fs=F,btype='band',output='sos'),rng.normal(size=len(t)))
  ir*=np.exp(-3.4*t)*np.minimum(1,t*25);ir[:420]=0
  ir*=.38/np.linalg.norm(ir)
  wet=s.oaconvolve(mono,ir)
  mix[ch]+=wet[:N];mix[ch,:len(wet)-N]+=wet[N:]
  mix[ch]=s.sosfilt(s.butter(2,35,fs=F,btype='high',output='sos'),np.r_[mix[ch,-F:],mix[ch]])[F:]
 mix=s.resample_poly(mix,147,80,axis=1,padtype='wrap')
 if mix.shape[1]<samples:mix=np.c_[mix,mix[:,0]]
 mix=mix[:,:samples]
 dst=Path(out)/path;dst.parent.mkdir(parents=True,exist_ok=True)
 gain=.14/np.std(mix)
 for it in range(5):
  y=mix*gain;lim=10**((min(-1.8,pk+.5))/20)
  g=ndimage.maximum_filter1d(np.max(abs(y),axis=0),1101,mode='wrap')
  gaincurve=ndimage.uniform_filter1d(np.maximum(1,g/lim),771,mode='wrap')
  y/=gaincurve
  n=96;y[:,:n]*=np.linspace(0,1,n);y[:,-n:]*=np.linspace(1,0,n)
  subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar','44100','-ac','2','-i','-','-c:a','libmp3lame','-b:a','128k','-map_metadata','-1',str(dst)],input=y.T.astype('<f4').tobytes(),check=True)
  loud,peak=meter(dst)
  if abs(loud-goal)<.15 and peak<=-1:break
  gain*=10**((goal-loud)/20)
 print(zone,goal,loud,peak,flush=True)
if __name__=='__main__':
 for z in sys.argv[2:] or scores:make(z,sys.argv[1])
