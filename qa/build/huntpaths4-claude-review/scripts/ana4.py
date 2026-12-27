import json,csv,collections as C,statistics as S
E='evidence/';D={}
for f in 'base653 day launch39 move night653 r3 r4 seed site static653'.split():
  D[f]=json.load(open(E+f+'.json'))
tot=0;rows=[]
def walk(f,k,v):
  if isinstance(v,dict) and 'results' in v: 
    for r in v['results']: rows.append((f,k,r))
  elif isinstance(v,dict):
    for a,b in v.items(): walk(f,a if not k else k+'/'+a,b)
for f,v in D.items(): walk(f,'',v)
print(len(rows),{f:(len([1 for x in rows if x[0]==f]),sorted({x[1] for x in rows if x[0]==f})[:14]) for f in D})
print('keys',sorted(rows[0][2]))
print('result',C.Counter(r['result'] for _,_,r in rows),'death',sum(r['deaths'] for _,_,r in rows),'interf',sum(r['interference'] for _,_,r in rows))
bad=[(f,k,r['class'],r['enh'],r['lv'],r['mob'],r['nightAtStart'],r['kills'],r['gameSeconds'],[round(x) for x in r['killSeconds']][-4:],r['hpEnd'],r['mpEnd'],r.get('retreats'),r.get('wait'),r['used'][0]) for f,k,r in rows if r['result']!='완료']
for b in bad: print('TO',b)
print('net mismatch',sum(r['netGold']!=r['goldPicked']-sum(r['costs']) for _,_,r in rows),'min sec ok',min(r['gameSeconds'] for _,_,r in rows if r['result']=='완료'))
c=list(csv.DictReader(open('summary.csv',encoding='utf-8-sig')));print('csv',len(c),sum(float(x['처치']) for x in c),sum(r['kills'] for _,_,r in rows),round(sum(r['gameSeconds'] for _,_,r in rows)/3600,1),'h')
# duplicates
key=C.Counter((r['class'],r['enh'],r['lv'],r['mob'],r['nightAtStart'],r['kills'],r['gameSeconds'],r['goldPicked'],f[:0]) for f,_,r in rows);print('identical rows',sum(v-1 for v in key.values() if v>1))
g=C.OrderedDict()
for f,k,r in rows:
  if r['result']=='완료' and f in('base653','static653','night653','launch39','r4','seed','site','r3'): g.setdefault((f,r['mob'],r['class'],r['enh']),[]).append(r)
for k,L in g.items():
  T=sum(r['gameSeconds'] for r in L);n=[r['netGold']/r['gameSeconds']*3600 for r in L]
  print(*k,'runs',len(L),'lv',f"{min(r['lv'] for r in L)}-{max(r['lv'] for r in L)}",'k/h',round(sum(r['kills'] for r in L)/T*3600,1),'net',round(sum(r['netGold'] for r in L)/T*3600),'min',round(min(n)),'neg',sum(x<0 for x in n),'wait%',round(100*sum(r.get('wait') or 0 for r in L)/T),'minkills',min(r['kills'] for r in L),'pot/h',round(sum(sum(r['used'][:3]) for r in L)/T*3600),'xp/h억',round(sum(r['xpEarned'] for r in L)/T*3.6e-5,1))
