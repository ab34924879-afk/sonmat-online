'use strict';
/* 사람 수에 맞춘 몬스터 (crowd.js) */
const Room=require('./room'),C=require('./crowd'),W=require('./world'),crypto=require('crypto');let ok=0,bad=0;const T=(n,c,x)=>{c?ok++:(bad++,console.log('실패:',n,x??''))};
const K={cls:'knight',lv:35},Z=[[20,0,287,548,2.5],[25,0,522,423,1.6],[35,2,615,430,2.3],[15,0,64,206,1]];
const mk=(o={crowd:1})=>{const R=new Room(Object.assign({test:true},o));R.bossTick=()=>{};return R};
const near=(R,l,x,y,r=36)=>R.mobs.filter(m=>m.lay===l&&!m.dead&&!m.t.boss&&!m.t.guard&&Math.hypot(m.hx-x,m.hy-y)<r).length;
/* 싸운 것처럼: 참여만 쌓는다. 유저는 사냥터 가장자리에 서 있고 움직이지 않는다 */
const go=(R,H,sec,who)=>{for(let i=0;i<sec;i++){R.time+=1;R.tickN+=30;H.forEach((h,k)=>{if(who(k,i))h.joinIn()});C.tick(R)}};
const at=(R,n,l,x,y)=>Array.from({length:n},(_,i)=>{const h=R.join('u'+i,Object.assign({},K,{x,y,lay:l}));h.conn={};h.setLay(l);h.P.x=x;h.P.y=y;return h});
for(const[lv,l,x,y,mul]of Z){const N=lv+'레벨 ';
  {const R=mk(),b=near(R,l,x,y);go(R,at(R,1,l,x,y),90,()=>1);T(N+'혼자면 그대로',near(R,l,x,y)===b)}
  {const R=mk(),b=near(R,l,x,y);go(R,at(R,4,l,x,y),90,k=>!k);T(N+'셋이 가만히 있으면 그대로',near(R,l,x,y)===b)}
  {const R=mk(),b=near(R,l,x,y);go(R,at(R,2,l,x,y),200,(k,i)=>!k||i%10===0);T(N+'10초에 한 번 툭 치는 유저는 세지 않음',near(R,l,x,y)===b)}
  {const R=mk(),b=near(R,l,x,y,30),H=at(R,4,l,x,y),MT0=JSON.stringify(W.MT);go(R,H,90,k=>k<2);const two=near(R,l,x,y,30);go(R,H,90,()=>1);
    /* 유저가 선 자리 둘레 6칸에는 나타나지 않는다: 비켜서면 채워진다 */H.forEach(h=>h.P.x+=8);go(R,H,5,()=>1);const four=near(R,l,x,y,30);T(N+'넷이면 늘어남',Math.abs(four/b-mul)<.35,[b,two,four]);T(N+'둘이면 그보다 적게 늘어남',mul===1?two===b:two>b&&two<four,[b,two,four]);
    const X=R.mobs.filter(m=>m.extra),B=R.mobs.filter(m=>!m.extra);T(N+'늘어난 몬스터는 원래 것과 같은 능력치, 경험치, 드롭',X.every(m=>m.t===W.MT[m.type])&&JSON.stringify(W.MT)===MT0);
    T(N+'번호가 겹치지 않음',new Set(R.mobs.map(m=>m.sid)).size===R.mobs.length&&X.every(m=>m.sid>=2e4&&m.sid<59000));
    T(N+'설 수 있는 땅, 마을 밖, 다른 자리와 2칸 넘게',X.every(m=>W.floors[l].free(m.hx,m.hy,.4,false)&&!W.floors[l].town(m.hx,m.hy)&&R.mobs.every(o=>o===m||o.lay!==l||Math.hypot(o.hx-m.hx,o.hy-m.hy)>=2)));
    /* 죽음과 다시 나타남 */const m=X[0];if(m){m.dead=true;m.resp=1;R.deadL.add(m);R.tick();for(let i=0;i<60;i++)R.tick();T(N+'잡으면 다시 나타남',!m.dead&&m.life===1,[m.life,m.dead])}
    go(R,H,80,k=>!k);T(N+'보고 있는 동안은 눈앞에서 사라지지 않음',mul===1||R.mobs.some(m=>m.extra));
    if(m){const q=[...R.crowd.open].find(q=>q.m===m);m.dead=true;m.resp=1e9;R.deadL.add(m);for(let i=0;i<5;i++)R.tick();go(R,H,6,k=>!k);T(N+'혼자 남은 뒤 잡은 것은 다시 나타나지 않음',!q.m&&!R.byId.has(m.sid));}
    H.forEach(h=>{h.P.x=W.start[0];h.P.y=W.start[1];h.setLay(0)});for(let i=0;i<30;i++)R.tick();go(R,H,5,()=>0);T(N+'모두 떠나면 원래 수로',R.mobs.length===W.mobs.length,R.mobs.length-W.mobs.length);
    if(m){const id=m.sid;H.forEach(h=>{h.setLay(l);h.P.x=x;h.P.y=y});go(R,H,60,()=>1);const n=R.byId.get(id);T(N+'다시 열린 자리는 다음 생으로 센다 (늦은 타격이 새 몬스터에게 가지 않음)',!n||n.life===2,n&&n.life)}}
  {const R=mk(),b=near(R,l,x,y),H=at(R,4,l,x,y);for(let i=0;i<120;i++){if(i%15===0)H.forEach(h=>C.got(h,R.time));go(R,H,1,()=>0)}const e=near(R,l,x,y);T(N+'때릴 차례가 드물어도 15초마다 경험치 몫을 받으면 셈',mul===1?e===b:e>b,[b,e])}
  {const R=mk(),b=near(R,l,x,y),H=at(R,2,l,x,y);for(let i=0;i<200;i++){if(i%45===0)C.got(H[1],R.time);go(R,H,1,k=>!k)}T(N+'45초에 한 마리만 거드는 유저는 세지 않음',near(R,l,x,y)===b)}
  {const R=mk(),b=near(R,l,x,y,30),H=at(R,8,l,x,y);go(R,H,90,()=>1);const e=near(R,l,x,y,30),R2=mk();go(R2,at(R2,4,l,x,y),90,()=>1);T(N+'여덟이어도 넷까지만 셈',e===near(R2,l,x,y,30),[b,e])}
  {const R=mk(),b=near(R,l,x,y),H=at(R,4,l,x,y);H.forEach(h=>h.pty='p'+h.uid);go(R,H,90,()=>1);const a=near(R,l,x,y);const Q=mk(),I=at(Q,4,l,x,y);I.forEach(h=>h.pty='p0');go(Q,I,90,()=>1);T(N+'파티여도 아니어도 같음',a===near(Q,l,x,y),[b,a])}}
