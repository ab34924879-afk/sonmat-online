/* 검수 전용 도구 2: panel.js 창에 단추를 더합니다. 1마리, 보스, 모든 몬스터, 섞어 부르기, 낮과 밤, 회복, 초기화,
   나머지 마을, 장비와 스킬, 실시간 p95와 끊김, 결과에 커밋과 오류 기록, TXT 저장.
   게임의 함수와 값을 그대로 부르기만 하고 전투 규칙은 바꾸지 않습니다. 바깥 이름은 window.QA 에 더합니다. */
(()=>{if(!window.QA||!window.__qa)return;
const G=QA.G,A=G.A,LOCAL=QA_SRV!='test',$=id=>document.getElementById(id),g=s=>window.__qa(s),say=t=>{$('qaSt').textContent=t};
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* ---------- 몬스터 ---------- */
const ALL=Object.entries(G.MT).filter(([,t])=>!t.guard).sort((a,b)=>a[1].lv-b[1].lv),MAX=40;
const alive=()=>A.added.filter(m=>!m.dead).length;
/* 지금 무리에 더함. 무리가 없으면 새 시험장에서 시작 */
function addMob(n,type,o={}){if(!G.MT[type])return 0;if(!A.on||!alive())return QA.crowd(n,type,o)||0;return G.ring(type,Math.max(0,Math.min(n,MAX-alive())))}
function mix(list,o={}){QA.clear();let n=0;for(const[k,c]of list)n+=addMob(c,k,o);return n}
const MIX={orc:['오크 무리와 대장군',[['orcw',10],['orca',5],['orcl',1]]],undead:['언데드',[['zombie',5],['skel',8],['wraith',3]]],desert:['사막과 왕전갈',[['lizard',6],['scorp',4],['bandit',3],['kscorp',1]]],big:['큰 몬스터',[['ogolem',5],['sgolem',3],['gskel',6]]]};
for(const k in MIX)MIX[k][1]=MIX[k][1].filter(x=>G.MT[x[0]]);
/* ---------- 상태 ---------- */
function heal(){const P=G.P;if(P.dead)G.revive();P.hp=G.maxHp();P.mp=G.maxMp();P.dot=null;return[Math.round(P.hp),Math.round(P.mp)]}
function reset(){QA.clear();if(QA.perf.running&&QA.perf.running())QA.perf.stop();QANET.delay=0;QANET.setFault('');DAYNIGHT.set(null);if(G.uiOpen)G.closeUI();const P=G.P;heal();P.buffs=[];P.cds={};G.place(139.5,141.5);hz();return true}
const TIME={낮:1800,해질녘:3500,밤:5400,새벽:7100};
const setTime=t=>{DAYNIGHT.set(t in TIME?TIME[t]:t==null?null:+t);return DAYNIGHT.clock()+(DAYNIGHT.night?' 밤':' 낮')};
/* ---------- 마을 ---------- */
const TOWN2=[['붉은모래 마을','DV'],['잿불 마을','IVC'],['서리성 마을','IKV']].map(([n,v])=>[n,g(v)]);
/* ---------- 장비와 스킬 (가짜 서버에서만: 시험 서버에서는 계정에 저장되므로 뺌) ---------- */
const SLOTS={w:'무기',sh:'방패·보조',h:'투구',a:'갑옷',g:'장갑',b:'신발',s:'속옷',p:'하의',r:'반지',n:'목걸이',e:'귀걸이',u:'벨트',c:'망토'};
const gear=()=>g('Object.keys(ITEMS).filter(k=>ITEMS[k].slot&&clsOk(ITEMS[k])).map(k=>[k,ITEMS[k].slot,ITEMS[k].name])');
function wear(k,e=0){if(!LOCAL)return'시험 서버에서는 쓸 수 없어요';const cap=G.maxE(k);e=Math.max(0,Math.min(isFinite(cap)?cap:0,e|0));const key=e?k+'+'+e:k,n=G.INV.bag.length;G.INV.bag.push(key);G.equipFromBag(n);const on=Object.values(G.INV.eq).includes(key);if(!on){const i=G.INV.bag.lastIndexOf(key);if(i>=0)G.INV.bag.splice(i,1)}G.save();return on?G.nameK(key)+'을(를) 입었어요. 공격력 '+G.atkTxt():'지금 차림으로는 입을 수 없어요 (양손 무기와 방패 등)'}
const skills=()=>g('Object.keys(SKL).filter(k=>k!="sk:atk"&&k!="sk:main"&&(SKSHOP[k]?SKSHOP[k].cls==P.cls:!!(window.SK40&&SK40.mine(k)&&(o=>{P.learn=[...o,k];try{return SK40.own(k)}finally{P.learn=o}})(P.learn)))).map(k=>[k,SKL[k]().name,knows(k)])');
function skill(k,on=true){if(!LOCAL)return'시험 서버에서는 쓸 수 없어요';const P=G.P,s=skills().find(x=>x[0]==k);if(!s)return'이 직업의 스킬이 아니에요';
  if(on){if(!P.learn.includes(k))P.learn.push(k);for(let i=0;i<P.hot.length;i++)if(P.hot[i]==k)P.hot[i]=null;P.hot[6]=k}else{P.learn=P.learn.filter(x=>x!=k);for(let i=0;i<P.hot.length;i++)if(P.hot[i]==k)P.hot[i]=null}
  g('renderHot()');G.save();return on?s[1]+': 배우고 7번 칸에 넣었어요':s[1]+': 잊었어요. 레벨로 배우는 스킬은 게임이 다시 넣을 수 있어요'}
/* ---------- 파티 회복 중복 (PR 391): 허수아비 동료가 한 번 회복시킨 뒤 다시 연결해, 같은 회복이 또 들어오는지 셈 ---------- */
let HN=0;g('n=>{const h0=healSelf;healSelf=function(){n();return h0.apply(this,arguments)}}')(()=>HN++);
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),until=async(f,ms)=>{const t=performance.now();while(performance.now()-t<ms){if(f())return true;await sleep(80)}return false};
async function partyHeal(){if(!LOCAL)return{결과:'가짜 서버에서만'};QA.clear();G.NET.quit();G.place(139.5,141.5);const id='qaheal';QANET.addBot(id,{n:'시험치유사',c:'mage',l:15,x:G.P.x+1.5,y:G.P.y+1});
  try{if(!await until(()=>G.NET.list().some(r=>r.uid==id),15000))return{결과:'확인 못 함',이유:'동료가 보이지 않음'};G.NET.invite(G.NET.list().find(r=>r.uid==id));if(!await until(()=>G.NET.party().length==1,15000))return{결과:'확인 못 함',이유:'파티가 되지 않음'};
    G.P.hp=Math.ceil(G.maxHp()*.3);HN=0;QANET.setBot(id,{hl:{u:QANET.uid,n:20,t:Date.now()}});if(!await until(()=>HN>0,4000))return{결과:'확인 못 함',이유:'첫 회복이 들어오지 않음'};const a=HN;
    QANET.setFault('offline');await sleep(300);QANET.setFault('');const back=await until(()=>QANET.es.size>0,11000);await sleep(1500);return{결과:!back?'확인 못 함':HN==a?'통과':'실패',회복횟수:HN,기대:1,설명:HN==a?'다시 연결해도 같은 회복이 또 들어오지 않음':'다시 연결하니 같은 회복이 한 번 더 들어옴 (정식 빌드 631의 알려진 문제, PR 391에서 고침)'}
  }finally{QANET.setFault('');QANET.delBot(id);G.NET.quit()}}
/* ---------- 실시간 프레임 (최근 5초의 p95, 다시 셀 때까지의 끊김) ---------- */
const R={t:0,f:[],h50:0,h100:0,max:0,s:performance.now()};const hz=()=>{Object.assign(R,{f:[],h50:0,h100:0,max:0,s:performance.now()})};
(function f(t){if(R.t&&!document.hidden&&!R.hid){const d=t-R.t;R.f.push([t,d]);while(R.f.length&&t-R.f[0][0]>5000)R.f.shift();if(d>=50)R.h50++;if(d>=100)R.h100++;if(d>R.max)R.max=d}R.hid=document.hidden;R.t=t;requestAnimationFrame(f)})(performance.now());
const live=()=>{const a=R.f.map(x=>x[1]).sort((x,y)=>x-y),n=a.length,s=a.reduce((x,y)=>x+y,0);return{평균ms:n?+(s/n).toFixed(1):null,p95ms:n?+a[Math.min(n-1,Math.floor(n*.95))].toFixed(1):null,끊김50ms이상:R.h50,끊김100ms이상:R.h100,최장ms:+R.max.toFixed(1),센초:Math.round((performance.now()-R.s)/1000)}};
/* ---------- 어떤 코드로 시험했나: 받은 게임 파일의 지문을 저장소 main 과 견줌 ---------- */
const MAN=window.QA_BUILD,CODE={판:MAN?MAN.name:'정식 게임과 같은 코드',빌드:'',커밋:'확인 중',게임파일지문:window.QA_SHA||'계산 못 함',main과같음:null};
if(MAN)Object.assign(CODE,{커밋:MAN.commit,갈라진정식커밋:MAN.base,바뀐파일:MAN.files,main과같음:false});else (async()=>{try{const api='https://api.github.com/repos/ab34924879-afk/sonmat-online/',j=async p=>{const r=await fetch(api+p);if(!r.ok)throw r.status;return r.json()},c=await j('commits/main'),t=await j('git/trees/'+c.sha),f=t.tree.find(x=>x.path=='index.html');CODE.커밋=c.sha;CODE.main과같음=!!f&&f.sha==window.QA_SHA;if(!CODE.main과같음)CODE.주의='배포가 끝나기 전이거나 다른 판이에요. 커밋 번호를 믿지 말고 지문을 적어 주세요.'}catch(e){CODE.커밋='확인 못 함 ('+(e&&e.message||e)+')'}})();
/* 결과마다 붙임. 재접속 시험은 화면을 새로 불러오므로, 그 전 화면의 기록 뒤에 이어 적음 */
const PAGE=Math.random().toString(36).slice(2),olds=new WeakMap();
let SNAP=null;setInterval(()=>{if(A.on&&alive())SNAP={몬스터:alive(),체력자동회복:!!A.god,시험용자동조작:!!A.auto,쓰러뜨리면채움:!!A.keep}},400);/* 재고 나면 치우므로 싸우는 동안의 조건을 기억 */
window.QA_MORE=o=>{if(!olds.has(o))olds.set(o,o.기록&&o.기록.화면!=PAGE?o.기록:null);const p=olds.get(o)||{콘솔오류:[],실패요청:[]};CODE.빌드=String(window.SONMAT_BUILD);o.코드=Object.assign({},CODE);
  const q=new URLSearchParams(location.search),qp=[...q].filter(([k])=>k!='r').map(x=>x.join('=')).join('&');o.측정조건={주소값:qp,서버:LOCAL?'가짜 서버':'시험 서버',공간엔진:window.SPACE&&SPACE.on?'켜짐 ('+SPACE.mode+')':'꺼짐 (정식 게임과 같음)',화질:['높음','보통','낮음'][G.lq],화질고정:q.has('gfx')&&q.get('drsmin')=='1',그림판:G.cvs.width+'x'+G.cvs.height,창크기:innerWidth+'x'+innerHeight,화면배율:devicePixelRatio,창가려짐:document.hidden,마지막전투:SNAP,게임시각:DAYNIGHT.clock()};
  o.기록={화면:PAGE,콘솔오류:[...p.콘솔오류,...QA_LOG.콘솔오류],실패요청:[...p.실패요청,...QA_LOG.실패요청]}};
/* ---------- TXT ---------- */
function txt(o){if(!o)return'';const L=[],one=v=>v&&typeof v=='object'?JSON.stringify(v):String(v);const walk=(k,v)=>{if(Array.isArray(v)){L.push('',`[${k}] ${v.length}개`);v.forEach((x,i)=>L.push(`${i+1}. `+(x&&typeof x=='object'?Object.entries(x).map(([a,b])=>a+': '+one(b)).join(' / '):x)))}else if(v&&typeof v=='object'){L.push('',`[${k}]`);for(const a in v)if(Array.isArray(v[a]))walk(k+' '+a,v[a]);else L.push(a+': '+one(v[a]))}else L.push(k+': '+v)};
  L.push('팔마리온 검수 결과');if(o.요약)L.push('요약: '+o.요약);for(const k in o)if(k!='요약')walk(k,o[k]);return L.join('\n')}
/* ---------- 창에 더하기 ---------- */
const P0=$('qaP'),sel=$('qaType'),opt=([k,t])=>`<option value="${k}">${esc(t.name)} Lv ${t.lv}</option>`;
sel.insertAdjacentHTML('beforeend',`<optgroup label="보스">${ALL.filter(x=>x[1].boss).map(opt).join('')}</optgroup><optgroup label="모든 몬스터 (레벨 순)">${ALL.filter(x=>!x[1].boss).map(opt).join('')}</optgroup>`);
P0.querySelector('[data-c="5"]').insertAdjacentHTML('beforebegin','<button data-c="1">1마리</button>');
P0.querySelector('[data-a="clear"]').insertAdjacentHTML('afterend',`<br>지금 무리에 더하기 ${[1,5,10].map(n=>`<button data-x="add" data-v="${n}">+${n}</button>`).join('')}<br>섞어 부르기 ${Object.entries(MIX).map(([k,m])=>`<button data-x="mix" data-v="${k}">${m[0]}</button>`).join('')}`);
const last=[...P0.querySelectorAll('[data-t]')].pop();last.insertAdjacentHTML('afterend',TOWN2.map((t,i)=>`<button data-x="town" data-v="${i}">${t[0]}</button>`).join(''));
const hunt=$('qaHunt').previousElementSibling;/* '이동' 제목 앞에 상태, 장비 */
hunt.insertAdjacentHTML('beforebegin',`<h4>상태와 시간</h4><button data-x="heal">HP·MP 가득</button><button data-x="reset">시험 상태 초기화</button><br>${Object.keys(TIME).map(k=>`<button data-x="time" data-v="${k}">${k}</button>`).join('')}<button data-x="time" data-v="">원래 시각</button>${LOCAL?`<h4>장비와 스킬</h4><select id="qxSlot" aria-label="장비 부위"></select><select id="qxItem" aria-label="장비"></select>+<input id="qxE" type="number" min="0" max="9" value="0" aria-label="장비 강화"><button data-x="wear">입기</button><br><select id="qxSk" aria-label="스킬"></select><button data-x="learn">배우고 7번 칸에</button><button data-x="forget">잊기</button>`:''}`);
$('qaLive').insertAdjacentHTML('afterend','<div id="qxLive" style="font:12px/1.4 monospace;color:#d8ffd0;white-space:pre-wrap"></div><button data-x="hz">끊김 다시 세기</button>');
P0.querySelector('[data-a="down"]').insertAdjacentHTML('afterend','<button data-x="txt">TXT로 받기</button>');
let LS=[];const items=()=>{$('qxItem').innerHTML=LS.filter(x=>x[1]==$('qxSlot').value).map(x=>`<option value="${x[0]}">${esc(x[2])}</option>`).join('')},sks=()=>{const v=$('qxSk').value;$('qxSk').innerHTML=skills().map(x=>`<option value="${x[0]}">${esc(x[1])}${x[2]?' (배움)':''}</option>`).join('');if(v)$('qxSk').value=v};
const fill=()=>{if(!LOCAL)return;LS=gear();const have=[...new Set(LS.map(x=>x[1]))];$('qxSlot').innerHTML=have.map(s=>`<option value="${s}">${SLOTS[s]||s}</option>`).join('');items();sks()};
if(LOCAL){$('qxSlot').onchange=items;const w=setInterval(()=>{if(G.started){clearInterval(w);fill()}},300)}
const fold=()=>{if(innerHeight<600||innerWidth<900){P0.hidden=true;$('qaBtn').setAttribute('aria-expanded','false')}};
P0.addEventListener('click',e=>{const b=e.target.closest('button[data-x]');if(!b)return;const x=b.dataset.x,v=b.dataset.v,o={god:$('qaGod').checked,auto:$('qaAuto').checked};
  if(x=='txt'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+txt(QA.report())],{type:'text/plain;charset=utf-8'}));a.download='palmarion-qa-b'+window.SONMAT_BUILD+'.txt';a.click();return}
  if(!G.started||document.body.dataset.qa=='run')return;/* 안내 글은 panel.js 가 냄 */
  if(x=='add'){const n=addMob(+v,sel.value,o);say(n?`${n}마리를 더했어요. 지금 ${alive()}마리`:'더 부를 수 없어요 (최대 40마리)');fold()}
  else if(x=='mix'){const n=mix(MIX[v][1],o);say(`${MIX[v][0]}: ${n}마리`);fold()}
  else if(x=='town'){QA.clear();const t=TOWN2[v][1];say(G.place(t.x,t.y));fold()}
  else if(x=='heal')say('HP '+heal().join(' · MP '));
  else if(x=='reset'){reset();say('몬스터, 버프, 재사용 시간, 시각, 통신 장애를 처음으로 돌리고 솔빛 마을로 왔어요. 장비와 레벨까지 돌리려면 "이 캐릭터로 다시 시작"을 눌러 주세요')}
  else if(x=='time')say('게임 시각 '+setTime(v||null));
  else if(x=='wear')say(wear($('qxItem').value,+$('qxE').value));
  else if(x=='learn'||x=='forget'){say(skill($('qxSk').value,x=='learn'));sks()}
  else if(x=='pheal'){say('파티 회복을 시험하는 중이에요 (약 10초)');partyHeal().then(r=>{QA.show({시험:'파티 회복 중복',환경:QA.env(),파티회복:r});say('파티 회복 중복: '+r.결과)})}
  else if(x=='hz'){hz();say('끊김을 처음부터 다시 세요')}});
setInterval(()=>{if(P0.hidden)return;const r=live();$('qxLive').textContent=`프레임 평균 ${r.평균ms??'-'}ms · p95 ${r.p95ms??'-'}ms (최근 5초) · 끊김 50ms ${r.끊김50ms이상}번, 100ms ${r.끊김100ms이상}번, 최장 ${r.최장ms}ms (${r.센초}초 동안)\n게임 시각 ${DAYNIGHT.clock()} · 부른 몬스터 ${alive()} · 콘솔 오류 ${QA_LOG.콘솔오류.filter(x=>x.종류=='오류').length} · 실패한 요청 ${QA_LOG.실패요청.filter(x=>!x.흉내).length}`},500);
const bot=P0.querySelector('[data-a="bots"]');if(bot)bot.insertAdjacentHTML('afterend','<button data-x="pheal">파티 회복 중복 시험</button>');
Object.assign(QA,{partyHeal,add:addMob,mix,MIX,heal,reset,time:setTime,wear,gear,skill,skills,live,recount:hz,code:()=>CODE,txt:()=>txt(QA.report()),mobs:()=>ALL.map(([k,t])=>[k,t.name,t.lv,!!t.boss])});
})();
