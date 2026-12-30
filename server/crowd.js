'use strict';
/* 사람 수에 맞춘 몬스터 (2026-12-30 운영자 선택, 시험판. 기본은 꺼짐: --crowd로 켠다)
   같은 사냥터에서 싸우고 있는 유저가 둘째부터 한 명 늘 때마다 몬스터 자리가 더 열린다. 넷까지만 세고, 혼자면 원래와 똑같다.
   파티인지는 보지 않는다: 파티 보너스가 아니다. 늘어난 몬스터의 능력치, 경험치, 금화, 드롭은 원래 몬스터와 같다.
   사람이 줄면 남는 자리는 잡힌 뒤 다시 나타나지 않고, 싸우지 않고 아무에게도 보이지 않으면 사라진다 */
const W=require('./world'),hyp=Math.hypot;
const O={cap:4,              /* 세는 사람 수의 상한 */
  per:[[50,.5],[100,.25]],   /* 원래 몬스터가 이만큼까지인 사냥터는 한 명마다 원래 수의 이 비율. 그보다 많으면 늘리지 않는다 */
  ground:36,hub:6,           /* 사냥터의 크기(칸), 사냥터의 가운데를 찾는 거리 */
  near:30,                   /* 자리에서 이만큼 안에서 싸우는 유저를 센다 */
  gain:3,keep:60,enough:10,  /* 싸움에 참여한 1초마다 3초씩 쌓이고(60초까지) 가만히 있으면 준다. 10초를 넘으면 센다 */
  kills:3,span:60,           /* 또는 이 시간(초) 안에 경험치 몫을 이만큼 받았으면 센다: 넷이 한 마리에 몰려 때릴 차례가 드문 유저도 센다. 몫은 제대로 싸운 유저만 받으므로 가끔 툭 치는 유저는 세지 않는다 */
  room:6,see:30,sid:20000};
const NAT=m=>!m.t.boss&&!m.t.guard&&!m.tmp;
/* 난수 대신 늘 같은 셈: 서버를 껐다 켜도 늘어나는 자리가 같다 */
const rnd=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
class Grid{constructor(c){this.c=c;this.g=new Map()}k(l,i,j){return l*1e6+j*1e3+i}
  add(o){const k=this.k(o.lay,Math.floor(o.x/this.c),Math.floor(o.y/this.c));let a=this.g.get(k);if(!a)this.g.set(k,a=[]);a.push(o)}
  near(l,x,y,r,f){for(let j=Math.floor((y-r)/this.c);j<=Math.floor((y+r)/this.c);j++)for(let i=Math.floor((x-r)/this.c);i<=Math.floor((x+r)/this.c);i++){const a=this.g.get(this.k(l,i,j));if(a)for(const o of a)if(hyp(o.x-x,o.y-y)<=r)f(o)}}}
/* 자리는 서버가 켜질 때 한 번 정한다 */
function plan(mobs){const B=mobs.filter(NAT).map(m=>({m,lay:m.lay,x:m.hx,y:m.hy})),G=new Grid(12),all=new Grid(4),boss=mobs.filter(m=>m.t.boss),S=new Grid(12),L=[];for(const b of B)G.add(b);for(const m of mobs)all.add({lay:m.lay,x:m.hx,y:m.hy});
  for(const b of B){let n=0;G.near(b.lay,b.x,b.y,O.ground,()=>n++);b.n=n}
  B.forEach((b,i)=>{let n=0;G.near(b.lay,b.x,b.y,O.hub,o=>{if(o.n>n)n=o.n});const p=(O.per.find(([k])=>n<=k)||[0,0])[1];if(!p)return;const F=W.floors[b.lay],R=rnd(b.m.sid*7919),e=Math.round(1/p);
    for(let s=2;s<=O.cap;s++){if((i+s)%e)continue;/* 몬스터마다 돌아가며: 한 명마다 몬스터 e마리에 한 자리씩 */
      for(let k=0;k<40;k++){const a=R()*6.283,d=2.5+R()*4,x=b.x+Math.cos(a)*d,y=b.y+Math.sin(a)*d;if(x<1||y<1||x>W.N-1||y>W.N-1||!F.free(x,y,.4,false)||F.town(x,y)||!F.los(b.x,b.y,x,y))continue;let ok=!boss.some(q=>q.lay===b.lay&&hyp(q.hx-x,q.hy-y)<8);if(ok)all.near(b.lay,x,y,2,()=>ok=false);if(!ok)continue;
        const q={i:L.length,type:b.m.type,lay:b.lay,x,y,need:s,m:null,life:0};L.push(q);all.add(q);S.add(q);break}}});return{S,L}}
/* 경험치 몫을 받을 때마다 (room.js) */const got=(h,t)=>{const k=h.cwK||(h.cwK=[]);k.push(t);if(k.length>O.kills)k.shift()};
/* 1초에 한 번 */
/* 자리는 켤 때 정한다 (0.2초쯤): 게임이 도는 동안 틱이 멈추지 않게 */const init=R=>Object.assign(plan(R.mobs),{open:new Set()});
function tick(R){const C=R.crowd,t=R.time,want=new Map(),on=[];
  for(const h of R.heroes.values()){let p=(h.cwP||0)-1;if((h.gainT||0)>(h.cwT??-1)){p+=O.gain;h.cwT=h.gainT}h.cwP=p=Math.max(0,Math.min(O.keep,p));const k=h.cwK;if((p>O.enough||k&&k.length>=O.kills&&t-k[0]<=O.span)&&h.alive&&!h.gone)on.push(h)}
  if(on.length>1)for(const h of on)C.S.near(h.P.lay,h.P.x,h.P.y,O.near,q=>want.set(q,(want.get(q)||0)+1));
  const free=(q,r)=>{for(const h of R.heroes.values())if(h.P.lay===q.lay&&hyp(h.P.x-q.x,h.P.y-q.y)<=r)return false;return true};
  for(const[q,n]of want)if(n>=q.need){if(q.m)q.m.noresp=0;else if(free(q,O.room)){q.m=R.add({sid:O.sid+q.i,type:q.type,x:q.x,y:q.y,lay:q.lay});q.m.life=q.life;q.m.extra=1;C.open.add(q);R.log('spawn',{m:q.m.sid,type:q.type,l:q.life,x:q.x,y:q.y})}}
  for(const q of C.open)if((want.get(q)||0)<q.need){const m=q.m;m.noresp=1;if(!m.own&&(m.dead?t-(m.deadT??(m.deadT=t))>3:m.st==='idle'&&!m.tgt&&m.hp>=m.t.hp&&free(m,O.see)&&free(q,O.see))){q.life=m.life+1&255;R.erase(m);q.m=null;C.open.delete(q)}}else q.m.deadT=undefined}
module.exports={O,init,tick,got,plan};
