/* 막힘 판정 전수 비교. cwd 는 r29 실험 폴더, ENGINE=all.js. node barred-grid.cjs 우두머리 개수 씨앗 [경계]
   실제 종별 몸 크기, 실제 사거리, 실제 공격 가능 판정(reachB). 우두머리와 앞줄 하나를 놓고 한 단계 움직인 뒤의 실제 상태에서 판정한다.
   참값: 우두머리 자리에서 기사 쪽으로 0.0005칸씩 가며 처음 때릴 수 있게 되는 점을 찾고, 그 전에 앞줄과 몸이 닿는지 본다 */
const scene=require(process.cwd()+'/out/scene.cjs');const[,,boss,N,seed,edge]=process.argv;
const {S,P,mobs,put,step,MT,env,rand}=scene(+seed,30,1);env.hurt=()=>{};const X=S.dbgx,hyp=Math.hypot,B=['orc','orcg','zombie','ogre','gwolf','igolem','skel','troll','orcl'].filter(k=>MT[k]&&!MT[k].ranged&&k!==boss);
const R={boss,n:0,버림:0,막힘:0,열림:0,A:{틀림막힘:0,틀림열림:0},B:{틀림막힘:0,틀림열림:0},경계:{n:0,A:0,B:0},B틀림깊이:[],A틀림깊이:[],때리는자리:0,보기:[],ms:{A:0,B:0}};
const T0=()=>Number(process.hrtime.bigint())/1e6;
for(let i=0;i<200;i++){mobs.length=0;put(boss,rand()*6.283,3);step()}
for(let c=0;R.n<+N&&c<+N*60;c++){mobs.length=0;P.x=344+rand();P.y=334+rand();const a=rand()*6.283,d=1.3+rand()*1.9,k=B[rand()*B.length|0];put(boss,a,d);const e=.6+rand()*d*.95;put(k,a+(rand()-.5)*2.4/Math.max(.8,e),e);const[m,b]=mobs;m.bossUp=true;m.lastHit=m.upAt=1;m.skCd=99;const q0=[m.x,m.y,b.x,b.y];step();
 const s=m._sp,q=b._sp;if(!s||!q||!s.in||!q.in){R.버림++;continue}if(S.sep(m,b)/X.need(m,b)<.98||S.heroBody(m)<.98||S.heroBody(b)<.98||hyp(m.x-q0[0],m.y-q0[1])>.2){R.버림++;continue}
 const D=hyp(m.x-P.x,m.y-P.y),u=(P.x-m.x)/D,v=(P.y-m.y)/D,ready=t=>X.reachB(m,m.x+u*t,m.y+v*t)||X.hsep(m,m.x+u*t,m.y+v*t,s.px,s.py,P.x,P.y)<X.nh(m)*X.hf();
 let stop=D,hit=null,deep=0;const s0=S.sep(m,b)+1e-6,nd=X.need(m,b)*X.wf(),closer=hyp(b.x-P.x,b.y-P.y)<D;for(let t=0;t<=D;t+=.0005){if(ready(t)){stop=t;break}if(!closer||!t)continue;const g=X.sep(m.x+u*t,m.y+v*t,s.px,s.py,b.x,b.y,q.px,q.py);if(g<nd&&g<s0){hit??=t;deep=Math.max(deep,1-g/nd)}}
 if(stop===0){R.때리는자리++;continue}
 /* 경계: 앞줄에 처음 닿는 점(멈춤을 무시)과 때리기 시작하는 점의 차이 */
 let touch=null;for(let t=.0005;t<=Math.min(D,stop+.1)&&closer;t+=.0005){const g=X.sep(m.x+u*t,m.y+v*t,s.px,s.py,b.x,b.y,q.px,q.py);if(g<nd&&g<s0){touch=t;break}}const near=touch!=null&&Math.abs(touch-stop)<.06;if(edge&&!near)continue;
 R.n++;const ref=hit!=null;ref?R.막힘++:R.열림++;let t0=T0(),ra;for(let z=0;z<20;z++)ra=!!X.barA(m);R.ms.A+=(T0()-t0)/20;t0=T0();let rb;for(let z=0;z<20;z++)rb=!!S.barred(m);R.ms.B+=(T0()-t0)/20;if(near)R.경계.n++;
 for(const[n,r]of[['A',ra],['B',rb]])if(r!==ref){R[n][r?'틀림막힘':'틀림열림']++;if(near)R.경계[n]++;R[n+'틀림깊이'].push(ref?+deep.toFixed(5):+(touch-stop).toFixed(5));if(R.보기.length<30)R.보기.push({판:n,앞줄:k,참:ref,우두머리:[m.x-P.x,m.y-P.y],앞:[b.x-P.x,b.y-P.y],멈춤:stop,닿음:hit??touch,깊이:deep})}}
for(const k of['A틀림깊이','B틀림깊이']){const z=R[k].sort((a,b)=>a-b);R[k]=z.length?{수:z.length,중간:z[z.length>>1],최대:z.at(-1),최소:z[0]}:null}for(const k in R.ms)R.ms[k]=+(R.ms[k]/R.n).toFixed(5);console.log(JSON.stringify(R));
