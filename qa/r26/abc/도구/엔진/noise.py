import json,glob,sys
g=sys.argv[1] if len(sys.argv)>1 else 'noise-60-*'
D={}
for f in glob.glob('n/'+g):
  for l in open(f):
    r=json.loads(l);D.setdefault(r['seed'],{0:{},1:{}})[int(r['on'])][r['eps']]=r['local']
ok=lambda v:v is not None and v<=300
nine=[812,813,836,840,868,871,876,888,891]
T=[0,0];n=0;flip=0;pairs=0;P={}
for s in sorted(D):
  a=[ok(v) for v in D[s][0].values()];b=[ok(v) for v in D[s][1].values()];P[s]=(sum(a),len(a),sum(b),len(b));T[0]+=sum(a);T[1]+=sum(b);n+=len(a)
  flip+=sum(a[i]!=a[j] for i in range(len(a)) for j in range(i));pairs+=len(a)*(len(a)-1)//2
print('off',T[0],'on',T[1],'of',n,'same-setting flip %.3f'%(flip/pairs),'seeds',len(D))
for s in nine:
  if s in P: print(s,'off %d/%d on %d/%d'%P[s],'off',list(D[s][0].values()),'on',list(D[s][1].values()))
import random
d=[P[s][2]/P[s][3]-P[s][0]/P[s][1] for s in P];m=sum(d)/len(d);bs=sorted(sum(random.choice(d) for _ in d)/len(d) for _ in range(4000));print('mean diff %.3f [%.3f %.3f]'%(m,bs[100],bs[3899]),'better seeds',sum(x>0 for x in d),'worse',sum(x<0 for x in d))
f=[json.loads(l) for x in glob.glob('n/fork-60-*') for l in open(x)]
imp=[];w=[]
base={(r['seed'],r['pre'],r['post']):r['local'] for r in f}
for s in D:
  x,y=ok(base.get((s,False,False))),ok(base.get((s,True,True)))
  if y and not x:imp.append(s)
  if x and not y:w.append(s)
for nm,q in(('improved',imp),('worse',w)):
  q=[s for s in q if s in P]
  print(nm,len(q),'off %.2f on %.2f'%(sum(P[s][0] for s in q)/sum(P[s][1] for s in q),sum(P[s][2] for s in q)/sum(P[s][3] for s in q)))
