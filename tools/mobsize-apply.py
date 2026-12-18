#!/usr/bin/env python3
"""Apply the monster size patch to index.html (6 small anchored edits). Usage: python3 apply.py index.html"""
import sys
p=sys.argv[1];s=open(p,encoding='utf-8').read()
E=[
 ('<script src="mobfx.js"></script>','<script src="mobfx.js"></script><script src="mobsize.js"></script>'),
 ('const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);',
  "/* distance to a monster is measured to the edge of its body, so big monsters can be reached (and reach) from a little farther */\nconst dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)-(window.MOBR&&a&&b?(b.t&&b.type&&!a.type?MOBR(b):a.t&&a.type&&!b.type?MOBR(a):0):0);"),
 ('const rr=m.t.ranged||.95;','const rr=m.t.ranged||.95+(window.MOBR?MOBR(m):0);'),
 ('if(q.m){if(q.m.dead)q.m=null;else if(Math.hypot(q.m.x-q.x,q.m.y-q.y)<.45)hitM=q.m}',
  'if(q.m){if(q.m.dead)q.m=null;else if(Math.hypot(q.m.x-q.x,q.m.y-q.y)<.45+(window.MOBR?MOBR(q.m):0))hitM=q.m}'),
 ('if(!q.m&&!q.tg)for(const m of mobs){if(!m.dead&&Math.hypot(m.x-q.x,m.y-q.y)<.45){hitM=m;break}}',
  'if(!q.m&&!q.tg)for(const m of mobs){if(!m.dead&&Math.hypot(m.x-q.x,m.y-q.y)<.45+(window.MOBR?MOBR(m):0)){hitM=m;break}}'),
 ('let b=null,bd=26;for(const m of mobs){if(m.dead)continue;const[X,Y]=iso(m.x,m.y);const d=Math.hypot(sx-X,sy-(Y-m.t.h*.4));if(d<bd){bd=d;b=m}}return b}',
  '/* click area follows the body: centre at mid-height, radius grows with size (small ones keep a finger-sized minimum) */let b=null,bd=1;for(const m of mobs){if(m.dead)continue;const[X,Y]=iso(m.x,m.y),r=Math.max(24,m.t.h*.55);const d=Math.hypot(sx-X,sy-(Y-m.t.h*.45))/r;if(d<bd){bd=d;b=m}}return b}'),
]
for a,b in E:
  n=s.count(a)
  if n!=1:sys.exit('anchor count %d: %s'%(n,a[:70]))
  s=s.replace(a,b)
a='\nrequestAnimationFrame(loop);'
i=s.rfind(a)
if i<0:sys.exit('no loop start')
s=s[:i]+'\nif(window.MOBSIZE)MOBSIZE(MT);'+s[i:]
open(p,'w',encoding='utf-8').write(s);print('ok: 7 edits')
