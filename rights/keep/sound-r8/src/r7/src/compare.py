from r7 import *
from collections import defaultdict
vals=defaultdict(list)
for row in rows:
 p=P(row[0]);k=p.stem[:-3];f,x=wavfile.read(p)
 assert x.dtype==np.int16 and f==F and x.ndim==1 and abs(x).max()<32767
 if row[-1].endswith('dB'):assert np.array_equal(x,np.rint(ref(k)*32768*10**(float(row[-1].split()[0])/20)))
 g=k[:-2] if k.startswith(('sp_','buff_on','orc_r2')) else k
 x=x.astype(float)/32768
 vals[g].append([p.name,measure(x,F)[0],round(mx(x),2)])
for p,l,v in list(csv.reader(open('qa/unchanged.csv',encoding='utf-8-sig')))[1:]:
 vals[p[:-9]].append([p,float(l),float(v)])
with open('qa/groups.csv','w',encoding='utf-8-sig') as f:
 w=csv.writer(f);w.writerow(['자리','함께 비교한 파일','전체 LUFS','100ms K가중 최대','전체 차이 LU','100ms 차이 LU'])
 for k,a in vals.items():
  if len(a)<2:continue
  names,l,v=zip(*a);w.writerow([k,' / '.join(names),str(l),str(tuple(map(float,v))),round(np.ptp(l),2),round(np.ptp(v),2)])
