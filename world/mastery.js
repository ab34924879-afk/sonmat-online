/* 손맛 온라인 · 무기 숙련 기록과 칭호 (시험: ?sqpack=1&sqmst=1, 기본 꺼짐)
   경험치를 받은 처치를 그때 든 무기 종류로 세고, 장비 창에 숫자와 칭호를 보여 줍니다. 능력치는 바뀌지 않습니다.
   진짜 기록은 서버 쪽 규칙(functions/mastery.js)이 갖습니다. 게임은 새로 잡은 수만 묶어서 보내고 답을 받아 보여 줍니다.
   시험판은 정식 Firebase에 아무것도 보내지 않습니다. 이 기기 안에서 같은 규칙을 돌리고, 자동 시험에서만 내 컴퓨터(localhost)의 시험 서버로 보냅니다.
   index.html: apply(E), 처치 kill(m), 장비 창 draw(), 머리 위 칭호 heads(ctx,...) */
window.MASTERY=(()=>{'use strict';
const Q=new URLSearchParams(location.search);if(Q.get('sqpack')!='1'||Q.get('sqmst')!='1')return null;
const FLUSH=300,EVERY=5000,RETRY=60000,N=5;let E=null,C=null,V=null,busy=false,since=0,nextTry=0,sid='',cur='';
const LS=localStorage,key=()=>`af-mst:${E.acct()}:${E.slot()}`;
const url=(()=>{const u=Q.get('msturl');try{return u&&/^(localhost|127\.0\.0\.1)$/.test(new URL(u).hostname)?u:''}catch(e){return''}})();
const load=(k,d)=>{try{return JSON.parse(LS.getItem(k))||d}catch(e){return d}},put=(k,v)=>{try{LS.setItem(k,JSON.stringify(v))}catch(e){}};
/* 아직 못 보낸 수 p 와, 답을 기다리는 묶음 b. 앱이 꺼져도 남고, 같은 번호로 다시 보내므로 두 번 더해지지 않는다. 다른 캐릭터의 것이면 버린다 */
let S=null;const blank=()=>({nm:E.P().nm,id:'',p:[0,0,0,0,0],b:null,seq:0,sid});
const keep=()=>put(key(),S),sum=a=>a.reduce((x,y)=>x+y,0);
function seat(){const k=key()+'|'+E.P().nm;if(cur==k&&S)return;cur=k;V=null;S=load(key(),null);
  if(!S||S.nm!==E.P().nm||!Array.isArray(S.p)||S.p.length!=N||S.lv>=2&&E.P().lv==1)S=blank();since=Date.now();call({op:'get'})}
/* 이 기기 안에서 서버 흉내: 같은 규칙 파일을 쓰고, 문서는 시험 전용 칸에 둔다 */
async function local(m){const k='af-mst-trial:'+E.acct(),h=E.hero(m.slot),r=C.handle(load(k,null),h,m,Date.now(),rid);if(r.doc)put(k,r.doc);return r.out}
async function remote(m){const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(m),signal:AbortSignal.timeout?AbortSignal.timeout(15000):undefined});if(!r.ok)throw Error(r.status);return r.json()}
/* 늦게 온 옛 답이 더 새로운 답을 덮지 않게, 보낸 차례보다 앞선 답은 화면에 쓰지 않는다 */
let rq=0,rs=0;
async function call(m){if(!C)return null;const seatK=cur,n=++rq;try{const o=await(url?remote:local)(Object.assign({slot:E.slot(),id:S.id,nm:S.nm.slice(0,24),lv:E.P().lv},m));if(seatK!=cur)return null;if(o.ok&&n>rs){rs=n;const was=V;V=o;if(o.id&&o.id!==S.id){S.id=o.id;keep()}news(was,o)}draw();return o}catch(e){return null}}
function news(was,o){if(!was)return;for(const t of o.titles)if(!was.titles.includes(t)){E.log(`칭호를 얻었습니다: ${C.TITLES[t]}. 장비 창에서 고를 수 있어요.`,'#E8DEC5');E.toast(`새 칭호: ${C.TITLES[t]}`)/* 작은 알림. 화면을 덮는 큰 글씨는 사라지는 동안 잔상처럼 보여 쓰지 않는다 */}}
async function flush(){if(!S||busy||Date.now()<nextTry)return;if(!S.b){if(!sum(S.p))return;S.b={sid:S.sid,seq:++S.seq,add:S.p.map(v=>Math.min(v,1200))};S.p=S.p.map((v,i)=>v-S.b.add[i]);keep()}
  busy=true;const st=S,o=await call({op:'add',sid:S.b.sid,seq:S.b.seq,add:S.b.add});busy=false;
  if(st!==S)return;if(o&&o.why=='other'){/* 이 기기가 들고 있던 것은 지운 캐릭터의 기록이다 */S=blank();cur='';seat();return}
  if(o&&(o.ok||o.why=='add'||o.why=='id')){S.b=null;since=Date.now();keep();draw()}else nextTry=Date.now()+RETRY}
