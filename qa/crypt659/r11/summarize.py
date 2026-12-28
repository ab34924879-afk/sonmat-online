import json,sys,statistics as s,collections as c,glob,math
for name in sys.argv[1:]:
 x=sum([json.load(open(f))for f in sorted(glob.glob(name+'*data.json'))],[])
 if not x:continue
 def q(k):
  y=sorted(a.get(k,0) for a in x)
  return [round(s.median(y),3),round(y[math.ceil(.95*len(y))-1],3),round(y[-1],3)]
 print(name,len(x),q('drawZ'),*[sum(a['drawZ']>m for a in x)for m in (16,50,100)], 'gMake',sum('gMake'in a for a in x))
 print('first',min(i['k'] for i in x if 'completed'in i), 'f58',max(i['drawZ'] for i in x if i['k']==58))
 if 'long' in x[0]:
  for k in ['actors','drawPlayer','drawMob','drawObj','drawLabel','drawTrail','long']:print(k,q(k))
  print(c.Counter((i['op'],str(i.get('arg'))) for i in x).most_common(5))
  print(({k:round(v,2) if isinstance(v,float) else v for k,v in max(x,key=lambda a:a['drawZ']).items()}))
