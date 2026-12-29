'use strict';
/* 파티 공동 전투의 후보 규칙 넷 (상점·경제 6차 통합의 2-1, 2-2, 2-4, 3-7에서 고른 값). 운영자가 정하기 전이라 모두 꺼져 있다.
   켜는 법: COOP=rest,heal,swap,gold 가운데 볼 것만 적어 서버를 켠다. 꺼 두면 지금 규칙과 한 값도 다르지 않다.
   몬스터의 이동, 충돌, 자리 고르기는 건드리지 않는다. swap은 "누구를 볼까"를 정하는 서버의 셈(room.js aim)에서 피해 기억만 줄인다 */
const NAMES=['rest','heal','swap','gold'],ON=Object.fromEntries(NAMES.map(k=>[k,String(process.env.COOP||'').split(',').map(s=>s.trim()).includes(k)]));
const hyp=Math.hypot,O={
  /* 쉬는 파티원 보호. max: 마지막 기여 뒤 이만큼(초)까지. HP(별술사는 MP도)가 low 아래면 시작하고 hpOk와 mpOk까지 차면 끝난다. still초 가만히, 20칸 안의 파티원이 mate초 안에 기여, gain초 안에 HP나 MP가 실제로 오름. 싸운 시간만큼 쌓이고 cap초까지.
     win, busy: 최근 win초 가운데 싸운 시간(마지막 기여 뒤 3초까지)이 busy 이상이어야 한다. 파티로 셈을 시작한 지 win초가 안 되면 그때까지의 시간(적어도 first초)으로 나눈다. 짧게 치고 오래 쉬는 유저를 막는다 */
  rest:{max:60,low:.6,hpOk:.85,mpOk:.6,still:.5,mate:15,gain:20,cap:60,win:120,busy:.35,first:30},
  /* 회복 기여: 몬스터에게 잃은 HP를 least 이상 채운 회복 한 번에 참여 gain초 */
  heal:{least:8,gain:20},
  /* 몸빵 교대: 몬스터에게서 away칸 넘게 awayT초 떨어져 있고 quiet초 안 때리면 그 유저가 준 피해를 잊어 간다 (tau초마다 약 37%로). 다시 때리면 줄어든 값에서 이어진다. 1.3배를 넘어야 돌아서는 것은 그대로다. 보상의 피해 셈(m.dm)은 바꾸지 않는다 */
  swap:{quiet:5,away:3.5,awayT:3,tau:6}};
function rest(h,mates,t,dt,o=O.rest){const V=h.V,P=h.P;if(!V)return false;const g=h.rst||(h.rst={cr:0,need:false,x:P.x,y:P.y,still:0,hp:V.hp,mp:V.mp,up:t,t0:t,f:new Float32Array(o.win),s:Math.floor(t)}),[X,Y]=V.max(),hp=V.hp/X,mp=P.cls==='mage'?V.mp/Y:1;
  for(const s=Math.floor(t);g.s<s;){if(s-g.s>o.win)g.s=s-o.win;g.f[++g.s%o.win]=0}if(t-h.act<=3){g.cr=Math.min(o.cap,g.cr+dt);g.f[g.s%o.win]+=dt}if(hp<o.low||mp<o.low)g.need=true;else if(hp>=o.hpOk&&mp>=o.mpOk)g.need=false;
  if(hyp(P.x-g.x,P.y-g.y)>.004){g.still=0;g.x=P.x;g.y=P.y}else g.still+=dt;if(V.hp>g.hp+1e-6||V.mp>g.mp+1e-6)g.up=t;g.hp=V.hp;g.mp=V.mp;
  const ok=g.need&&g.cr>0&&g.f.reduce((a,b)=>a+b,0)>=o.busy*Math.min(o.win,Math.max(o.first,t-g.t0))-1e-3&&g.still>=o.still&&t-h.act<=o.max&&t-h.act>.5&&!(t-V.castT<=.5)&&t-g.up<=o.gain&&h.alive&&h.joined()>0&&mates.some(q=>q!==h&&q.alive&&q.P.lay===P.lay&&t-q.act<=o.mate&&hyp(q.P.x-P.x,q.P.y-P.y)<=20);
  if(ok){h.partT+=dt;g.cr-=dt}return ok}
/* 도움이 된 만큼 e를 받아 참여로 친다 */
const heal=(h,e)=>{if(!ON.heal){if(e>=1)h.joinIn()}else if(e>=O.heal.least)h.joinIn(0,O.heal.gain)};
const dealt=(m,k)=>m.dm&&m.dm.get(k)||0;
/* 몬스터가 기억하는 피해 */
function threat(m,k){const d=dealt(m,k),q=ON.swap&&m.lh&&m.lh.get(k);return q?(q.v0+Math.max(0,d-q.d0))*Math.exp(-q.f/O.swap.tau):d}
/* h가 m을 때렸다 (빗나간 것도) */
function struck(m,h,t){if(!ON.swap)return;const M=m.lh||(m.lh=new Map()),d=dealt(m,h.dk);let q=M.get(h.dk);if(!q||d<q.last)M.set(h.dk,q={t,f:0,v0:0,d0:0,last:0,far:0});if(q.f>0){q.v0=(q.v0+q.last-q.d0)*Math.exp(-q.f/O.swap.tau);q.d0=q.last;q.f=0}q.last=d;q.t=t;q.far=0}
function tick(R,dt){const t=R.time;if(ON.swap)for(const m of R.live){if(!m.lh)continue;if(m.dead||m.st==='idle'||!m.dm){m.lh=null;continue}for(const[k,q]of m.lh){const h=R.byDk(k);if(!h||!h.alive)continue;q.far=h.P.lay!==m.lay||hyp(h.P.x-m.x,h.P.y-m.y)>=O.swap.away?q.far+dt:0;if(t-q.t>O.swap.quiet&&q.far>=O.swap.awayT)q.f+=dt}}
  if(ON.rest)for(const h of R.heroes.values())if(h.pty)rest(h,R.mates(h),t,dt)}
/* 금화 n닢을 자격 있는 유저 L에게 똑같이. 합은 언제나 n이고, 남는 한 닢은 지금까지 가장 덜 받은 유저부터 */
function gold(n,L){const q=Math.floor(n/L.length),P=L.map(h=>({h,n:q}));let r=n-q*L.length;for(const p of P)p.h.gOwe=(p.h.gOwe||0)+r/L.length;for(const p of P.slice().sort((a,b)=>b.h.gOwe-a.h.gOwe)){if(r--<=0)break;p.n++;p.h.gOwe--}return P.filter(p=>p.n)}
module.exports={ON,O,NAMES,rest,heal,threat,struck,tick,gold};
