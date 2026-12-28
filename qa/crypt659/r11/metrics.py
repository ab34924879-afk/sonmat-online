import json,statistics as st
from collections import defaultdict
x,y=[json.load(open(str(i)+'light.json')) for i in (10,11)]
print('floor', [st.mean(a['mean'] for a in rec) for rec in (x,y)])
d=defaultdict(list)
for a,b in zip(x,y):
 for c,e in zip(a['samples'],b['samples']):
  assert (c['t'],c['u'],c['v'])==(e['t'],e['u'],e['v'])
  mask=[z for z in zip(c['d'],e['d']) if max(z)>=500]
  if len(mask)>120:d[c['t']].append([st.mean(w)/100 for w in zip(*mask)])
for name,m in d.items(): print(name,len(m),*[round(st.mean(u),3) for u in zip(*m)],sum(a<b for a,b in m))
