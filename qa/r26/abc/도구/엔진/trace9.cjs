/* 악화된 시드의 켬 판: 처치 뒤 0.25초마다 죽은 자리 0.7칸 안에 설 수 있는 자리와 거기까지의 길이 있는가.
   설 자리 = S.can 이 참이고 살아 있는 모든 몸과의 간격이 필요 간격 이상, 기사 몸과 겹치지 않음 (기다리는 몸은 비켜 줄 수 있으므로 따로 셈). 길 = 0.05칸 격자, 앞줄 몸과 0.9배 이상 */
const run=require('./fork.cjs'),hyp=Math.hypot;
const seeds=(process.argv[2]||'812,813,836,840,868,871,876,888,891').split(',').map(Number),hz=+process.argv[3]||60;
for(const s of seeds)for(const on of[false,true]){const T=[];let mv={};const r=run(s,hz,on,on,1,8,(f,e,v,old)=>{const{L,S,P}=e;for(const m of L)if(!m.dead&&hyp(m.x-v.x,m.y-v.y)<1.6){const k=m.id;(mv[k]=mv[k]||{t:m.type,old:old.includes(m)?1:0,p:[]});if(f%(hz/2)===0)mv[k].p.push([+(f/hz).toFixed(1),+hyp(m.x-v.x,m.y-v.y).toFixed(2),m._sp.h])}
  if(f%(hz/4))return;const W=L.filter(m=>!m.dead&&!m.t.ranged&&!old.includes(m)&&m._sp.h!==1&&hyp(m.x-v.x,m.y-v.y)<3.2).sort((a,b)=>hyp(a.x-v.x,a.y-v.y)-hyp(b.x-v.x,b.y-v.y));let hard=null,soft=null,way=0;const seen=new Set();
  for(const m of W){if(seen.has(m.type))continue;seen.add(m.type);const x0=m.x,y0=m.y;let b=null,c=null;for(let i=-14;i<=14;i++)for(let j=-14;j<=14;j++){const x=v.x+i*.05,y=v.y+j*.05;if(hyp(x-v.x,y-v.y)>=.7)continue;m.x=x;m.y=y;if(!S.can(m)||S.heroBody(m)<1)continue;let q=9,z=9;for(const o of L)if(o!==m&&!o.dead){const g=S.sep(m,o)/S.need(m,o);if(o._sp.h===1)z=Math.min(z,g);q=Math.min(q,g)}if(q>=1&&(!b||q>b[2]))b=[x,y,q];if(z>=1&&(!c||z>c[2]))c=[x,y,z]}
   m.x=x0;m.y=y0;if(c&&!soft)soft=[m.id,m.type,+c[2].toFixed(2)];if(b&&!hard)hard=[m.id,m.type,+b[2].toFixed(2)];
   const t=b||c;if(t&&!way){const G=.05,Q=[[0,0]],V=new Set(['0,0']);for(let k=0;k<Q.length&&k<9000;k++){const[i,j]=Q[k];if(hyp(x0+i*G-t[0],y0+j*G-t[1])<.06){way=1;break}for(const[a,d]of[[1,0],[-1,0],[0,1],[0,-1]]){const I=i+a,J=j+d,k2=I+','+J;if(V.has(k2))continue;V.add(k2);m.x=x0+I*G;m.y=y0+J*G;if(hyp(m.x-v.x,m.y-v.y)>4||S.heroBody(m)<.98)continue;let ok=true;for(const o of L)if(o!==m&&!o.dead&&(o._sp.h===1)&&S.sep(m,o)/S.need(m,o)<.9){ok=false;break}if(ok)Q.push([I,J])}}m.x=x0;m.y=y0}}
  T.push([+(f/hz).toFixed(2),hard?1:0,soft?1:0,way])});
 console.log(JSON.stringify({seed:s,hz,켬:on,vic:r.vic,local:r.local,first:r.first,preN:r.preN,orders:r.orders,자리:T,둘레:mv}))}
