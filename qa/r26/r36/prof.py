
import json,sys
F=json.load(open(sys.argv[1]));lim=float(sys.argv[2])*1000
N={n['id']:n for n in F['nodes']};par={}
for n in F['nodes']:
  for c in n.get('children',[]):par[c]=n['id']
def nm(i):
  f=N[i]['callFrame'];return f['functionName'] or '(%d:%d)'%(f['lineNumber'],f['columnNumber'])
def st(i):
  r=[]
  while i in N:
    r.append(nm(i));i=par.get(i,-1)
  return r
t=F['startTime'];runs=[];cur=[];gap=0
for s,d in zip(F['samples'],F['timeDeltas']):
  t+=d;n=nm(s)
  if n in('(idle)','(program)','(root)'):
    gap+=d
    if gap>1500 and cur:runs.append(cur);cur=[]
    continue
  gap=0;cur.append((t,d,s))
L=[r for r in runs if r[-1][0]-r[0][0]>lim]
print('긴 일',len(L),'/',len(runs))
for r in sorted(L,key=lambda r:r[0][0]-r[-1][0])[:14]:
  inc={};se={}
  for t,d,s in r:
    k=st(s);se[k[0]]=se.get(k[0],0)+d
    for x in set(k):inc[x]=inc.get(x,0)+d
  f=lambda o,m:', '.join('%s %.1f'%(a,b/1000) for a,b in sorted(o.items(),key=lambda x:-x[1])[:m])
  print('%.1f초 %.0fms | 안: %s\n     | 자체: %s'%((r[0][0]-F['startTime'])/1e6,(r[-1][0]-r[0][0])/1000,f(inc,22),f(se,6)))
