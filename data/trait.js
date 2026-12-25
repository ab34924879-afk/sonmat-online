/* 무기 특성 새기기 시험 규칙 (TRAIT, B-197). 시험판: 주소에 ?trait=1 이 있을 때만 켜진다. 정식 게임은 승인 전까지 그대로다.
   계산만 하는 파일이라 화면과 게임 서버가 함께 쓴다 (브라우저: window.TRAIT, Node: require).
   무기마다 번호 하나(id)를 두고, 특성은 무기 이름이 아니라 그 번호에 적는다. 강화 수치와 능력치는 읽지도 바꾸지도 않는다.
   켜면 저장 칸도 시험판 전용으로 나뉜다 (index.html 의 SKEY0). 정식 저장과 Firebase 에는 닿지 않는다. */
(root=>{
const q=typeof location!='undefined'?new URLSearchParams(location.search):new URLSearchParams('');
/* 1차 시험은 종족 특성 네 가지만 */
const KIND={
  b:{n:'짐승 사냥',t:'짐승',mat:'거친 발톱',up:.12},
  u:{n:'언데드 사냥',t:'언데드',mat:'식은 뼛가루',up:.12},
  g:{n:'거인과 골렘 사냥',t:'거인과 골렘',mat:'굳은 돌심',up:.12},
  h:{n:'사람형 사냥',t:'사람형',mat:'해진 휘장',up:.12}};
/* 몬스터 이름으로 나눈다. 여기에 없는 몬스터(늑대인간, 벌레, 정령, 마법 생물, 서리 왕국, 보스)는 어느 특성도 받지 않고 재료도 주지 않는다 */
const L=(k,s)=>s.split(',').map(n=>[n.trim(),k]);
const OF=new Map([
  ...L('b','가시멧돼지,가시덩굴 늑대,잿빛 사냥개,회색 늑대,검은 다이어울프,용암 사냥개,가시뿔 사슴,모래비늘 도마뱀전사,화염 도롱뇽,검은갈기 곰,돌이마 들소,바람갈기 표범,쇠사슬 감시견'),
  ...L('u','좀비,불꽃 해골,스켈레톤,묘지 구울,망령,통곡하는 묘지 마녀,늪 수렁귀,심연의 좀비,지옥불 해골,모래 미라,심연의 해골 기사,심연의 구울,원한의 망령,망자의 여왕,거인 해골 전사,거인의 망령,폐허 창지기,무너진 성벽 기사'),
  ...L('g','감시탑 가고일,벌판 오우거,흑요석 골렘,거인족 주술사,무덤 수호 거인,무덤 트롤,거인족 궁수,돌 골렘,룬 골렘,청동 태엽 전갈,수정 골렘,용암 골렘,강철 골렘,돌어깨 거한,협곡 파수장'),
  ...L('h','풀숲 고블린,떠돌이 광부 난쟁이,잿빛 파수꾼,잿빛 기사,잿빛 마법사,오크,난쟁이,오크 궁수,오크 전사,오크 주술사,어둠의 전사,숲 약탈자,사막 도적 궁수,심연의 흑기사,풀바다 사냥꾼,협곡 투석꾼')]);
const kindOf=t=>t&&!t.boss&&!t.guard?OF.get(t.name)||'':'';
/* 비용은 모두 시험값이다. 사람의 사냥 시간과 경제 검토를 거친 뒤에 정한다. back: 그 무기에 새긴 적이 있는 특성으로 되돌리기 */
const COST={first:{mat:100,gold:50000},change:{mat:50,gold:20000},back:{mat:0,gold:5000}};
/* 재료가 나올 확률: 몬스터의 체력 100마다 1% */
const chance=t=>kindOf(t)?Math.min(1,t.hp/10000):0;
/* 한 캐릭터의 특성 기록. mat: 재료 개수, tr: {무기 번호: {c: 지금 특성, k: [새긴 적이 있는 특성]}}, n: 마지막으로 준 번호(화면 시험판에서만 씀) */
const fresh=()=>({v:1,mat:{b:0,u:0,g:0,h:0},tr:{},n:0});
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),num=n=>Number.isSafeInteger(n)&&n>0?n:0;
/* 읽을 때 모양이 틀린 것은 버리고 나머지는 살린다 */
function clean(s){const o=fresh();if(!s||typeof s!='object')return o;for(const k in KIND)o.mat[k]=num(s.mat&&s.mat[k]);o.n=num(s.n);
  for(const id in s.tr||{}){const r=s.tr[id];if(!/^[1-9]\d{0,14}$/.test(id)||!r||!Array.isArray(r.k))continue;const k=[...new Set(r.k.filter(x=>typeof x=='string'&&own(KIND,x)))];if(k.includes(r.c)){o.tr[id]={c:r.c,k};o.n=Math.max(o.n,+id)}}return o}
/* 새기기 전에 묻기: {why} 또는 {how, mat, gold} */
function quote(s,id,k,gold){if(typeof k!='string'||!own(KIND,k))return{why:'없는 특성이에요'};const r=own(s.tr,id)?s.tr[id]:null;if(r&&r.c==k)return{why:'이미 새겨진 특성이에요'};
  const how=!r?'first':r.k.includes(k)?'back':'change',c=COST[how],o={how,mat:c.mat,gold:c.gold};
  if(s.mat[k]<c.mat)o.why=`${KIND[k].mat}이(가) ${c.mat-s.mat[k]}개 모자라요`;else if(!(gold>=c.gold))o.why='금화가 부족해요';return o}
/* 새기기, 바꾸기, 되돌리기. 되면 재료를 빼고 기록을 고친다. 금화는 부른 쪽에서 함께 뺀다. 실패할 확률은 없다 */
function engrave(s,id,k,gold){const o=quote(s,id,k,gold);if(o.why)return o;s.mat[k]-=o.mat;const r=own(s.tr,id)?s.tr[id]:s.tr[id]={c:k,k:[]};r.c=k;if(!r.k.includes(k))r.k.push(k);return o}
const drop=(s,id)=>{if(own(s.tr,id))delete s.tr[id]};
/* 몬스터에게 준 피해. 대결과 공성에서는 부르지 않는다 */
const deal=(s,id,dmg,t)=>{const r=id&&own(s.tr,id)?s.tr[id]:null;return r&&kindOf(t)==r.c?Math.max(1,Math.round(dmg*(1+KIND[r.c].up))):dmg};
/* 화면 시험판의 무기 번호: 물건 이름의 강화 수치 앞에 적는다 (w_knight~5+3). 특성을 새긴 무기에만 붙는다. 서버는 이미 있는 장비 번호를 쓴다 */
const idOf=k=>{const m=/~(\d+)/.exec(k||'');return m?m[1]:''},tag=(k,id)=>{const[a,e]=String(k).split('+');return a.split('~')[0]+'~'+id+(e?'+'+e:'')};
const api={on:q.get('trait')=='1',KIND,COST,OF,kindOf,chance,fresh,clean,quote,engrave,drop,deal,idOf,tag,s:fresh(),w:null,
  /* 화면이 부르는 것. 꺼져 있으면 아무 일도 하지 않는다 */
  hit:(dmg,t,w)=>api.on?deal(api.s,idOf(w),dmg,t):dmg,
  line:k=>{const r=api.on&&api.s.tr[idOf(k)];return r?`${KIND[r.c].n} · ${KIND[r.c].t} 몬스터에게 피해 +${Math.round(KIND[r.c].up*100)}%`:''}};
if(typeof module!='undefined'&&module.exports)module.exports=api;else root.TRAIT=api;
})(typeof window!='undefined'?window:globalThis);