const count=()=>{const k=V?V.k.slice():[0,0,0,0,0];if(S)for(let i=0;i<N;i++)k[i]+=S.p[i]+(S.b?S.b.add[i]:0);return k};
/* 묶음은 5분마다, 새 칭호 문턱을 넘은 순간, 화면을 벗어날 때 보낸다 */
function kill(m){if(!E||!C||!(m.t.xp>0)||m.t.guard)return;const i=E.kind();if(i<0)return;seat();S.p[i]++;S.lv=E.P().lv;keep();if(V&&C.titles(count()).some(t=>!V.titles.includes(t)))flush();if(E.open()=='eqOv')draw()}
function draw(on){const o=document.getElementById('mstBox');if(!o||!E||!on&&E.open()!='eqOv')return;seat();if(!V){o.innerHTML='<b>무기 숙련 기록</b><small>기록을 불러오는 중이에요.</small>';return}
  const k=count();o.innerHTML=`<b>무기 숙련 기록</b><div class="mk">${C.WN.map((w,i)=>`<span>${w}<i>${k[i].toLocaleString()}</i></span>`).join('')}</div><p>다섯 무기 숙련 칭호는 전직 전에만 획득할 수 있습니다. 전직 후에는 직업에 따라 사용할 수 없는 무기가 생깁니다.</p>`+(V.titles.length?`<div class="mt"><button data-t="0" class="${V.sel?'':'on'}">칭호 숨김</button>${V.titles.map(t=>`<button data-t="${t}" class="${V.sel==t?'on':''}">${C.TITLES[t]}</button>`).join('')}</div>`:'')}
/* 머리 위 칭호. L=[칭호 ID, X, 체력 막대 위 끝 Y, 순서(0 나)] 목록. 내 칭호를 먼저 놓고, 가까운 사람부터 자리가 비어 있을 때만 그린다.
   글자가 최대 폭을 넘으면 먼저 작게(최소 85%), 그래도 넘으면 끝을 줄인다. busy: 이름과 체력 막대 자리 */
const GAP=5,WMAX=132,fit=new Map();
function line(c,t,fz,max){const q=t+'|'+fz.toFixed(2)+'|'+max.toFixed(1);let r=fit.get(q);if(r)return r;const f=z=>{c.font=`${z}px "Gowun Dodum",sans-serif`;return c.measureText(t).width};let w=f(fz),z=fz;if(w>max){z=Math.max(fz*.85,fz*max/w);w=f(z);while(w>max&&t.length>2){t=t.replace(/…$/,'').slice(0,-1)+'…';w=f(z)}}if(fit.size>80)fit.clear();fit.set(q,r={t,z,w});return r}
function heads(c,L,busy,fz,zm){if(!C||!L.length)return;c.save();c.textAlign='center';c.lineJoin='round';L.sort((a,b)=>a[3]-b[3]);const B=busy.slice();let n=0;
  for(const[id,x,top,pr]of L){const t=C.TITLES[id];if(!t||n>=12)continue;const r=line(c,t,fz,WMAX/zm),y=top-GAP/zm,q=[x-r.w/2-2,y-r.z,x+r.w/2+2,y+r.z*.25];
    if(pr&&B.some(b=>q[0]<b[2]&&q[2]>b[0]&&q[1]<b[3]&&q[3]>b[1]))continue;B.push(q);n++;c.font=`${r.z}px "Gowun Dodum",sans-serif`;c.lineWidth=r.z/4;c.strokeStyle='rgba(0,0,0,.8)';c.strokeText(r.t,x,y);c.fillStyle='#E8DEC5';c.fillText(r.t,x,y)}
  c.restore()}
