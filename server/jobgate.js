'use strict';
/* 1차 전직을 해도 되는지 서버가 정한다. 기기가 말한 전투 상태, 거리, 레벨은 듣지 않는다: 모두 이 서버가 셈한 값이다.
   되면 '', 안 되면 까닭. 전직 뒤의 값과 무기는 char.js의 pickCls가, 한 번만 하기는 거래 번호(trade)가 맡는다 */
const CALM=5,NEAR=6,LV=10,hyp=Math.hypot;
module.exports=h=>{const c=h.ch,V=h.V,t=h.room.time;if(!c||!V)return'지금은 전직할 수 없어요';if(c.d.cls!=='squire')return'이미 전직했어요';if(!(c.d.lv>=LV))return`전직은 레벨 ${LV}부터 가능해요`;if(!h.alive)return'지금은 전직할 수 없어요';
  /* 나갔다 오거나 서버가 다시 켜지면 싸운 기록이 없으므로 들어온 때부터 센다: 끊었다 이어서 제한을 건너뛰지 못한다 */
  if(t-V.born<CALM)return'접속하고 잠시 뒤에 전직할 수 있어요';if(t-Math.max(V.last,V.atk,V.castT)<CALM||V.dot)return'전투가 끝나면 전직할 수 있어요';
  for(const m of h.room.live)if(!m.dead&&m.st==='chase'&&m.tgt===h&&m.lay===h.P.lay&&hyp(m.x-h.P.x,m.y-h.P.y)<NEAR)return'전투가 끝나면 전직할 수 있어요';return''};
Object.assign(module.exports,{CALM,NEAR,LV});
