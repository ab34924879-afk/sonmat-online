# 화염구 명중 R3: 채택 보류된 R2 파일(원본 보존)의 음역 비율만 바꾼 새 파일. 최소 위상이라 첫소리 시점이 밀리지 않음
import numpy as np,wave,sys
from scipy.signal import firwin2,minimum_phase,butter,sosfilt,sosfiltfilt,fftconvolve
A='audio/sonmat_new/skills_r2/sp_fire_hit_r2.wav';O='audio/sonmat_new/skills_r3/sp_fire_hit_r3.wav'
w=wave.open(A);fs=w.getframerate();x=np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768
B=[(40,300),(300,1000),(1000,4000),(4000,12000)];T=np.array([2.,-4,-4,0])
def lv(y):
  Y=np.abs(np.fft.rfft(y,1<<17))**2;f=np.fft.rfftfreq(1<<17,1/fs);return np.array([10*np.log10(Y[(f>=a)&(f<b)].sum()) for a,b in B])
b0=lv(x);g=T.copy()
def mk(g):
  f=np.array([0,30,60,230,390,800,1250,3200,5000,11000,16000,fs/2]);d=np.array([0,g[0]*.5,g[0],g[0],g[1],g[1],g[2],g[2],g[3],g[3],g[3],g[3]])
  F=np.r_[0,np.geomspace(20,fs/2,400)];D=np.interp(np.log(np.maximum(F,1)),np.log(np.maximum(f,1)),d);F[-1]=fs/2
  h=minimum_phase(firwin2(8191,F,10**(D/10),fs=fs),method='homomorphic',n_fft=1<<17) # 최소 위상은 크기의 제곱근을 내므로 두 배로 넣음
  y=fftconvolve(x,h)[:len(x)];k=int(.01*fs);y[-k:]*=np.linspace(1,0,k)**.5;return y
for _ in range(12):y=mk(g);g=g+(T-(lv(y)-b0))*.8
r=np.random.default_rng(3);z=np.round(y*32768+r.random(len(y))-r.random(len(y)));assert abs(z).max()<32767
o=wave.open(O,'wb');o.setnchannels(1);o.setsampwidth(2);o.setframerate(fs);o.writeframes(z.astype('<i2').tobytes());o.close()
print('넣은 값',g.round(2),'음역 변화',(lv(z/32768)-b0).round(2),'피크',round(20*np.log10(abs(x).max()),1),round(20*np.log10(abs(z).max()/32768),1),'끝',abs(x[-20:]).max(),abs(z[-20:]).max()/32768)
