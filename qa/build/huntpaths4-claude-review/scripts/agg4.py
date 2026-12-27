import json,sys,collections
g=collections.OrderedDict()
for f in sys.argv[1:]:
  for r in json.load(open(f))['r']:
    o=r['opt']; k=((o.get('only') or r['mob']) if o.get('field')=='old' else r['mob'],r['lv'],r['enh'],r['class'],o.get('pol') or 'stand','blink' if o.get('blink') else '', 'mp0' if 'mp0' in o else 'refill' if o.get('refill') else '', '밤' if o.get('night') else '','noset' if o.get('noset') else '','L0' if o.get('lay')==0 else ''); g.setdefault(k,[]).append(r)
for k,L in g.items():
  T=sum(r['gameSeconds'] for r in L);K=sum(r['kills'] for r in L);tt=[x for r in L for x in r['killSeconds']];m=sum(tt)/len(tt);sd=(sum((x-m)**2 for x in tt)/max(1,len(tt)-1))**.5
  nets=[r['netGold']/r['gameSeconds']*3600 for r in L];mn=sum(nets)/len(nets);sd2=(sum((x-mn)**2 for x in nets)/max(1,len(nets)-1))**.5
  st=collections.Counter()
  for r in L: st.update(r.get('st') or {})
  print(*[str(x) for x in k if x!=''],f"| run{len(L)} n={K} k/h={K/T*3600:.1f} ttk={m:.1f}±{1.96*sd/len(tt)**.5:.1f} pot/h={sum(sum(r['used'][:3]) for r in L)/T*3600:.0f} net/h={sum(r['netGold'] for r in L)/T*3600:.0f} (min{min(nets):.0f} max{max(nets):.0f} sd{sd2:.0f}) dmg/kill={sum(r['taken'] for r in L)/max(1,K):.0f} wait%={100*sum(r.get('wait') or 0 for r in L)/T:.0f} ag={max(r.get('agMax') or 0 for r in L)} xp/h={sum((r.get('xpT') or 0) for r in L)/T*3.6e-5:.1f}억 death={sum(r['deaths'] for r in L)} bad={sum(r['result']!='완료' for r in L)}",dict(st) if st else '')
