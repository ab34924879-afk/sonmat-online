import json,glob,sys
def ed(fs):
  o={}
  for f in fs:
    for l in open(f):
      r=json.loads(l);o[r['seed']]=r
  return o
for v in sys.argv[1:]:
  for hz in(30,60):
    R=[json.loads(l) for i in(0,1) for l in open(f'n/sw-{v}-{hz}-{i}')]
    A={(r['i'],r['n']):r for f in glob.glob(f'/tmp/t/r29/n/F{hz}-?') for r in map(json.loads,open(f))}
    print(v,'좁은길',hz,len(R),'무공격',sum(r['first']<0 for r in R),'첫공격 A와 같음',sum(A[r['i'],r['n']]['first']==r['first'] for r in R),'벽',sum(r['wall'] for r in R),'최소몸비',min(r['minPair'] for r in R),'A 최소',min(r['minPair'] for r in A.values()))
  B=ed(glob.glob(f'n/ed-{v}-*'));A=ed(glob.glob('/tmp/t/r29/n/g-*'));k=lambda r:sorted((x['id'],x['count'],x['late']) for x in r['spots'])
  nev=lambda D:sum(1 for r in D.values() for x in r['spots'] if x['count']==0),
  print(v,'시드',len(B),'74/226',[B[s]['entries'][:3] for s in(74,226)],[A[s]['entries'][:3] for s in(74,226)],'spots count==0',[sum(1 for r in D.values() for x in r['spots'] if not x.get('count')) for D in(B,A)],'late==0',[sum(1 for r in D.values() for x in r['spots'] if not x.get('late')) for D in(B,A)],'끝배치 A와 같음',sum(A[s]['end']==B[s]['end'] for s in B))
  for n,a in(('cor','corridor'),('walk','walk'),('boss','boss')):
    x=open(f'n/{n}-{v}').read().splitlines();y=open(f'n/reg-A-{a}').read().splitlines();print(v,n,len(x),'A와 같은 줄',sum(p==q for p,q in zip(x,y)))
    if n=='cor':print('  무공격',sum(json.loads(l)['first'] is None and json.loads(l)['flags']=='' for l in x),sum(json.loads(l)['first'] is None and json.loads(l)['flags']=='' for l in y))
    if n=='walk':print('  다른',[(json.loads(p)['kind'],json.loads(p)['단계'],json.loads(p)['flag'],json.loads(q)['flag']) for p,q in zip(x,y) if p!=q],'174/353',[(json.loads(p)['단계'],json.loads(p)['flag']) for p in x if json.loads(p)['단계'] in(174,353)])
  print(v,'scan 무공격',[len(open(f'n/scan-{v}-{t}').read().splitlines()) for t in('ogre','igolem')],'922',[ (json.loads(l).get('first'),json.loads(l).get('local')) for l in open(f'n/b922-{v}')])
