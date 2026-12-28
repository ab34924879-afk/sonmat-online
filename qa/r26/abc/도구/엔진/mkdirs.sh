# 실제 게임용 폴더: A 지금, B GPT, C. 크기 기준은 주소로 켠다
for v in $*; do d=/tmp/t/r30/${P:-g}$v; rm -rf $d; mkdir -p $d/world; for f in /tmp/w24/*; do b=$(basename "$f"); [ $b = world ] || ln -s "$f" $d/$b; done; for f in /tmp/w24/world/*; do ln -s "$f" $d/world/; done; rm $d/world/space.js; python3 - $v <<'P'
import sys
v=sys.argv[1];import os;P=os.environ.get('P','g');s=open(f'/tmp/t/r30/src/{v}.js',encoding='utf8').read();k='S.dbg={next:';assert s.count(k)==1
open(f'/tmp/t/r30/{P}{v}/world/space.js','w',encoding='utf8').write(s.replace(k,'S.dbg={across28:(...a)=>across28(...a),pinched:(...a)=>pinched(...a),strait28:(...a)=>strait28(...a),strips28:(...a)=>strips28(...a),edge28:(...a)=>edge28(...a),reachB:(...a)=>reachB(...a),nh:(...a)=>nh(...a),clear:(...a)=>clear(...a),open:(...a)=>open(...a),no:(...a)=>no(...a),way:(...a)=>way(...a),lim:(...a)=>lim(...a),wfn:()=>K.wf,free:(x,y)=>G.free(x,y),los:(x,y)=>G.los(x,y,G.P.x,G.P.y),next:'))
P
done
