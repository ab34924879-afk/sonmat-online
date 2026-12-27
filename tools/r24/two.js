/* 반대 방향 시험. 게임 엔진 그대로, 두 무리가 좁은 길을 서로 반대로 지난다.
   쫓는 무리(dir 1): 길목 저쪽 A 에서 나서 이쪽 B 의 캐릭터에게 온다. 엔진의 추격(SPACE.go)
   돌아가는 무리(dir -1): B 둘레에서 나서 A 너머의 제자리로 돌아간다. 엔진의 귀환(SPACE.home)
   다 온 몬스터는 치운다. 교착 = 아직 남은 몬스터 가운데 아무도 10초 동안 제 길을 반 칸도 줄이지 못한 때 */
RIG.two=async o=>{const g=s=>window.__qa(s),G=QA.G,p=g('P'),mobs=g('mobs'),hyp=Math.hypot,free=(x,y)=>window.__fr(x,y),dt=1/o.fps;
 await RIG.run({type:'orc',n:1,x:o.B[0],y:o.B[1],fps:30,sec:.1});
 const field=(T,cut)=>{const R=Math.ceil(26/.25),W=R*2+1,D=new Float32Array(W*W).fill(1e9),F=new Int8Array(W*W),B=[[[R,R]]];D[R*W+R]=0;const fr=(i,j)=>{const k=j*W+i;if(!F[k]){const X=T[0]+(i-R)*.25,Y=T[1]+(j-R)*.25;F[k]=free(X,Y)&&!(cut&&hyp(X-o.x,Y-o.y)<cut)?1:2}return F[k]===1};
  for(let q=0;q<B.length;q++)for(const[i,j]of B[q]||[]){const d=D[j*W+i];if(Math.floor(d/.25+1e-6)!==q)continue;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){if(!a&&!b)continue;const I=i+a,J=j+b;if(I<0||J<0||I>=W||J>=W||!fr(I,J)||a&&b&&(!fr(i,J)||!fr(I,j)))continue;const e=d+.25*hyp(a,b);if(e<D[J*W+I]-1e-6){D[J*W+I]=e;const z=Math.floor(e/.25+1e-6);(B[z]=B[z]||[]).push([I,J])}}}
  return(x,y)=>{const i=Math.round((x-T[0])/.25)+R,j=Math.round((y-T[1])/.25)+R;if(i<1||j<1||i>=W-1||j>=W-1)return 1e9;let d=D[j*W+i];if(d>=1e9)for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)d=Math.min(d,D[(j+b)*W+i+a]+.25);return d}};
 const toB=field(o.B),toC=field([o.x,o.y]),noC=field(o.B,o.w/2+.45)/* 길목을 막고 잰 길. 열고 잰 길보다 훨씬 멀면 저쪽(A)에 있다 */,sideA=(x,y)=>{const a=noC(x,y);return a>=1e9||a>toB(x,y)+1.2},cB=toB(o.x,o.y),types=o.type.split('+');
 QA.clear();for(let i=mobs.length;i--;)if(!mobs[i].pk&&hyp(mobs[i].x-o.B[0],mobs[i].y-o.B[1])<70||mobs[i].qa)mobs.splice(i,1);p.x=o.B[0];p.y=o.B[1];G.A.on=false;
 const L=[];const put=(ty,x,y)=>{const t={type:ty},A=RIG.shp(t);if(!free(x,y))return null;for(const m of L){const u=m.x-x,v=m.y-y;if(Math.abs(u)+Math.abs(v)<6){const c=RIG.shp(m);if(hyp((u-v)*32,(u+v)*18.4)<(A.r+A.c+c.r+c.c)*1.1)return null}}const m=G.mk(ty,x,y);L.push(m);return m};
 const nA=o.na??Math.ceil(o.n/2),nB=o.n-nA,I=new Map();
 const CA=RIG.cells(o.A[0],o.A[1],13).filter(c=>{const d=toB(c[0],c[1]);return d<1e8&&d>=cB+3.4}),CB=RIG.cells(o.B[0],o.B[1],13).filter(c=>{const d=toB(c[0],c[1]);return d<1e8&&toC(c[0],c[1])>=3.4&&d<cB+toC(c[0],c[1])-.8});
 /* 한쪽 무리를 다 놓고 다른 쪽. 돌아갈 제자리는 A 쪽 자리에서 하나씩 */
 let k=0;for(const c of CA){if(k>=nA)break;const m=put(types[k%types.length],c[0]+(Math.random()-.5)*.2,c[1]+(Math.random()-.5)*.2);if(m){k++;I.set(m,{dir:1})}}
 let q=0;for(const c of CB){if(q>=nB)break;const m=put(types[q%types.length],c[0]+(Math.random()-.5)*.2,c[1]+(Math.random()-.5)*.2);if(m){const h=CA[(q*3)%Math.min(CA.length,60)];m.hx=h[0];m.hy=h[1];m.st='return';m.aggro=false;q++;I.set(m,{dir:-1})}}
 /* s: 길목 가운데까지 남은 길. 지나면 음수 */
 const S=m=>{const e=I.get(m.__of||m),d=toC(m.x,m.y),cl=hyp(m.x-o.x,m.y-o.y)<o.w/2+.7,far=cl?toB(m.x,m.y)>cB:sideA(m.x,m.y),past=e.dir===1?!far:far;return past?-d:d};
 let F=o.auto?undefined:o.flow?o.flow({s:S,dir:m=>I.get(m)?.dir,x:o.x,y:o.y,w:o.w,mobs:()=>L}):null;if(window.SPACE)SPACE.flow=F;
 const M=METERX();for(const m of L){const e=I.get(m);e.s0=e.best=S(m);e.bt=0;e.t=null;e.far=0;e.stop=0;e.x=m.x;e.y=m.y}
 const TL=[];let T=0,all=0,dead=0,quiet=0,maxQ=0,cpu=0,step=0,qmax=0;const ev=o.events||null;
 while(T<o.sec){p.hp=G.maxHp();p.x=o.B[0];p.y=o.B[1];window.__dt=dt;for(const m of L){const e=I.get(m);if(m.dead)continue;if(e.dir===1)m.aggro=true}
  const t0=performance.now();g('time+=window.__dt;update(window.__dt)');{const c=performance.now()-t0;cpu+=c;if(o.times)o.times.push(c);if(o.breathe&&!(step%4))await new Promise(r=>setTimeout(r,0))}step++;T+=dt;M(L.filter(m=>!m.dead&&(!m._sp||m._sp.in||!SPACE.on)),dt,T);/* 캐릭터에게서 30칸(가로+세로) 넘게 떨어져 엔진이 쉬게 한 몬스터는 화면 밖이라 빼고 잰다 */if(o.auto&&!F){F=SPACE.flow;if(F)F.left=()=>{const l=F.lanes();let a=0,b=0;for(const q of l)for(const v of q.way.st.values())v===1?a++:b++;return{안:a,줄:b,통로:l.length,...F.st}}}if(ev)ev(T,L,I,F);if(o.dbg&&!(step%150))TL.push([Math.round(T),L.filter(m=>!m.dead&&I.get(m).dir>0).length,L.filter(m=>!m.dead&&I.get(m).dir<0).length,F&&F.lanes?F.lanes().map((q,i)=>q.way.r?`${i}(${q.x},${q.y}):${q.way.r}`:"").join(""):0,L.filter(m=>!m.dead&&S(m)<2.8).map(m=>m.type+(I.get(m).dir>0?'+':'-')+S(m).toFixed(1)).join(' ')]);
  let left=0,mv=false;for(const m of L){const e=I.get(m);if(e.t!=null||e.gone||m.dead)continue;const s=S(m),l=hyp(m.x-e.x,m.y-e.y);e.x=m.x;e.y=m.y;
   const near=e.dir===-1&&m.st==='idle'&&s<0&&hyp(m.x-m.hx,m.y-m.hy)<4;/* 게임이 제자리에 다 왔다고 본 몬스터 (다른 몬스터가 그 자리에 서 있으면 둘레에서 멈춘다) */if(e.dir===-1&&m.st!=='return'&&s>-3&&!e.re){m.st='return'}
   if(near||s<-(o.out||3)||e.dir===1&&toB(m.x,m.y)<3.2&&s<0){e.t=T;const i=mobs.indexOf(m);if(i>=0)mobs.splice(i,1);m.dead=true;m.qa=0;if(F&&F.gone)F.gone(m);mv=true;continue}
   left++;if(l<m.t.spd*dt*.2)e.stop+=dt;if(s<e.best-.5){e.best=s;e.bt=T;mv=true}e.far=Math.max(e.far,T-e.bt)}
  quiet=mv?0:quiet+dt;maxQ=Math.max(maxQ,quiet);if(quiet>=10&&quiet-dt<10)dead++;if(quiet>=30)break;/* 완전히 멈췄다: 더 볼 것이 없다 */if(!left){all=1;break}}
 /* 남은 몬스터: 캐릭터가 선 자리와 지형만으로도 몸이 지나갈 틈이 없는가 (다른 몬스터는 없다고 치고 0.05칸 간격으로 채워 본다) */
 const plugged=m=>{const g=.05,N=280,V=new Uint8Array((2*N+1)**2),e=I.get(m),Q=[[0,0]],ok=(x,y)=>free(x,y)&&window.__so(x,y)&&(SPACE.heroAt?SPACE.heroAt(m,x,y)>=1||SPACE.heroAt(m,x,y)>=SPACE.heroAt(m,m.x,m.y)-1e-6&&hyp(x-m.x,y-m.y)<.3:true);for(let h=0;h<Q.length;h++){const[i,j]=Q[h],x=m.x+i*g,y=m.y+j*g;if(!(h%16)){const s=S({x,y,__of:m});if(e.dir>0?s<-2||toB(x,y)<3.2&&s<0:s<-2)return false}for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const I=i+a,J=j+b;if(Math.abs(I)>N||Math.abs(J)>N)continue;const k=(J+N)*(2*N+1)+I+N;if(V[k])continue;V[k]=1;if(ok(m.x+I*g,m.y+J*g))Q.push([I,J])}}return true};
 const near1=window.SPACE&&SPACE.heroAt?L.filter(m=>!m.dead&&I.get(m).dir<0&&SPACE.heroAt(m,m.x,m.y)<1.3).length:0;/* 제자리로 돌아가려는데 캐릭터 몸에 붙어 선 몬스터 */
 const plug=window.SPACE&&SPACE.on?L.filter(m=>!m.dead&&plugged(m)).length:0;
 const E=[...I.values()],f=d=>E.filter(e=>e.dir===d),t=d=>{const a=f(d).filter(e=>e.t!=null).map(e=>e.t);return a.length?+Math.max(...a).toFixed(1):null},av=a=>a.length?+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(2):null;
 const SN=F&&F.left?F.left():null;if(window.SPACE)SPACE.flow=null;
 return{마리:L.length,쫓음:f(1).length,돌아감:f(-1).length,캐릭터가막음:plug,캐릭터옆멈춤:near1,길목폭:o.w,도착_쫓음:f(1).filter(e=>e.t!=null).length,도착_돌아감:f(-1).filter(e=>e.t!=null).length,끝_쫓음:t(1),끝_돌아감:t(-1),끝:all?+T.toFixed(1):null,평균도착:av(E.filter(e=>e.t!=null).map(e=>e.t)),멈춤초_마리당:av(E.map(e=>e.stop)),가장오래못나아감:+Math.max(...E.map(e=>e.far)).toFixed(1),모두멈춘가장긴초:+maxQ.toFixed(1),교착:dead,...M.Z,남은예약:SN,엔진ms_걸음당:+(cpu/step).toFixed(3),흐름ms:F&&F.ms?+(F.ms()/step).toFixed(4):0,걸린초:+T.toFixed(1),...(o.dbg?{TL,D:L.filter(m=>!m.dead).map(m=>[m.type,I.get(m).dir,+m.x.toFixed(2),+m.y.toFixed(2),+S(m).toFixed(1),m.st,m._sp&&m._sp.h,...(m.st==="return"&&m._sp?[m.hx,m.hy,m._sp.hm?{L:m._sp.hm.L&&m._sp.hm.L.slice(0,4),fail:m._sp.hm.fail,rs:+(m._sp.hm.rs-SPACE.dbg.now()).toFixed(1),ot:+(m._sp.hm.ot-SPACE.dbg.now()).toFixed(1),srs:+(m._sp.rs-SPACE.dbg.now()).toFixed(1)}:0]:[])])}:{})}};
