/* 목록 순서가 결과를 바꾸지 않는가. node order-test.js [observer.js 경로] */
global.window=global;require(process.argv[2]?require('path').resolve(process.argv[2]):'./observer.js');const A=require('assert');
const mk=(x,y,hx,hy)=>({x,y,hx,hy,st:'return',type:'s',ak:0,hs:0,jz:0});
/* 외길에서 마주 선 한 쌍 + 넓은 방에서 제자리에 서 있는 귀환 몬스터 n 마리. 자리와 목적지는 늘 같다 */
const free=(x,y)=>x>=1&&x<=8&&y>=1&&y<=8||x>8&&x<14&&Math.abs(y-4)<=.2||x>=14&&x<=40&&y>=1&&y<=30;
const run=(n,order,budget=1e9)=>{const m=[mk(10.8,4,20,4),mk(11.4,4,2,4)];for(let i=0;i<n;i++)m.push(mk(15+(i%8)*2.4,10+(i/8|0)*2.2,15+(i%8)*2.4,28));const k=order(m.map((_,i)=>i)),L=k.map(i=>m[i]);
 const J=JAM({budget,mobs:L,P:{x:20,y:7},free,meta:{s:{ground:20}},passes:[{x:11,y:4,w:.4,A:[4,4],B:[18,4]}]});for(let i=0;i<40*30;i++)J.step(1/30);const R=J.end();return{교착:R.교착,초:R.사건.map(e=>e.초),판정못한비율:R.판정못한비율,오래못본:R.오래못본몬스터}};
const O={앞:a=>a,뒤:a=>[...a].reverse(),섞음1:a=>[...a].sort((x,y)=>(x*7919%101)-(y*7919%101)),섞음2:a=>[...a].sort((x,y)=>(x*104729%97)-(y*104729%97))};
let bad=0;for(const n of[18,38,39,58,98])for(const b of[1e9]){const R=Object.entries(O).map(([k,f])=>[k,run(n,f,b)]),same=R.every(([,r])=>r.교착===1&&Math.abs(r.초[0]-R[0][1].초[0])<.3);if(!same)bad++;console.log(same?'PASS':'FAIL',n+2+'마리',R.map(([k,r])=>`${k} ${r.교착}건 ${r.초.join()||'-'}초 못봄${r.판정못한비율}`).join(' | '))}
if(!process.argv[2])A.equal(bad,0);
