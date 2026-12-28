# A와 B(=C)의 막힘 판정을 한 엔진 안에 함께 넣어 똑같은 순간에 비교한다
A=open('src/A.js',encoding='utf8').read();C=open('src/C.js',encoding='utf8').read()
i=A.index('S.barred=m=>{')+len('S.barred=');j=A.index('const ROW28=',i);fa=A[i:j].rstrip(';')
k='S.dbg={next:';assert C.count(k)==1
s=C.replace(k,'S.dbgx={barA:'+fa.replace('QB27','[]')+',reachB:(m,x,y)=>reachB(m,x,y),hsep,nh,need,sep,wf:()=>K.wf,hf:()=>K.hf,across28:(...a)=>across28(...a),edge28:(...a)=>edge28(...a),lim};'+k)
open('/tmp/t/r29/all.js','w',encoding='utf8').write(s)
