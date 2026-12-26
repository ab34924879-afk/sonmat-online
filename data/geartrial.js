/* 장비 설계 시험 규칙 (GEARTRIAL, B-191 B-192). 시험판: 주소에 ?setmix=1, ?elfsword=1, ?staff=a (또는 b, c) 가 있을 때만 켜진다. 정식 게임은 승인 전까지 그대로다.
   계산만 하는 파일이라 화면과 서버가 함께 쓴다 (브라우저: window.GEARTRIAL, Node: require). */
(root=>{
const q=typeof location!='undefined'?new URLSearchParams(location.search):new URLSearchParams('');
/* 같은 계열의 네 부위 세트, 앞에서 뒤로 갈수록 나중 세트 */
const FAMILY=[['guard','valor','dragon'],['sylv','gale','moon'],['star','aurora','astral']];
/* 섞어 입기: 나중 세트의 부위를 이전 세트의 부위로도 센다. 거꾸로는 세지 않는다.
   네 부위가 채워진 세트 가운데 가장 높은 것 하나만 켜진다. c: {세트: 부위 수} -> 켜진 세트만 4로 바꾼 새 값 */
function mix(c){const o={...c};
  for(const F of FAMILY){const n=F.map(k=>c[k]||0);
    for(let t=F.length-1,sum=0;t>=0;t--){sum+=n[t];if(sum>=4){for(const k of F)delete o[k];o[F[t]]=4;break}}}
  return o}
/* 요정이 활이 아닌 무기를 들었을 때. 몬스터와 싸울 때만 쓰고, 대결(PK)과 공성에는 쓰지 않는다 */
const SW={lo:.5,mid:.75,hi:1,at:23,cut:.3,bowRest:5};
/* 피해 증가 (4차 검수): 레벨 22까지 +50%, 레벨 23은 +75%, 레벨 24부터 +100%. 그 위로는 올리지 않는다 */
const swordUp=lv=>lv<SW.at?SW.lo:lv==SW.at?SW.mid:SW.hi;
const fits=(cls,kind)=>cls=='elf'&&kind!='bow'&&kind!='staff';
/* 준 피해. blade: 손에 든 무기로 직접 벤 것. 화살과 화살비는 날아가는 동안 검으로 바꿔 들어도 늘지 않는다 */
const deal=(dmg,o)=>api.sword&&fits(o.cls,o.kind)&&o.blade?Math.max(1,Math.round(dmg*(1+swordUp(o.lv)))):dmg;
/* 받은 피해. sinceBow: 마지막으로 활을 쏜 뒤 지난 초. 활을 쏘고 곧바로 검으로 바꿔도 5초 동안은 줄지 않는다 */
const take=(dmg,o)=>api.sword&&fits(o.cls,o.kind)&&!(o.sinceBow<SW.bowRest)?Math.max(1,Math.round(dmg*(1-SW.cut))):dmg;
/* 지팡이 강화 (B-193). 지금 규칙은 강화 수치의 절반을 내림해 주문력에 더한다: +1은 0, +2와 +3은 1.
   여기서 바꾸는 것은 몬스터에게 주는 마법 피해뿐이다. 치유량, MP, 대결은 지금 규칙 그대로 둔다.
   a: 단계마다 주문력 +1. b: 마법 피해 5, 11, 18% (주문력은 늘지 않음). c: 단계마다 주문력 +1과 마법 피해 2%.
   c의 비율은 +3에서 멈춘다. b의 +4~+7은 5차 검수에서 정한 24, 30, 36, 42%이고, 강화 상한이 풀린 만큼만 켜진다 (cap).
   오픈의 상한은 +3이라 기본값도 3이다. 시험할 때만 ?staffcap=5 또는 7 을 붙인다 */
const staffNow=e=>Math.floor(e/2),PCT={b:[0,5,11,18,24,30,36,42],c:[0,2,4,6]};
const capOf=e=>Math.min(e,api.staff=='b'?api.cap:3);
const staffSp=e=>api.staff=='a'||api.staff=='c'?e:api.staff=='b'?Math.max(0,staffNow(e)-staffNow(Math.max(3,capOf(e)))):staffNow(e);
const staffPct=e=>PCT[api.staff]?PCT[api.staff][capOf(e)]:0;
/* 마법 한 방에 더할 주문력 차이 */
const staffMore=e=>api.staff?staffSp(e)-staffNow(e):0;
const api={setmix:q.get('setmix')=='1',sword:q.get('elfsword')=='1',staff:/^[abc]$/.test(q.get('staff')||'')?q.get('staff'):'',cap:/^[57]$/.test(q.get('staffcap')||'')?+q.get('staffcap'):3,
  /* 느린 바람항 장궁 (B-198): 새 장비로만 있다. 기존 바람항 장궁은 그대로 둔다 */bow:q.get('galebow')=='1',SLOW:1.1,FAMILY,SW,mix,swordUp,deal,take,staffSp,staffPct,staffMore,
  sets:c=>api.setmix?mix(c):c};
if(typeof module!='undefined'&&module.exports)module.exports=api;else root.GEARTRIAL=api;
})(typeof window!='undefined'?window:globalThis);
