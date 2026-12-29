import sys;sys.path.insert(0,'/tmp/t/r35');import unpack
from unpack import git,T
def go(g):
  M=[]
  def rep(d,m):M.extend(m);assert d==14,d
  g=unpack.go(g,rep)
  def sw(a,b):
    nonlocal g
    assert g.count(a)==1,(g.count(a),a[:90]);g=g.replace(a,b)
  mv=[x[3] for x in M if x[0].startswith('mobart')];assert len(mv)==2 and 'KEEP' in mv[0]
  sw('const A={known:t=>!!META[t]};',mv[0]+'\nconst A={known:t=>!!META[t]};')
  a="A.ready=t=>{const S=SETS[t];return!!(S&&S.ready)};";sw(a,a+'\n'+mv[1])
  ix=[x[3] for x in M if x[0]=='index.html'];gb=[x for x in ix if 'goneBy' in x][0]
  a="let PRI=null;function want(E,d,anim,first)";sw(a,gb+'\n'+a)
  a='function drawNPC(n){';sw(a,'const npcWait=()=>false;\n'+a)
  # 타격 효과 그림: 페이지의 줄이 조금 달라 두 그림의 준비 자리만 바꾼다
  sw("ok=false,ok3=false;const im=new Image(),im3=new Image(),load=","ok=false,ok3=false,im=new Image(),im3=new Image(),as=0,as3=0;const un=(i,put,go)=>UNPACK(i.src).then(put,()=>{}).then(go),load=")
  i=g.index('un=(i,put,go)=>UNPACK');j=g.index('\n',i);L=g[i:j]
  return g,L
_go=go
def go(g):
  g,L=_go(g)
  def sw(a,b):
    nonlocal g
    assert g.count(a)==1,(g.count(a),a[:90]);g=g.replace(a,b)
  N=L.replace("&&!im3.src){im3.onload=()=>{ok3=true;","&&!as3){as3=1;im3.onload=()=>un(im3,b=>{im3=b},()=>{ok3=true;").replace("else setTimeout(go,500)};im3.src=","else setTimeout(go,500)});im3.src=").replace("if(!im.src){im.onload=()=>{ok=true;X.set(want)};","if(!as){as=1;im.onload=()=>un(im,b=>{im=b},()=>{ok=true;X.set(want)});")
  assert N.count('un(im')==2 and N.count('as=1')==1
  sw(L,N)
  sw("U[p]=URL.createObjectURL(new Blob([a],{type:m}))}","U[p]=URL.createObjectURL(BL[p]=new Blob([a],{type:m}));BU[U[p]]=BL[p]}")
  sw(",U={},P=parent.__PACK;",",U={},BL={},BU={},P=parent.__PACK;")
  sw("window.__PK=map;","window.__PK=map;const UPON=!/[?&]unpack=0\\b/.test(window.__Q||'')&&!!window.createImageBitmap;window.UNPACK=src=>{const b=UPON&&(BU[src]||BU[map(src)]);return b?createImageBitmap(b):Promise.reject(new Error('off'))};UNPACK.on=UPON;")
  return g