/* 전직 직전 안내. 전직 창과 연출은 건드리지 않고, 마지막 확인을 누른 뒤(pickCls 첫머리)에 작은 창 하나를 띄운다. true 를 돌려주면 전직을 잠깐 멈춘다.
   go 는 "전직 진행"을 눌렀을 때 이어서 부를 일. 전직을 막지는 않는다.
   none: 다섯 무기 칭호가 없음. 계정과 캐릭터 고유 ID마다 이 기기에서 한 번만(캐릭터 저장에는 항목을 더하지 않는다)
   fail: 기록을 확인하지 못함. 칭호가 있는지 모르는 것이므로 다른 문장을 쓰고, 봤다고 적지 않는다. 크게 보이는 단추는 "기록 다시 확인"이고 전직은 아래의 조용한 단추로 고른다
   all: "기록 다시 확인"으로 다섯 무기 칭호가 있다는 것을 알게 됨. 다시 확인을 누른 것이 전직을 고른 것은 아니므로 한 번 더 묻는다
   전투가 시작되면 창을 접고 왼쪽의 전직 버튼에 "전투가 끝나면 전직"이라고만 적는다. 접힌 안내는 본 것으로 치지 않는다 */
const SAY={none:'다섯 무기 숙련 칭호를 아직 얻지 않았습니다. 전직하면 더 이상 얻을 수 없습니다.',fail:'숙련 기록을 확인하지 못했어요. 전직하면 못 얻은 칭호를 얻지 못할 수 있어요.',sure:'확인하지 못한 채 전직할까요? 전직은 되돌릴 수 없어요.',all:'기록을 확인했습니다. 다섯 무기 숙련 칭호를 이미 얻었습니다.'},WAITC=4000;
let ask=null,chk=false,pass=false,fold=0;
const seenK=()=>`af-mst5:${E.acct()}:${S.id}`,seen=()=>!!(S&&S.id&&load(seenK(),0)),all5=()=>C.titles(count()).includes(90);
const why=()=>window.JOBWIN?JOBWIN.why():'',war=()=>why().startsWith('전투');
/* 다른 기기에서 방금 얻었을 수도 있으므로 그 자리에서 다시 읽는다. 고유 ID가 아직 없으면 이때 서버가 만든다.
   이번에 물은 답이 온 때만 확인한 것으로 친다: 예전에 읽어 둔 기록이 있어도 답이 없으면 실패다. WAITC 뒤에 온 답은 처치 수만 고치고 안내를 바꾸지 않는다 */
function check(){const read=async n=>{const o=await call({op:'seat'});if(o&&o.why=='other'&&n){S=blank();cur='';seat();return read(0)}return o};
  return Promise.race([C?read(1):null,new Promise(r=>setTimeout(r,WAITC))]).catch(()=>null).then(o=>o&&o.ok?all5()?'all':'none':'fail')}
function last(go){if(pass||!E||E.P().cls!='squire')return false;if(ask||chk)return true;
  if(C)seat();if(C&&V&&all5()||seen())return false;
  chk=true;const nm=E.P().nm,on=()=>{pass=true;try{go()}finally{pass=false}},tip=setTimeout(()=>E.toast('무기 숙련 기록을 확인하는 중이에요'),500);
  check().then(k=>{clearTimeout(tip);chk=false;const p=E.P();if(p.cls!='squire'||p.dead||p.nm!==nm)return;if(k=='all'||k=='none'&&seen())return on();if(war())return hold();show(k,on)});return true}
