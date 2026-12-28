# 같은 순간에 A, B, C 의 자리 찾기를 모두 불러 비교하는 판. 게임은 A 대로 진행한다
import os,shutil,subprocess
g=lambda v:open(f'/tmp/t/r30/src/{v}.js',encoding='utf8').read()
A,B,C=map(g,'ABC')
def strip(s,n):
  i=s.index('function strips28(');j=s.index('function edge28(',i);return s[i:j].replace('function strips28(','function strips28'+n+'(')
probe='''
const MOM=S.MOM={n:0,A:0,B:0,C:0,ref:0,refnotA:0,refnotB:0,refnotC:0,B2:0,wall:0,tA:[],tB:[],tC:[],row:[]};
function moment(m){const P=G.P,t=()=>performance.now(),ok=g=>G.free(g[0],g[1])&&G.los(g[0],g[1],P.x,P.y)&&!DEATH.some(q=>q[6]<LARGE&&hyp(q[0]-g[0],q[1]-g[1])<.9)&&S.fits(m,g[0],g[1])&&open(m,g[0],g[1]);
  const u0=UN,w0=m._sp.way,r1=stamp;let t0=t();const a=strips28A(m);const ta=t()-t0;const aw=a.filter(g=>!G.free(g[0],g[1])||!G.los(g[0],g[1],P.x,P.y)).length,a1=a.filter(ok);
  t0=t();let b=strips28B(m,false),tb;const first=b.filter(ok);let b1=first,second=0;if(!first.length&&b.some(g=>!G.free(g[0],g[1])||!G.los(g[0],g[1],P.x,P.y))){second=1;b=strips28B(m,true);b1=b.filter(ok)}tb=t()-t0;
  t0=t();const c=strips28C(m);const tc=t()-t0,c1=c.filter(ok);let ref=null,rd=0;
  for(let i=0;i<240&&!ref;i++){const q=i*Math.PI/120,x=cos(q),y=sin(q),d1=lim(m,P.x+x,P.y+y,1);for(let d=d1*.9995;d>.6;d-=.03){const g=[P.x+x*d,P.y+y*d];if(ok(g)){let z=1;for(const o of near(P.x,P.y,most(m)+NR(m),NB)){}ref=g;rd=d1-d;break}}}
  let wA=0,wB=0,wC=0,wR=0;const W=L=>L.some(g=>way(m,g));wA=W(a1);wB=W(b1);wC=W(c1);if(ref)wR=way(m,ref);m._sp.way=w0;UN=u0;
  MOM.n++;MOM.A+=wA;MOM.B+=wB;MOM.C+=wC;MOM.B2+=second;MOM.wall+=aw>0;MOM.ref+=!!wR;MOM.refnotA+=!!wR&&!wA;MOM.refnotB+=!!wR&&!wB;MOM.refnotC+=!!wR&&!wC;MOM.tA.push(ta);MOM.tB.push(tb);MOM.tC.push(tc);
  if(wB!==wA||wC!==wA||wR&&!wA)MOM.row.push([+now.toFixed(2),m.type,wA?1:0,wB?1:0,wC?1:0,wR?1:0,+rd.toFixed(2),b1[0]&&b1[0].map((v,i)=>+(v-(i?P.y:P.x)).toFixed(2)),c1[0]&&c1[0].map((v,i)=>+(v-(i?P.y:P.x)).toFixed(2)),ref&&ref.map((v,i)=>+(v-(i?P.y:P.x)).toFixed(2))])}
'''
s=A;i=s.index('function edge28(');probe='const RAYN=512,RAY=new Float32Array(RAYN);'+probe;s=s[:i]+strip(A,'A')+strip(B,'B')+strip(C,'C')+probe+s[i:]
k="S.stat.e28try=(S.stat.e28try||0)+1;";assert s.count(k)==1;s=s.replace(k,k+'if(window.MOMON)moment(m);')
open('/tmp/t/r30/src/M.js','w',encoding='utf8').write(s)
