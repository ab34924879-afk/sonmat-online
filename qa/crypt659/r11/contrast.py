from pathlib import Path as P
import json,statistics as st
d=P('qa/crypt659/r11/results')
a,b=[json.load(open(str(v)+'light.json')) for v in [10,11]]
x=[]
for p,q in zip(a,b):
 r={'location':[p['x'],p['y']],'floor':[p['mean'],q['mean']],'mobs':[]}
 for i,j in zip(p['samples'],q['samples']):
  assert (i['t'],i['u'],i['v'])==(j['t'],j['u'],j['v'])
  data=[dd for dd in zip(i['d'],j['d']) if max(dd)>=500]
  if len(data)>120:r['mobs'].append([i['t'],i['u'],i['v'],len(data),*[round(st.mean(f)/100,4) for f in zip(*data)]])
 x.append(r)
(d/'contrast.json').write_text(json.dumps(x,indent=2))
