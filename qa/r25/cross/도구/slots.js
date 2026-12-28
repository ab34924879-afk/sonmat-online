/* node slots.js : 몬스터 종류마다 캐릭터 둘레에 때릴 수 있게 동시에 설 수 있는 가장 많은 수 (게임 코드의 SPACE.fits 와 SPACE.sepAny, SPACE.need 를 그대로 씀)와 들판에 실제로 몰려 있는 수 */
const L=require('/tmp/w24/tools/r21/lib'),fs=require('fs');
(async()=>{const S=await L.serve('/tmp/w24');const out={};for(const mode of ['e12','s']){const O=await L.open(S.port,'cls=knight&g=m&lv=30&enh=3&gfx=0&drsmin=1&space='+mode,{seed:1});
 out[mode]=await O.p.evaluate(()=>{window.requestAnimationFrame=()=>0;const G=QA.G,P=G.P;QA.crowd(1,'orc');window.__qa('update(1/30)');const R={};
  const types=Object.keys(SPACEMETA).filter(k=>G.MT[k]&&!G.MT[k].ranged);
  for(const type of types){const t=G.MT[type],mk=(x,y)=>({type,t,x,y,hp:1});const C=[];for(let i=-36;i<=36;i++)for(let j=-36;j<=36;j++){const x=P.x+i*.05,y=P.y+j*.05,m=mk(x,y);m._sp={px:0,py:0,cr:.5};let ok=false;try{ok=SPACE.fits(m,x,y)}catch(e){ok=null}if(ok){delete m._sp;C.push(m)}}
   const n0=2*SPACE.shape(mk(0,0)).r-.05;/* 가장 많이 겹치지 않게 고르기: 각도 순으로 놓는 탐색을 여러 시작에서 */
   const ang=C.map(m=>Math.atan2(m.y-P.y,m.x-P.x)),ID=C.map((_,i)=>i).sort((a,b)=>ang[a]-ang[b]);let best=0;const free=(s,i)=>s.every(q=>SPACE.sepAny(C[q],C[i])>=n0);
   const N=ID.length;for(let st=0;st<N;st+=Math.max(1,Math.floor(N/120))){const s=[ID[st]];for(let k=1;k<N;k++){const i=ID[(st+k)%N];if(free(s,i))s.push(i)}best=Math.max(best,s.length)}
   let q=7;const rnd=()=>(q=(q*48271)%2147483647)/2147483647;for(let e=0;e<1500&&N;e++){const s=[];for(let k=0;k<60;k++){const i=Math.floor(rnd()*N);if(free(s,i))s.push(i)}best=Math.max(best,s.length)}
   R[type]={이름:t.name,레벨:t.lv,우두머리:!!t.boss||undefined,몸폭px:+(n0+.05).toFixed(0),설수있는좌표수:N,동시최대:best}}return R});
 if(mode==='e12')out.들판=await O.p.evaluate(()=>{QA.clear();const M=QA.G.mobs.filter(m=>!m.pk&&!m.t.guard),R={};for(const m of M){const r=R[m.type]=R[m.type]||{수:0,반경8칸최대:0};r.수++;const hx=m.hx??m.x,hy=m.hy??m.y;const c=M.filter(o=>o.type===m.type&&Math.hypot((o.hx??o.x)-hx,(o.hy??o.y)-hy)<8&&(o.lay??null)===(m.lay??null)).length;r.반경8칸최대=Math.max(r.반경8칸최대,c)}return R});
 await O.b.close()}S.close();fs.writeFileSync('/tmp/t/x25/원본/slots.json',JSON.stringify(out,null,1));
 for(const k in out.e12)console.log(k,JSON.stringify(out.e12[k]),'게임사거리',out.s[k].동시최대,JSON.stringify(out.들판[k]||null))})().catch(e=>{console.log(e);process.exit(1)});
