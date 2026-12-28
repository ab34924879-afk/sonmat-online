"""견습 목소리 후보 (B-095). 한 후보는 한 사람의 CC0 녹음만 쓰고, 여섯 소리를 같은 빠르기로 옮긴다."""
import numpy as np,os,sys
from scipy.ndimage import map_coordinates
from scipy.signal import butter,sosfilt,lfilter
from scipy.io import wavfile
from an import rd,an
R=44100;M='/tmp/mw2/audio/hero/';N=['light1','light2','light3','light4','heavy1','heavy2']
S={'m':{'가':(['yell3','yell7','yell13','yell4','yell6','yell8'],1.06),'나':(['boy_36.05','boy_39.08','boy_39.62','boy_40.38','boy_37.34','boy_35.05'],1.0),'다':(['hurt0','attack1','attack5','attackbig3','hurt5','hurt1'],1.12)},
   'f':{'가':(['t3_damaged1','t3_damaged2','t3_damaged3','t3_attack1','t3_attack2','t3_attack3'],1.1),'나':(['t2_damaged1','t2_damaged2','t2_damaged3','t2_attack1','t2_attack2','t2_attack3'],1.08),'다':(['t1_damaged1','t1_damaged2','t1_damaged3','t1_attack1','t1_attack2','t1_attack3'],.97)}}
src=open('/tmp/r7sk.py').read();_g={'np':np,'F':R};exec(src[src.index('def kw'):src.index('K=np')],_g);kw=_g['kw'];K=np.array([kw(1681.97,4,.7072,'s'),kw(38.1,0,.5,'h')])
hp=butter(2,300,'high',fs=R,output='sos')
def loud(x):
    y=sosfilt(K,sosfilt(hp,np.pad(x,(0,4410))));c=np.cumsum(np.r_[0,y**2]);return np.sqrt((c[4410:]-c[:-4410]).max()/4410)
def make(n,rate,heavy,ref):
    x=rd(f'src/{n}.wav');x=map_coordinates(x,[np.arange(0,len(x)-2,rate)],order=3)
    e=np.sqrt(np.convolve(x**2,np.ones(441)/441,'same'));i=np.argmax(e>e.max()*.2);k=np.argmax(e>e.max()*.8);i=max(0,i-200,k-int((.085 if heavy else .065)*R));x=x[i:i+int((.4 if heavy else .24)*R)]
    x=sosfilt(butter(2,120,'high',fs=R,output='sos'),x);x[:200]*=np.linspace(0,1,200);f=min(int(.08*R),len(x)//2);x[-f:]*=np.linspace(1,0,f)**1.5
    x*=loud(ref)/loud(x);b=abs(x)>.6;x[b]=np.sign(x[b])*(.6+.12*np.tanh((abs(x[b])-.6)/.12));return x
for g in'mf':
    o=M+('h/knight_m_' if g=='m' else 'd/knight_f_')
    print(g,'지금',[round(an(rd(o+n+'.wav'))[1]) for n in N])
    for c,(T,r) in S[g].items():
        d=f'out/{g}{c}/';os.makedirs(d,exist_ok=True);q=[]
        for n,t in zip(N,T):
            ref=rd(o+n+'.wav');x=make(t,r,n[0]=='h',ref);wavfile.write(d+n+'.wav',R,(x*32767).astype('<i2'));a=an(x);q.append((round(a[1]),round(len(x)/R,2),round(20*np.log10(loud(x)/loud(ref)),1),round(abs(x).max(),2)))
        print(g,c,r,q,'중앙',np.median([z[0] for z in q]))
