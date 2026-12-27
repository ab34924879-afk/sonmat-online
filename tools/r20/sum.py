import json,sys,collections
G=collections.defaultdict(list)
for l in open(sys.argv[1]):
    r=json.loads(l);p=r['J'].split(',');v=p[0]+('+준비' if 'r20warm' in p[-1] else '');G[p[2]+p[3],v].append(r);G['모두',v].append(r)
for (sc,k),R in sorted(G.items()):
    f=lambda x:[r[x] for r in R];med=lambda v:sorted(v)[len(v)//2]
    print(sc,k,'횟수',len(R),'최대 중앙 %.0f 가장 큼 %.0f'%(med(f('최대')),max(f('최대'))),'p95 %.1f p99 %.1f'%(med(f('p95')),med(f('p99'))),'>16',sum(f('o16')),'>33',sum(f('o33')),'>50',sum(f('o50')),'>100',sum(x[1]>100 for r in R for x in r['top']),'평균합',round(sum(f('합'))/len(R)))