/* 접어 둠: 전투가 끝날 때까지 전직 버튼의 글만 바꾼다 */
function hold(){if(fold)return;const b=document.getElementById('jwBtn');if(!b)return;const was=b.innerHTML;b.classList.add('war');b.innerHTML='<i></i>전투가 끝나면 전직';fold=setInterval(()=>{if(war()&&E.P().cls=='squire')return;clearInterval(fold);fold=0;b.classList.remove('war');b.innerHTML=was},200)}
/* 조작부를 가리지 않는 자리: 체력과 마력, 타겟 창, 조이스틱, 공격과 스킬 단추, 단축칸, 미니맵, 채팅, 캐릭터와는 조금도 겹치지 않게. 창 이름, 메뉴, 첫 안내는 되도록 피한다 */
const HARD=['#dkTop','#dkLog','#dkChat','#tgt','#pad','#tCtl button','#hot','#dkTabs','#mapbox','#mapwrap','#potBar','#quick button'],SOFT=[['#dkMenu',2],['#dkL',1],['#zRow',1],['#jwBtn',1],['#buffs',2],['#ptyBox',2],['#tutCard.on',3]];
const room=o=>{const F=window.FREESPOT;if(!F)return;const H=[...HARD,F.hero()];const go=()=>F.put(o,{hard:H,soft:SOFT,widths:[400,340,310,280,256,236],near:[.5,.4]});o.classList.remove('c');if(go()){o.classList.add('c');go()}/* 320px 폰처럼 빈자리가 낮으면 글 사이를 좁힌다. 단추 높이 44px는 그대로 */};
function show(kind,on){const o=ask=document.createElement('div'),end=()=>{clearInterval(dead);removeEventListener('keydown',esc,true);removeEventListener('resize',turn);ro.disconnect();o.remove();if(ask===o)ask=null},no=()=>{E.click();end()},esc=e=>{if(e.code=='Escape'){e.preventDefault();e.stopImmediatePropagation();no()}},turn=()=>{if(ask!==o)return;room(o);setTimeout(()=>ask===o&&room(o),350)},ro=new ResizeObserver(turn);let n=0;for(const i of['dock','mapbox','tCtl'])if(document.getElementById(i))ro.observe(document.getElementById(i))/* 화면을 돌리면 조작부가 조금 늦게 자리를 잡는다 */;
  const dead=setInterval(()=>{if(E.P().dead)end();else if(war()){if(kind=='none')try{LS.removeItem(seenK())}catch(e){}end();hold()}else if(++n%2==0&&window.FREESPOT&&FREESPOT.hit(o,HARD))room(o)/* 타겟 창처럼 나중에 뜬 것도 피한다 */},100)/* 쓰러지면 부활 창을, 싸우면 체력과 조작 단추를 가리지 않게 스스로 닫는다 */;
  o.id='mstAsk';o.dataset.k=kind;o.setAttribute('role','dialog');o.setAttribute('aria-label','무기 숙련 안내');
  const fin=()=>{if(ask!==o)return;E.click();end();if(E.P().cls!='squire'||E.P().dead)return;const w=why();w?E.toast(w):on()};
  /* 단추는 늘 한 줄. 마지막 단추는 나타난 뒤 0.6초 동안 눌리지 않는다: 연달아 누른 손가락이 바로 확정하지 않게 */
  const draw=(k,B)=>{o.dataset.k=k;o.innerHTML=`<p>${SAY[k]}</p><div>${B.map(b=>`<button type="button" class="${b[0]}">${b[1]}</button>`).join('')}</div>`;B.forEach((b,i)=>{const e=o.querySelectorAll('button')[i];e.onclick=()=>b[2](e);if(b[3]){e.disabled=true;setTimeout(()=>{if(!(o.dataset.w))e.disabled=false;e.dataset.r=1},600)}});room(o)};
  const back=['','돌아가기',no];
  const again=z=>{if(ask!==o||z.disabled)return;E.click();const y=o.querySelector('.mq');o.dataset.w=1;z.disabled=y.disabled=true;z.textContent='확인 중';const nm=E.P().nm;Promise.all([check(),new Promise(r=>setTimeout(r,600))]).then(([k])=>{if(ask!==o||E.P().nm!==nm)return/* 그 사이 돌아갔거나 싸움이 시작됨 */;delete o.dataset.w;if(k=='fail'){z.disabled=y.disabled=false;z.textContent='다시 확인';E.toast('아직 기록을 불러오지 못했어요');return}end();show(k,on)})};
  /* 확인하지 못한 채 전직: 한 번 더 분명히 묻고, 그때도 0.6초 뒤에야 눌린다 */
  const sure=()=>{if(ask!==o)return;E.click();draw('sure',[back,['go','그래도 전직',fin,1]])};
  o.style.visibility='hidden';document.body.append(o);o.addEventListener('mousedown',e=>e.preventDefault());
  if(kind=='fail')draw(kind,[back,['re','다시 확인',again],['mq','그냥 전직',sure,1]]);else draw(kind,[back,['go','전직 진행',fin,1]]);
  o.style.visibility='';addEventListener('resize',turn);addEventListener('keydown',esc,true);if(kind=='none')put(seenK(),1)}