/* 껐을 때와, 켜고 혼자일 때: 주사위와 시계를 고정하고 보낸 꾸러미를 바이트까지 견준다 */
const film=(o,n)=>{const r0=Math.random,d0=Date.now;let s=12345,t=1.7e12;Math.random=()=>(s=(s*16807)%2147483647)/2147483647;Date.now=()=>Math.round(t);try{const R=new Room(Object.assign({test:true},o)),D=crypto.createHash('sha1');R.epoch='x';const H=Array.from({length:n},(_,i)=>{const h=R.join('u'+i,Object.assign({},K,{x:287,y:548}));h.sq=0;h.conn={};h.setLay(0);h.setDown(287+i*1.5,548);return h});let hits=0;
  for(let i=0;i<30*60;i++){t+=1000/30;for(const h of H){const m=R.nearMobs(0,287,548,24).filter(m=>!m.t.boss&&!m.t.guard)[h.hid];if(m&&i%20===0&&h.alive){if(Math.hypot(m.x-h.P.x,m.y-h.P.y)>1&&h.F.free(m.x+.7,m.y,.3,true)){h.P.x=m.x+.7;h.P.y=m.y}h.hits.push({s:++h.sq,m:m.sid,l:m.life&255,x:1});hits++}h.dead=false;h.hpP=100}R.tick();if(i%3===0)for(const h of H){const b=R.snapshot(h);D.update(Buffer.isBuffer(b)?b:Buffer.from(b.buffer||b));D.update(JSON.stringify(h.events));h.events.length=0}}
  return[D.digest('hex'),hits,R.stat.kills,R.mobs.filter(m=>m.extra).length]}finally{Math.random=r0;Date.now=d0}};
module.exports={film};
if(require.main===module){try{const a=film({},1),b=film({crowd:1},1),c=film({},4),d=film({crowd:1},4);T('켜고 혼자면 보낸 꾸러미가 끈 것과 바이트까지 같음',a[0]===b[0]&&a[1]>20,[a,b]);T('켜고 넷이면 달라짐 (견주는 방법이 맞는지)',c[0]!==d[0]&&d[3]>0,[c,d]);if(process.argv[2]==='--film')console.log(a,c)}catch(e){bad++;console.log(e)}
console.log(`사람 수에 맞춘 몬스터: ${ok} 통과, ${bad} 실패`);process.exit(bad?1:0)}
