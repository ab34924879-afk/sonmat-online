import json,random
from collections import defaultdict
random.seed(3)
D={v:{} for v in('A-off','A-on','B-on','C-off','C-on')}
for v in D:
  for l in open(f'n/mix-{v}.jsonl'):
    r=json.loads(l);D[v][r['seed'],r['n'],r['hz'],r['input']]=r
def ci(x):
  if not x:return ''
  b=sorted(sum(random.choice(x) for _ in x)/len(x) for _ in range(3000));return '[%.2f %.2f]'%(b[75],b[2924])
for n in(20,40):
  print('마리',n)
  for v,d in D.items():
    st=[r for k,r in d.items() if k[1]==n and k[3]=='stand'];es=[r for k,r in d.items() if k[1]==n and k[3]!='stand']
    b=D['A-off'];m=lambda L,k:sum(r[k] for r in L)/len(L)
    ex=sorted(r['탈출초'] or 99 for r in es);dd=[d[k]['탈출까지피해']-b[k]['탈출까지피해'] for k in d if k[1]==n and k[3]!='stand' and d[k]['탈출까지피해'] is not None and b[k]['탈출까지피해'] is not None]
    print(v,'서있기',len(st),'같5 %d 어디5 %d'%(sum((r['같은자리'] or 9)<=5 for r in st),sum((r['어디든'] or 9)<=5 for r in st)),'전투14초 피해 %.0f 공격 %.1f'%(m(st+es,'전투14초피해'),m(st+es,'전투14초공격')),ci([d[k]['전투14초피해']-b[k]['전투14초피해'] for k in d if k[1]==n]),'뒤6.5초 피해 %.0f'%m(st,'뒤피해'),'지시 %.1f+%.1f'%(m(st+es,'지시전'),m(st+es,'지시뒤')),'걸음전 %.0f'%m(st+es,'걸음전'),'| 탈출',len(es),'못나감',sum(r['탈출초'] is None for r in es),'중간 %.2f 95%% %.2f 최대 %.2f'%(ex[len(ex)//2],ex[int(len(ex)*.95)],ex[-1]),'탈출까지피해 %.1f'%m([r for r in es if r['탈출까지피해'] is not None],'탈출까지피해'),'차',ci(dd),'겹',sum(r['겹침'] for r in st+es),'밀림',max(r['공격중밀림최대'] for r in st+es),'오류',sum(len(r['오류']) for r in st+es))
