import json,sys
from collections import defaultdict,Counter
L=[json.loads(l) for l in open(sys.argv[1])]
S=defaultdict(int);T={k:[] for k in 'ABC'}
for r in L:
  for k in('n','A','B','C','ref','refnotA','refnotB','refnotC','B2','wall'):S[k]+=r[k]
  for k in T:T[k]+=r['t'+k]
print(dict(S))
for k,t in T.items():
  t.sort();print(k,'평균 %.3f 95 %.2f 99 %.2f 최대 %.1f'%(sum(t)/len(t),t[int(len(t)*.95)],t[int(len(t)*.99)],t[-1]))
print(Counter(tuple(x[2:6]) for r in L for x in r['row']))
