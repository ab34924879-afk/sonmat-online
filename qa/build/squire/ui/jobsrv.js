/* 손맛 온라인 · 서버가 먼저 받아 준 전직만 확정 (ui/jobsrv.js, ?jobsrv=1, 기본 OFF, 시험판)
   예전: 기기에서 먼저 전직하고 몇 초 뒤에 저장한다. 두 기기에서 함께 누르면 둘 다 연출이 나오고, 늦은 쪽은 나중에 되돌아간다.
   지금: "전직한 기록"을 먼저 서버에 보낸다. 서버는 이 기기가 마지막으로 본 기록이 아직 그대로일 때만 받는다(저장 때 이미 쓰는 조건과 같다. 규칙 변경 없음).
     받아 줌: 그때 외형, 무기, 연출이 바뀐다.   이미 바뀌어 있음: 아무것도 바꾸지 않고 서버의 기록을 불러온다.
     답이 없음: 전직하지 않은 채로 둔다. 나중에 서버가 받은 것으로 밝혀지면 그때 그 직업으로 바꾼다 (두 번 고를 수 없다).
   고친 게임을 쓰는 사람까지 막지는 못한다: 그것은 서버가 캐릭터를 직접 가질 때 된다. */
(function(){'use strict';
if(!/[?&]jobsrv=1\b/.test(location.search))return;
const NM={knight:'여명기사',elf:'숲그림자',mage:'별술사'};
let E=null,busy=false,tag=null;
function wait(on){busy=on;document.body.classList.toggle('jobwait',on);clearTimeout(wait.t);
  if(!tag){tag=document.createElement('div');tag.id='jobWait';tag.hidden=true;tag.setAttribute('role','status');tag.textContent='서버 확인 중';const s=document.createElement('style');s.textContent='body.jobwait #jwBtn{display:none!important}#jobWait{position:fixed;z-index:24;left:50%;top:calc(9% + env(safe-area-inset-top));transform:translateX(-50%);padding:7px 18px;pointer-events:none;border:1px solid #d9a441;border-radius:8px;background:#17120b;color:#ffe3a0;font-size:14px}#jobWait[hidden]{display:none}';document.head.append(s);document.body.append(tag)}
  tag.hidden=true;if(on)wait.t=setTimeout(()=>{tag.hidden=false;place()},350)}
/* where the tag would lie over the minimap (phones held upright) it goes just below it, so 크게 stays in sight */
function place(){tag.style.top='';const m=document.getElementById('mapbox'),a=tag.getBoundingClientRect(),b=m&&m.getBoundingClientRect();if(b&&b.width&&a.left<b.right+4&&a.right>b.left-4&&a.top<b.bottom+4&&a.bottom>b.top-4)tag.style.top=Math.min(b.bottom+8,innerHeight*.4)+'px'}
/* the record as it would be after the change; the hero in play is put back untouched, all in one go */
function draft(c){const P=E.P,I=E.INV,k={cls:P.cls,clsLv:P.clsLv,hpA:P.hpA.slice(),hpP:P.hpP.slice(),hp:P.hp,mp:P.mp},eq={...I.eq},bag=I.bag.slice(),was=E.raw();
  try{E.turn(c);E.save();return E.raw()}finally{Object.assign(P,k);for(const s in I.eq)if(!(s in eq))delete I.eq[s];Object.assign(I.eq,eq);I.bag.length=0;I.bag.push(...bag);E.put(was);/* save() wrote the new class beside the name */E.name()}}
const slotOf=raw=>{try{return JSON.parse(raw).slots[E.slot]}catch(e){return null}};
/* the server holds this change: now, and only now, the hero in play turns */
function accept(raw){const s=slotOf(raw);if(!s||!NM[s.cls]||E.P.cls!=='squire')return;for(const L of s.hpP||[])if(!E.P.hpP.includes(L))E.P.hpP.push(L);E.apply(s.cls,s.hpA)}
async function ask(c){if(busy||!NM[c]||E.P.cls!=='squire')return;const C=E.CLOUD;
  if(!C.on||!C.S){E.toast('서버에 연결된 뒤 전직할 수 있어요');return}
  wait(true);let r;try{r=await C.claim(()=>draft(c),accept)}catch(e){r={k:'none'}}wait(false);
  if(r.k==='ok'){if(E.P.cls!==c)E.toast(`먼저 고른 ${NM[E.P.cls]||'직업'}로 전직했어요`);return}
  if(r.k==='taken'){const s=slotOf(r.c.raw);C.take(r.c);E.swap(s&&NM[s.cls]?`다른 기기에서 이미 ${NM[s.cls]}로 전직했어요. 그 기록을 불러옵니다`:'다른 기기에서 진행한 기록이 있어 불러옵니다. 그 뒤에 다시 전직해 주세요');return}
  E.toast('서버의 답이 없어 아직 전직하지 않았어요. 연결을 확인하고 다시 눌러 주세요')}
/* two tabs of one browser share the device record: a tab still showing the apprentice must not write over a change made in the other */
function stale(old){return!!(old&&E&&E.P.cls==='squire'&&NM[old.cls]&&old.nm===E.P.nm)}
let gone=false;function moved(old){if(gone)return;gone=true;E.swap(`다른 창에서 이미 ${NM[old.cls]}로 전직했어요. 그 기록을 불러옵니다`)}
/* two devices with the same hero left open: when one changes class, the other must not go on as an apprentice for the 45 s until the next ordinary check.
   While this hero is an apprentice the time stamp of the server copy is read now and then; a newer one loads that copy at once.
   What the old screen did in those seconds is not mixed in: its save carries the old condition, so the server refuses it.
   How often: level 10 on (may change class) every 2 s, below that every 10 s, and after 10 idle minutes every 30 s. A save of our own that the server took
   says the same thing (it is only taken when nobody else wrote), so the clock starts again from it: a hero who is hunting saves often enough that almost no extra read is made.
   Coming back to the front, or back online, asks at once. Nothing is read in the background */
const EVERY={ten:2000,low:10000,idle:30000};let looking=false,seenAt=0,moveAt=0;
const gap=()=>E.P.lv>=10?EVERY.ten:Date.now()-moveAt>600000?EVERY.idle:EVERY.low;
function near(now){if(looking||busy||!E||document.hidden||!E.on()||E.P.cls!=='squire')return;const C=E.CLOUD;if(!C.on||!C.S||!C.peek||!C.hooks.look)return;
  if(!now&&Date.now()-Math.max(seenAt,C.last||0)<gap()-50)return;looking=true;seenAt=Date.now();C.peek().then(n=>n&&C.hooks.look()).catch(()=>{}).then(()=>{looking=false})}
/* what to say when the newer copy is loaded: the class change itself, when that is what happened */
function told(c){const s=c&&slotOf(c.raw);return s&&E.P.cls==='squire'&&NM[s.cls]&&s.nm===E.P.nm?`다른 기기에서 이미 ${NM[s.cls]}로 전직했어요. 그 기록을 불러옵니다`:''}
window.JOBSRV={init(e){E=e;e.CLOUD.hooks.claimed=accept;moveAt=Date.now();for(const k of['pointerdown','keydown'])addEventListener(k,()=>{moveAt=Date.now()},{capture:true,passive:true});
  setInterval(()=>near(),500);document.addEventListener('visibilitychange',()=>{if(!document.hidden)near(true)});addEventListener('online',()=>setTimeout(()=>near(true),300))},ask,stale,moved,told,get busy(){return busy}};
})();
