'use strict';
/* 경험치와 전리품을 나누는 규칙. 숫자는 모두 여기에서 바꾼다 (분배 비율은 성장·경제 설계에서 정한다).
   확정 사항: 몬스터 한 마리의 경험치 총량은 몇 명이 잡아도 같다. 파티 추가 경험치와 추가 드롭은 0%이고, 그런 값을 넣을 자리도 두지 않는다. */
const RULES={
  partyMax:4,      /* 정식 기본 인원. PARTY_CAP까지 올릴 수 있다 */
  range:20,        /* 죽은 몬스터에서 이만큼(칸) 안에 있어야 몫이 있다 */
  /* 참여 시간(초): 때리기, 도움이 된 회복, 싸우면서 맞아 주기가 한 번에 gain초씩 쌓이고(1초에 한 번까지, active초까지) 가만히 있으면 줄어든다.
     계속 싸우던 유저는 30초 쉬어도 몫이 있고, 30초에 한 번 툭 치는 유저는 몫이 없다 */
  active:30,gain:3,
  enough:5,        /* 참여 시간이 이만큼은 있어야 한다: 한 번 때린 것으로는 모자란다 */
  dealt:.1,        /* 또는 그 몬스터에게 파티가 준 피해의 1인 몫에서 이만큼을 넘게 혼자 냈거나 */
  tank:15,         /* 이 시간(초) 안에 스스로 싸운 유저가 맞은 것만 참여로 친다: 서서 맞기만 하는 것은 아니다 */
  levelPow:0,      /* 파티 안에서 레벨의 몇 제곱에 비례해 나누나. 0이면 똑같이 */
  /* 레벨 차이 (시험값 2026-12-25, 운영자 승인 뒤 확정): 함께 몫을 받는 유저 가운데 가장 높은 레벨과의 차이가 이만큼까지면 제 몫의 이 비율만 받는다.
     깎인 만큼은 누구에게도 가지 않는다: 총량이 혼자보다 커지는 일은 없고, 낮은 유저를 데리고 다닌다고 높은 유저가 더 받지도 않는다 */
  gap:[[5,1],[10,.7],[15,.3],[Infinity,0]],
  /* 우두머리 증표 (시험값 2026-12-28, 운영자 승인 전): 한 마리에 하나, 가장 많이 싸운 무리의 자격 있는 유저 한 명에게. 8시간 구간마다 캐릭터에 하나인 것은 게임과 같다.
     'turn' 차례: 함께 잡을 때마다 사람 수로 나눈 몫이 쌓이고, 가장 많이 쌓인 유저가 받으며 하나를 덜어 낸다. 'least' 지금까지 가장 적게 받은 유저. 'draw' 추첨. '' 주지 않음 */
  mark:'turn',
  invite:60        /* 파티 신청이 살아 있는 시간(초) */
};
const PARTY_CAP=8;
const gapRate=n=>RULES.gap.find(([m])=>n<=m)[1];
const partyMax=()=>Math.max(1,Math.min(PARTY_CAP,RULES.partyMax|0));
/* dealt: [[유저, 준 피해]...] (자격이 있는 유저만), mates(유저): 그 유저 파티의 자격 있는 파티원들(자신 포함)
   무리(파티 또는 혼자)끼리는 준 피해만큼, 파티 안에서는 RULES대로 나눈다. 큰 무리부터 [{d, L:[유저], W:[몫]}] */
function groups(dealt,mates,key=h=>h.pty||h){const G=new Map();for(const[h,d]of dealt){const k=key(h);let g=G.get(k);if(!g)G.set(k,g={d:0,top:h,td:-1,L:k===h?[h]:mates(h)});g.d+=d;if(d>g.td){g.td=d;g.top=h}}
  const A=[...G.values()].sort((a,b)=>b.d-a.d),sum=A.reduce((s,g)=>s+g.d,0)||1;for(const g of A){const w=g.L.map(h=>Math.pow(Math.max(1,h.P.lv),RULES.levelPow)),t=w.reduce((s,v)=>s+v,0);const hi=Math.max(...g.L.map(h=>h.P.lv));g.W=w.map((v,i)=>v/t*g.d/sum*gapRate(hi-g.L[i].P.lv))}return A}
/* 떠난 유저들 left: [[레벨, 준 피해]...]. 그 피해의 몫은 남은 유저가 나누되, 받는 유저마다 떠난 유저와의 레벨 차이 비율만큼만 받는다. 깎인 만큼은 누구에게도 가지 않는다 */
function absent(A,left){if(!left.length)return;const here=A.reduce((s,g)=>s+g.d,0),sum=here+left.reduce((s,[,d])=>s+d,0);for(const g of A)g.L.forEach((h,i)=>{g.W[i]*=(here+left.reduce((s,[lv,d])=>s+d*gapRate(lv-h.P.lv),0))/sum})}
/* xp: 숫자, 또는 유저마다 혼자 잡았을 때의 경험치를 주는 함수 (성장 시험값: 레벨 차이에 따라 다르다). 정수로 나누되 합은 언제나 xp와 같다 (레벨 차이로 깎인 만큼만 작다). 남는 점수는 지금까지 가장 덜 받은 유저부터 1씩 */
function split(xp,A){const P=[],of=typeof xp==='function'?xp:()=>xp;for(const g of A)g.L.forEach((h,i)=>{const w=of(h)*g.W[i],v=Math.floor(w+1e-9);P.push({h,v,w});h.owed=(h.owed||0)+w-v});let left=Math.round(P.reduce((s,p)=>s+p.w,0)+1e-6)-P.reduce((s,p)=>s+p.v,0);
  for(const p of P.slice().sort((a,b)=>b.h.owed-a.h.owed)){if(left<=0)break;if(!p.w)continue;p.v++;p.h.owed--;left--}return P}
/* L: [{o: 쌓인 몫, g: 지금까지 받은 수}...] (자격 있고 이번 구간에 아직 받지 않은 유저만). 받을 유저의 자리, 없으면 -1. o와 g를 고친다: 쌓인 몫을 모두 더한 값은 변하지 않는다 */
function pickMark(L,mode=RULES.mark,R=Math.random){if(!mode||!L.length)return-1;const v=mode==='turn'?r=>r.o:mode==='least'?r=>-r.g:()=>0;for(const r of L)r.o+=1/L.length;const hi=Math.max(...L.map(v)),T=L.map((r,i)=>i).filter(i=>v(L[i])>hi-1e-6),i=T[Math.floor(R()*T.length)];L[i].o-=1;L[i].g++;return i}
module.exports={pickMark,gapRate,RULES,PARTY_CAP,partyMax,groups,absent,split};
