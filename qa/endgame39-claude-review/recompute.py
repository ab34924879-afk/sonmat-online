import json,glob,math,itertools,statistics as S
D='/home/claude/eg/qa/endgame39/data/';R=[]
for f in sorted(glob.glob(D+'*.json')):
  j=json.load(open(f)); foc='focus-' in f; seed=f.split('-')[-1][:-5]
  for r in j['runs']: R.append(dict(r,foc=foc,sd=seed))
print(len(R),sum(r['kills'] for r in R),round(sum(r['gameSeconds'] for r in R)/3600,2),'net bad',sum(r['netGold']!=r['goldPicked']-sum(r['costs']) for r in R),'death',sum(r['deaths'] for r in R))
C=['knight','elf','mage'];reg=[[('sworm',2),('bandit',2)],[('ogolem',3),('salam',2)],[('gskel',3),('gwraith',3)],[('sgolem',4),('igolem',6)]]
def rows(c,m,f=False): return [r for r in R if r['class']==c and r['mob']==m and r['foc']==f]
def k(c,m,f=False): L=rows(c,m,f);return sum(r['kills'] for r in L)/sum(r['gameSeconds'] for r in L)*3600
def g(c,m): L=rows(c,m);return sum(r['netGold'] for r in L)/sum(r['gameSeconds'] for r in L)*3600
Q={'knight':[1800,4200,7500],'elf':[1800,4200,9500],'mage':[1800,4200,4000]}
def T(c,q,mode,f=.75):
  t=0
  for p in reg:
    v=[k(c,m)*w for m,w in p]; t+=q/(f*(sum(v)/2 if mode=='mix' else max(v)))
  return t
for c in C:
  q=Q[c];cum=[q[0],q[0]+q[1],sum(q)]
  print(c,'mix',[round(T(c,x,'mix'),1) for x in cum],'best1',[round(T(c,x,'best'),1) for x in cum],'pick',[max(p,key=lambda z:k(c,z[0])*z[1])[0] for p in reg],'mat/h',[[round(k(c,m)*w) for m,w in p] for p in reg])
  # gold
  tot=sum((sum(q)/(.75*sum(k(c,m)*w for m,w in p)/2))*.75*sum(g(c,m) for m,w in p)/2 for p in reg);print('  net gold at finish',round(tot),'cost share',round(5e5/tot*100,1),'after finish /h',round(.75*S.mean([g(c,m) for p in reg for m,_ in p])))
  ks=[sum(q)/(sum(k(c,m)*w for m,w in p)/2)*k(c,m) for p in reg for m,_ in p];pr=[1 if x>=2500 else 1-.9995**x for x in ks]
  print('  kills per species at finish(mix)',[round(x) for x in ks],'all8 pattern prob',round(math.prod(pr),2))
  Ek=(1-.9995**2500)/.0005; print('  E kills/pattern',round(Ek),'hours all 8 expected',round(sum(Ek/(.75*k(c,m)) for p in reg for m,_ in p),1),'worst',round(sum(2500/(.75*k(c,m)) for p in reg for m,_ in p),1),'25s',round(sum(25/(.75*k(c,m)) for p in reg for m,_ in p),2),'250s',round(sum(250/(.75*k(c,m)) for p in reg for m,_ in p),1))
# engraving effect with uncertainty
for c in C:
  out=[]
  for m in('gskel','gwraith','sgolem','igolem'):
    a=rows(c,m);b=rows(c,m,True);d=[]
    for x in a:
      y=[z for z in b if z['seed']==x['seed'] and z['nightAtStart']==x['nightAtStart']][0]; d.append((y['kills']/y['gameSeconds'])/(x['kills']/x['gameSeconds'])*100-100)
    ta=[t for r in a for t in r['killSeconds']];tb=[t for r in b for t in r['killSeconds']]
    out.append((m,[round(z,1) for z in d],'ttk%',round((S.mean(ta)/S.mean(tb)-1)*100,1),'±',round(196*math.hypot(S.stdev(ta)/len(ta)**.5/S.mean(ta),S.stdev(tb)/len(tb)**.5/S.mean(tb)),1)))
  print(c,out)
  # value of engraving: time saved from stage1 to finish, one region boosted
  q=Q[c];s=0
  for i in(2,3):
    base=(sum(q)-q[0])/(.75*sum(k(c,m)*w for m,w in reg[i])/2);bo=(sum(q)-q[0])/(.75*sum(k(c,m,True)*w for m,w in reg[i])/2);s=max(s,base-bo)
  print('   hours saved by first engraving over remaining',round(s,1))
# equal-time quantities for mage
for tgt in ('knight',):
  for c in C: print(c,'equal-time q',[round(x*sum(1/(sum(k(tgt,m)*w for m,w in p)) for p in reg)/sum(1/(sum(k(c,m)*w for m,w in p)) for p in reg)/50)*50 for x in Q[tgt]])