const mine=()=>V&&V.sel||0;
const rid=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),v=>v.toString(16).padStart(2,'0')).join('');
function apply(e){E=e;sid=rid();
  const st=document.createElement('style');st.textContent='#mstBox{margin:6px 0;padding:6px 0 0;border-top:1px solid #5a4a30;font-size:12px;color:#E8DEC5}#mstBox b{font-size:12.5px}#mstBox small{display:block}#mstBox p{margin:7px 0;line-height:1.5;color:#E8DEC5;word-break:keep-all}#mstBox .mk{display:grid;grid-template-columns:repeat(5,1fr);gap:2px;margin-top:4px;text-align:center}#mstBox .mk i{display:block;font-style:normal;font-size:13px}#mstBox .mt{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}#mstBox .mt button{min-height:34px;padding:4px 8px;border:1px solid #5a4a30;border-radius:4px;background:#1a140d;color:#E8DEC5;font:12px "Gowun Dodum",sans-serif}#mstBox .mt button.on{border-color:#E8DEC5;background:#33281a}#mstAsk{position:fixed;z-index:47;left:4px;top:4px;box-sizing:border-box;padding:7px 9px 8px;border:1px solid #8a6d38;border-radius:9px;background:#17120b;color:#E8DEC5;font:13.5px/1.4 "Gowun Dodum",sans-serif;touch-action:manipulation}#mstAsk p{margin:0 0 6px;word-break:keep-all}#mstAsk.c{padding:3px 6px 4px;font-size:12.5px;line-height:1.26}#mstAsk.c p{margin:0 0 3px}#mstAsk.c div{gap:6px}#mstAsk div{display:flex;gap:8px}#mstAsk button{flex:1;white-space:nowrap;padding:0 4px;min-width:44px;height:44px;border:1px solid #8a6d38;border-radius:7px;background:#231b10;color:#E8DEC5;font:inherit;cursor:pointer}#mstAsk .go,#mstAsk .re{border-color:#ffd876;background:#5a3f12;color:#fff0c4;font-weight:700}#mstAsk .mq{border-color:#4a3f2a;background:none;color:#cbbd9c}#mstAsk button:disabled{border-color:#5d5038;background:#1d1912;color:#a89d86;font-weight:400;cursor:default}#jwBtn.war{border-color:#8a6d38;color:#cbbd9c;font-weight:400;font-size:14px}';document.head.appendChild(st);
  const o=document.createElement('div');o.id='mstBox';document.getElementById('eqStats').after(o);o.onclick=ev=>{const b=ev.target.closest('button[data-t]');if(b)call({op:'title',sel:+b.dataset.t})};
  const s=document.createElement('script');s.src='functions/mastery.js?v=6';s.onload=()=>{C=window.MASTERYCORE;if(E.on())seat()};document.head.appendChild(s);
  setInterval(()=>{if(!C||!E.on())return;seat();if(!V){call({op:'get'});return}/* 첫 저장이 아직 서버에 닿지 않았거나 끊김: 다시 묻는다 */if(S.b||Date.now()-since>=FLUSH*1000)flush()},EVERY);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&C&&E.on())flush()})}
return{apply,kill,draw,heads,mine,last,flush,get v(){return V},get s(){return S},count}})();
