"""Run in the project root. Render four gray wolf variants from listed inputs only."""
from pathlib import Path
import numpy as np, json, subprocess, re
from scipy.io import wavfile
from scipy import signal as sg,ndimage
F=44100
def levels(x):
 p=subprocess.run(['ffmpeg','-nostdin','-hide_banner','-f','f32le','-ar','44100','-ac','1','-i','pipe:0','-af','apad=pad_dur=0.5,ebur128=peak=true','-f','null','-'],input=x.astype('<f4').tobytes(),capture_output=True,check=True).stderr.decode().split('Summary:')[-1]
 return [float(re.search(k+r':\s+([-\d.]+)',p)[1]) for k in ['I','Peak']]
def bands(x):
 f=np.fft.rfftfreq(len(x),1/F);v=2*abs(np.fft.rfft(x)/len(x))**2
 return np.array([10*np.log10(1e-12+v[(f>=a)&(f<b)].sum())for a,b in [(40,300),(300,4000),(4000,15000)]])
def onset(x):return np.argmax(abs(x)>.085*max(abs(x)))
def make(n,v):
 N,on,L,pk,ref=v
 y=np.zeros(N);r=np.random.default_rng(777+n)
 def layer(path,t,pitch,vol,fall=0):
  f,z=wavfile.read('audio/'+path+'.wav');z=z.astype(float)
  a=int(t*F);x=np.arange(N-a)/F
  pos=np.cumsum(f/F*pitch*np.maximum(.53,1-fall*x))
  b=np.interp(pos,np.arange(len(z)),z,right=0)
  y[a:]+=vol*b/(abs(b).max()+1e-9)
 if n==0:
  layer('sonmat_new/mon_r2/beast_hurt_r2',0,.81,.98,1.5)
  layer('sfx/die_beast1',.013,1.16,.68,.34)
  layer('sfx/hit_flesh2',.216,.92,.55)
 else:
  layer('mob/beast_c'+str([0,1,2,1][n]),0,[0,1.08,.94,.83][n],.84,.42)
  layer('sfx/mc_beast'+str(1+n%2),.009,.88+n*.057,.42)
  layer('sonmat_new/mon_r2/beast_hurt_r2',.018*n,.64+n*.068,.37,.84)
  layer('sfx/hit_flesh'+str(n),.034,.96,.31)
 freq=np.fft.rfftfreq(N*2,1/F);cap=10**(min(-1.55,pk-.15)/20)
 for it in range(9):
  diff=np.clip(ref-bands(y),-6,6)
  eq=np.interp(freq,[0,170,390,3250,4900,16000,20000],[diff[0]]*2+[diff[1]]*2+[diff[2]]*2+[-60])
  y=np.fft.irfft(np.fft.rfft(y,N*2)*10**(eq/20))[:N]
  y[-700:]*=np.linspace(1,0,700)
  y*=10**((L-levels(y)[0])/20)
  gain=ndimage.gaussian_filter1d(ndimage.maximum_filter1d(abs(y),365),42)
  y/=np.maximum(1,gain/cap)
  y*=min(1,cap/abs(sg.resample_poly(y,4,1)).max())
 offset=on-onset(y)
 if offset>0:y=np.r_[np.zeros(offset),y[:-offset]]
 if offset<0:y=np.r_[y[-offset:],np.zeros(-offset)]
 y[:10]*=np.linspace(0,1,10);y[-150:]*=np.linspace(1,0,150)
 return y
if __name__=='__main__':
 for i,(p,v) in enumerate(json.load(open('tools/wolf-targets.json')).items()):
  y=make(i,v);wavfile.write(p,F,np.rint(y*32767).astype('<i2'))
