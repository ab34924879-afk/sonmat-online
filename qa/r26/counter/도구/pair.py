import json,glob,math,sys
def P(R,hz):
  A={r['seed']:r for r in R if r['mode']=='S26'};B={r['seed']:r for r in R if r['mode']=='HY'};K=sorted(A.keys()&B.keys());ok=lambda r,k:r.get(k) is not None and r[k]<=5*hz
  for k in('local','first'):
    a=sum(ok(A[s],k) for s in K);b=sum(ok(B[s],k) for s in K);u=sum(ok(B[s],k) and not ok(A[s],k) for s in K);d=sum(ok(A[s],k) and not ok(B[s],k) for s in K);n=u+d
    p=min(1,2*sum(math.comb(n,i) for i in range(min(u,d)+1))/2**n) if n else 1
    print(hz,k,len(K),a,'->',b,'좋아짐',u,'나빠짐',d,'p',round(p,4))
  for n,X in(('끔',A),('켬',B)):
    V=[X[s] for s in K];print('  ',n,'걸음/마리/초',round(sum(r.get('walk',0) for r in V)/len(V)/4/40,4),'공격',sum(r.get('acts',0) for r in V),'지시',sum(len(r.get('orders',[])) for r in V),'최소',round(min(r.get('min',9) for r in V),3),'벽',sum(r.get('wall',0) for r in V),'지시없음판',sum(not r.get('pre') for r in V))
import os
D='/tmp/t/r29/n/'
P([json.loads(l) for l in open(D+'fopen')] if os.path.isfile(D+'fopen') else [json.loads(l) for f in glob.glob(D+'fopen/*') for l in open(f)],30)
P([json.loads(l) for f in glob.glob(D+'O60-*') for l in open(f)],60)
