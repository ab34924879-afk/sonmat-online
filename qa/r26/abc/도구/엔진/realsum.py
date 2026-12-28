import json,sys
from collections import defaultdict,Counter
R=defaultdict(dict)
for v in 'ABC':
  try:F=open(f'n/real-{v}.jsonl')
  except: continue
  for l in F:
    r=json.loads(l);R[v,'켬' if 'order' in r['덧'] else '끔'][r['id']]=r
BIG={'ogre','igolem'}
common=set.intersection(*[set(x) for x in R.values()]) if '-c' in sys.argv else None
for k,D in R.items():
  L=[r for i,r in D.items() if not common or i in common]
  big=[(r,z) for r in L for z in r['기다림'] if z['종'] in BIG and z['자리']]
  scen=lambda f:len({r['id'] for r,z in big if f(z)})
  rs=[(r['id'],z) for r in L for z in r['재탐색예약']]
  print(k,'판',len(L),'공격',sum(r['공격'] for r in L),'같5',sum((r.get('같은자리') or 999)<=150 for r in L),'어5',sum((r.get('어디든') or 999)<=150 for r in L),'| 끝에 자리있는데 못때린 큰것 판',scen(lambda z:1),'길도열림 판',scen(lambda z:z['길']),'그중 벽 안쪽자리',scen(lambda z:z['길'] and '벽' in z['자리'][3]),'안쪽(길무관)',scen(lambda z:'벽' in z['자리'][3]),'| try',sum(r.get('e28try',0) for r in L),'e28',sum(r.get('e28',0) for r in L),'예약몹',len(rs),'때림',sum(z['첫공격'] is not None for _,z in rs),'3번이상',[(i,z['종'],z['횟수'],z['첫공격']) for i,z in rs if z['횟수']>=3],'지시',sum(r.get('p2order',0) for r in L),'판별공격0',sum(r['공격']==0 for r in L))
A,B=R['A','끔'],R['B','끔']
print('A B 결과 다른 판',[(i,A[i]['공격'],B[i]['공격']) for i in A if A[i]['공격']!=B[i]['공격'] or A[i].get('e28')!=B[i].get('e28')])
for k,D in R.items():
  print(k,[(r['id'],z['종'],z['자리'],z['예약']) for r in D.values() for z in r['기다림'] if z['종'] in BIG and z['자리'] and z['길'] and '벽' in z['자리'][3]])
