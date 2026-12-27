"""요정 남자 쓰러짐 한 개의 4차 후보. 게임에 연결하지 않은 청취 후보만 만든다.
PYTHONPATH=tools python3 tools/voices659r4.py INPUTS OUT REFERENCE   (인자는 voices659r3.py와 같다)

3차와 같은 녹음(micahlg 413173, CC0)만 쓰고 합성 숨소리는 넣지 않는다.
3차는 녹음이 0.37초쯤 들리지 않게 끝났다. 4차는 뒤쪽 발성을 음높이를 바꾸지 않고 늘여서(WSOLA)
녹음에 있는 여운이 0.65~0.85초 사이에서 스스로 잦아들게 한다. 다른 24개 파일은 만들지도 바꾸지도 않는다."""
import csv,json,hashlib,sys
from pathlib import Path
import numpy as np
from scipy import signal as sg
from scipy.io import wavfile
import voices659 as v2
from voices659r3 import F,LIMIT,bands,upper,shape,place,level,load,onset,ebu
P='audio/sonmat_new/hero_dead_r1/elf_m_dead_b.wav'
KEY,RATE=413173,.83
LIFT=-.4  # 여운이 길어진 만큼 게임 안 음량이 커지지 않게 맞추는 미세 조정 (LU, 허용 범위 ±0.5 안)
# 결과 시간(초)에서 녹음의 어디(초)를 읽는지. 시작 0.08초는 3차와 같은 속도로 읽고, 그 뒤는 2.5~3.3배 천천히 읽는다.
MAP=[(0,0),(.08,.08),(.55,.27),(.80,.345),(1.1,.42)]
# 여운 곡선: 이 시간에 가장 큰 곳보다 몇 dB 작은가
TAIL=[(0,0),(.26,0),(.38,-2.5),(.50,-6),(.60,-11),(.68,-17),(.76,-26),(.84,-40),(.90,-60)]
def wsola(x,f,at,n,win=.036,seek=.009):
 """at(t)가 가리키는 자리를 겹쳐 이어 길이만 바꾼다. 앞 조각과 가장 닮은 자리를 골라 음이 갈라지지 않게 한다."""
 w=int(win*f)//2*2;h=w//2;s=int(seek*f);W=sg.get_window('hann',w)
 y=np.zeros(n+2*w);x=np.r_[np.zeros(w),x,np.zeros(4*w)];last=None
 for i in range(0,n+h,h):
  k=int(at(max(0,i-h)/f)*f)+w-(h if i==0 else 0)
  if last is not None:
   want=x[last+h:last+h+w];c=[np.dot(want,x[k+d:k+d+w])/(np.linalg.norm(x[k+d:k+d+w])+1e-6) if 0<=k+d<=len(x)-w and len(want)==w else -9 for d in range(-s,s)]
   k+=int(np.argmax(c))-s
  k=min(max(k,0),len(x)-w);y[i:i+w]+=W*x[k:k+w];last=k
 return y[h:h+n]
def main():
 f,n,on,goal,pk=json.loads(Path('tools/targets32.json').read_text())[P][:5];aim=goal+LIFT
 x=v2.read(KEY)
 x=sg.sosfilt(sg.butter(2,82,fs=F,btype='high',output='sos'),x[:int(.456*F)])
 x=x[np.argmax(abs(x)>.06*max(abs(x))):];x/=max(abs(x))
 m=int((n/f+.05)*F)
 slow=np.interp(np.arange(int(len(x)/RATE))*RATE,np.arange(len(x)),x)  # 3차와 같은 음높이
 a,b=np.array(MAP).T
 y=wsola(slow,F,lambda t:float(np.interp(t,a,b)),m)
 t=np.arange(m)/F
 # 녹음의 크기 변화를 펴고 여운 곡선을 입힌다. 들어 올리는 양은 18dB까지만 (녹음 잡음을 키우지 않는다)
 e=np.sqrt(sg.filtfilt(*sg.butter(1,9,fs=F),y*y).clip(1e-9));ta,tb=np.array(TAIL).T
 want=e.max()*10**(np.interp(t,ta,tb)/20)
 gain=np.clip(want/e,0,10**(18/20));mix=np.clip((t-.16)/.10,0,1);y*=(1-mix)+mix*gain
 t=(np.arange(n)-on)/f;y=np.interp(t,np.arange(m)/F,y,left=0,right=0)
 end=np.clip((.93-t)/.09,0,1)*np.clip((t+.001)/.002,0,1);y*=end
 fr,ref=load(Path(sys.argv[3])/P);assert (fr,len(ref))==(f,n)
 want,up=bands(ref,f),upper(ref,f);want[4]=max(want[4],want[2]-22)
 g=np.zeros(5);best=None
 for step in range(22):
  s=shape(y,f,g);s/=max(abs(s));s=place(s*end,on)
  z,l,peak=level(s,f,n,on,aim,pk);d=upper(z,f)-up
  score=abs(d)+4*max(0,abs(d)-.8)+3*max(0,abs(aim-l)-.05)+.12*abs(np.clip((want-bands(z,f))[1:3],-30,30)).sum()
  if best is None or score<best[0]:best=score,z,l,peak,d,g.copy()
  q=want-bands(z,f)
  if step<8:g[1:]+=.6*q[1:]
  g[0]+=np.clip(1.6*d,-4,4);g=np.array([np.clip(v,*r) for v,r in zip(g,LIMIT)])
 _,z,l,peak,d,g=best
 dst=Path(sys.argv[2])/P;dst.parent.mkdir(parents=True,exist_ok=True);wavfile.write(dst,f,np.rint(z*32768).astype('<i2'))
 sha=hashlib.sha256(dst.read_bytes()).hexdigest()
 with open('rights/voice659r4.csv','w',encoding='utf-8-sig',newline='') as h:
  csv.writer(h).writerows([['경로','원본 번호','원본 만든 사람','원본 라이선스','원본 주소','시작 초','끝 초','속도','뒤쪽 늘이기 (결과 초>녹음 초)','합성 숨소리 계수','Hz','샘플 수','목표 LUFS','LUFS','이전 채택본 LUFS','트루피크 dBTP','300Hz 이상 차이 dB','시작 샘플','목표 시작 샘플','SHA256'],
   [P,KEY,'micahlg','CC0 1.0','https://freesound.org/people/micahlg/sounds/413173/',0,.456,RATE,' '.join('%g>%g'%m for m in MAP),0,f,n,goal,l,ebu(ref,f)[0],peak,round(d,2),onset(z),on,sha]])
 print('LUFS',l,'TP',peak,'300Hz+',round(d,2),'보정',g.round(1),'시작',onset(z),on,'SHA256',sha)
if __name__=='__main__':main()
