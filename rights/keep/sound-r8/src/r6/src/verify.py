from render6 import *
from multiprocessing import Pool
def test(r):
 p=P(r[0]);k=p.stem[:-3];f,x=wavfile.read(p);assert f==F and x.ndim==1 and x.dtype==np.int16 and abs(x).max()<32767
 x=x.astype(float)/32768;v=spec(x);freq=bins(x);l,pk=measure(x,F)
 pct=lambda a,b:round(100*v[(freq>=a)&(freq<b)].sum()/v.sum(),2)
 tail=[]
 if k not in targets:
  z=base.synth(k[:-2],int(k[-1]))
  import io
  stream=io.BytesIO();wavfile.write(stream,F,z);assert hashlib.sha256(stream.getvalue()).hexdigest()==r[3]
  z=z.astype(float)/32768
  tail=[round(l-measure(z,F)[0],2),*[round(float(db(x,a,b)-db(z,a,b)),2) for a,b in [(40,200),(300,22051)]]]
 return [str(p),r[1],hashlib.sha256(p.read_bytes()).hexdigest(),l,pk,round(len(x)*1000/f,1),round(float(span(x)),1),round(float(freq@v/v.sum())),*[pct(a,b) for a,b in [(0,200),(200,1000),(1000,4000),(4000,22051),(2000,5000)]],round(int(abs(x).argmax())*1000/f,1),*tail]
if __name__=='__main__':
 with Pool(5) as pool:out=pool.map(test,rows)
 assert len(set(r[2] for r in out))==36
 with open('qa/results.csv','w',encoding='utf-8-sig') as f:
  w=csv.writer(f);w.writerow('파일 그룹 SHA256 LUFS dBTP 전체ms 유효5%ms 중심Hz 200미만% 200~1k% 1~4k% 4k이상% 2~5k% 피크ms S2대비LU 40~200변화dB 300이상변화dB'.split());w.writerows(out)
 for r in out:print(P(r[0]).stem[:-3],r[3],r[4],r[6],r[7],r[8:12] if len(r)<15 else r[12:13]+r[14:])
