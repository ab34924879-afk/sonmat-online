/* 기사 보완 시험판 (주소에 ?wmap3=1&grow5=1&kn5=1 을 모두 붙일 때만 켜짐. 정식 게임에는 적용하지 않음)
   ① 방패 막기: 방패를 든 기사가 맞을 때 20%로 피해를 막고 HP 2% 회복 (주소에 &kn5cd=1 을 더하면 회복만 1초에 한 번)
   ② 짧은 돌진: 유저가 직접 공격을 누른 몬스터에게만. 스스로 대상을 찾지 않음. 공격하러 가는 몬스터가 2.5칸보다 멀면 0.5초 동안 2.2배로 달림, 3초마다
   ③ 세 번째 타격: 평타 세 번째마다 피해 2배. 공격 속도와 MP는 그대로
   결투에는 하나도 적용하지 않음. 그림과 소리는 새로 만들지 않고 글자로만 알림 */
window.KN5=(()=>{'use strict';
if(!window.GROW5||!/[?&]kn5=1\b/.test(location.search))return null;
const BLOCK=.2,HEAL=.02,FAR=2.5,MUL=2.2,RUN=.5,WAIT=3,THIRD=3,POW=2,HCD=/[?&]kn5cd=1\b/.test(location.search)?1:0;
let run=0,cd=0,n=0,hc=0;
const kn=e=>e.P.cls=='knight'&&!e.P.dead&&!(window.DUEL&&(DUEL.on||DUEL.busy&&DUEL.busy()));
/* 맞은 피해를 받아 실제로 줄 피해를 돌려줌. 0이면 막은 것 */
function block(dmg,e){if(!kn(e)||!e.shield||e.R()>=BLOCK)return dmg;
  if(!(hc>0)){hc=HCD;e.P.hp=Math.min(e.maxHp,e.P.hp+e.maxHp*HEAL)}e.float(e.P.x,e.P.y,'막기!','#bfe2ff');return 0}
/* 평타의 배수. 세 번째마다 2배 */
function third(mult,m,e){if(!kn(e)||mult!=null&&mult!=1)return mult;if(++n%THIRD)return mult;e.float(m.x,m.y,'강타!','#ffd98a');return(mult||1)*POW}
/* 다가가는 중이면 돌진을 시작하고 줄어드는 시간을 셈 */
function tick(dt,e){run=Math.max(0,run-dt);cd=Math.max(0,cd-dt);hc=Math.max(0,hc-dt);const t=e.target;
  if(cd>0||!kn(e)||!t||t.dead||t.duel||!e.P.mv||e.P.mv.x!==t.x&&e.P.pend!==t)return;
  if(Math.hypot(t.x-e.P.x,t.y-e.P.y)>FAR){run=RUN;cd=WAIT}}
const mv=()=>run>0?MUL:1;
return{block,third,tick,mv,BLOCK,HEAL,FAR,MUL,RUN,WAIT,THIRD,POW,HCD}})();
