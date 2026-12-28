import json,glob,random,sys
random.seed(1)
def load(g,on=None,eps=(1,2,3)):
  d={}
  for f in glob.glob('n/'+g):
    for l in open(f):
      r=json.loads(l)
      if on is not None and r['on']!=on: continue
      if r['eps'] in eps:d[r['seed'],r['eps']]=r
  return d
ok=lambda r:r['local'] is not None and r['local']<=300
off=load('noise-60-*',False);base=load('noise-60-*',True)
print('off',sum(map(ok,off.values())),len(off),'walk %.1f'%(sum(r['walk'] for r in off.values())/len(off)))
for nm,d in [('A on',base)]+[(v,load('ord-%s-*'%v)) for v in sys.argv[1:]]:
  ks=[k for k in off if k in d];S=sorted({k[0] for k in ks})
  df=[sum(ok(d[s,e])-ok(off[s,e]) for e in(1,2,3))/3 for s in S];bs=sorted(sum(random.choice(df) for _ in df)/len(df) for _ in range(4000))
  z=[k for k in ks if d[k]['pre']==0]
  print(nm,sum(ok(d[k]) for k in ks),len(ks),'diff %.3f [%.3f %.3f]'%(sum(df)/len(df),bs[100],bs[3899]),'any5s',sum((d[k]['first'] or 999)<=300 for k in ks),'acts',sum(d[k]['acts'] for k in ks),'walk %.1f'%(sum(d[k]['walk'] for k in ks)/len(ks)),'pre0',len(z),'pre0 same as off',sum(d[k]['local']==off[k]['local'] and d[k]['walk']==off[k]['walk'] for k in z),
   'nine',sum(ok(d[s,e]) for s in(812,813,836,840,868,871,876,888,891) for e in(1,2,3)),'imp20 later')
print('off any5s',sum((r['first'] or 999)<=300 for r in off.values()),'acts',sum(r['acts'] for r in off.values()),'nine',sum(ok(off[s,e]) for s in(812,813,836,840,868,871,876,888,891) for e in(1,2,3)))
