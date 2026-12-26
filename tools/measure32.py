"""Read back the final MP3 and PCM files. Use the previous measurements for comparison."""
from pathlib import Path
from sfx83 import read,ebu,onset
from score32 import meter
import subprocess,csv,json,hashlib,numpy as np
def analyze(pair):
 p,m=pair
 if p.endswith('.mp3'):
  raw=subprocess.check_output(['ffmpeg','-v','error','-i',p,'-ar','44100','-ac','2','-f','f32le','-'])
  x=np.frombuffer(raw,'<f4').reshape(-1,2)
  f=44100;n,goal,oldpk=m;l,peak=meter(p);a=b=''
  assert x.shape[0]==n and abs(x).max()<1
  assert np.max(abs(x[0]-x[-1]))<.02,p
  assert np.std(x.mean(axis=1))>.65*np.std(x),p
 else:
  f,n,a,goal,oldpk=m[:5];sr,x=read(p);l,peak=ebu(x,f);b=onset(x,f)
  assert f==sr and n==len(x) and a==b,p
 return [p,f,n,a,b,goal,l,oldpk,peak,hashlib.sha256(Path(p).read_bytes()).hexdigest()]
if __name__=='__main__':
 from multiprocessing import Pool
 with Pool(4) as pool:rows=pool.map(analyze,json.loads(Path('tools/targets32.json').read_text()).items())
 with open('rights/qa32.csv','w',encoding='utf-8-sig',newline='') as fp:
  csv.writer(fp,lineterminator='\n').writerows([['경로','Hz','채널당 표본 수','기존 시작 표본','새 시작 표본','기존 LUFS','새 LUFS','기존 dBTP','새 dBTP','SHA-256']]+rows)
 print(len(set(r[-1] for r in rows)),max(abs(r[5]-r[6]) for r in rows),max(r[8] for r in rows))
