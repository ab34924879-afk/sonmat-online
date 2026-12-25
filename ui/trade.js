/* 손맛 온라인 · 상점과 창고 새 화면 (시안). 주소에 ?trade=a (거래 장부) 또는 ?trade=b (보관함)를 붙일 때만 읽는다. 기본은 예전 화면 그대로.
   모양만 새로 만들고 가격, 되팔기 값, 칸 수, 파는 물건은 게임의 값을 그대로 읽는다 (init으로 받는 G).
   물건과 금화가 움직이는 일은 모두 tx() 하나를 지난다: 옮기기 전을 적어 두고, 옮긴 뒤 합계를 맞춰 보고, 저장이 됐는지 다시 읽어 보고, 하나라도 어긋나면 되돌린다.
   서버가 캐릭터를 맡으면(SHARED.own) 거래와 잠금은 모두 SHARED.trade()로 묻고, 기기는 물건과 금화를 스스로 바꾸지 않는다 (docs/plan/상점창고-서버거래-설계.md).
   서버가 없을 때의 장비 잠금은 시안이다: 게임 저장 데이터에는 쓰지 않고 따로 둔 자리(LOCK)에만 적는다. */
window.TRADE=(()=>{
let G=null,ov=null,S=null,busy=false,fxT=0,tip=null,wide=false/* 폰 세로에서 상세를 펼쳤는지. 상점을 옮겨 다녀도 그대로 */;
const $=q=>ov.querySelector(q),won=n=>Math.floor(n||0).toLocaleString('ko-KR'),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const COIN='<i class="cn"></i>',gold=n=>`<span class="gd">${COIN}${won(n)}</span>`;
/* 상점 이름과 인사말: 마을과 상인마다 다르게 */
const WHO={
  '대장장이 하르반':['솔빛 무기 상점','처음 쥐기 좋은 무기만 골라 두었소.'],'갑주장인 가람':['솔빛 방어구 상점','처음엔 가볍고 튼튼한 게 최고지.'],
  '약초상 미렐':['솔빛 물약 상점','물약은 넉넉히 챙겨 가요.'],'현자 오르웬':['솔빛 스킬 상점','배움에 늦은 때란 없다네.'],'창고지기 보담':['솔빛 보관소','맡긴 물건은 내가 책임지고 지키지.'],
  '대장장이 단우':['여명 무기 상점','손에 맞는 무기가 가장 좋은 무기요.'],'갑주장인 무쇠':['여명 방어구 상점','좋은 갑주는 목숨을 두 번 구하지.'],
  '약초상 새벽':['여명 물약 상점','새벽이슬로 달인 약이에요.'],'세공사 윤슬':['여명 장신구 상점','같은 보석으로 맞추면 더 빛나요.'],'창고지기 미루':['여명 보관소','열쇠는 하나뿐이니 안심해요.'],
  '약초상 해솔':['바람항 물약 상점','배에 오르기 전에 챙길 건 다 챙겼나요?'],'약초상 단비':['잿불 물약 상점','뜨거운 땅일수록 약이 먼저예요.'],'약초상 설화':['서리성 물약 상점','추울 때일수록 넉넉히 가져가요.']};
const EMB={weapon:0,smith:0,armor:1,potion:2,skill:3,store:4,acc:5};
const isStore=()=>S.kind=='store',touch=()=>document.body.classList.contains('touch');
const isC=k=>!!G.CONS[k],nameOf=k=>isC(k)?G.CONS[k].name:G.nameK(k),picOf=k=>k=='gold'?G.COINIC:isC(k)?G.cicon(k):G.icon(G.baseK(k));
/* 강화 수치와 이름은 한 색 (장비 표시 원칙) */
const nmH=k=>{const e=isC(k)||k=='gold'?0:G.enhK(k);return `<span class="gn">${e?`+${e} `:''}${k=='gold'?'금화':esc(isC(k)?G.CONS[k].name:G.IT(k).name)}</span>`};
const slotN=it=>it.kind=='orb'?'수정구':it.kind=='book'?'마법서':it.slot=='r'?'반지':(G.SLOTS[it.slot]||'').replace(/ \(.*/,'');
const only=it=>{const o=G.clsOnly(it);return o?' · '+esc(o):''};
const typeN=it=>it.slot!='w'?slotN(it):(it.hands==2?'양손\u00a0':'한손\u00a0')+(it.dagger?'단검':{sword:'검',bow:'활',staff:'지팡이'}[it.kind]||'무기');
const catOf=k=>{if(isC(k)||k=='gold')return'use';const s=G.IT(k).slot;return s=='w'||G.IT(k).kind=='orb'||G.IT(k).kind=='book'?'wep':['r','n','e'].includes(s)?'acc':'arm'};
const CATS=[['all','전체'],['wep','무기'],['arm','방어구'],['acc','장신구'],['use','소모품']];

/* ---------- 능력치: 게임의 gearSum과 같은 계산을 장비 하나에 대해 ---------- */
const statN=(it,e)=>{const s=(k,x=0)=>(it[k]?G.sv(it,k,e):0)+x,arm=G.isArmEnh(it),hi=G.enhHi(e);return{
  dmg:it.dmg?[it.dmg[0]+e,it.dmg[1]+e]:null,aspd:it.dmg?G.aspdUp(e):0,sp:(it.sp||0)+(it.kind=='staff'?Math.floor(e/2):0),
  atk:s('atk',(it.dmg?hi:0)+(arm?G.armAtk(e):0)+G.neckAtk(it,e)),ac:s('def',arm?e:0),hp:s('hp',arm?10*hi:0),mp:s('mp'),hpr:s('hpr',G.earHp(it,e)),mpr:s('mpr'),mpf:s('mpf'),mr:s('mr')}};
const ROWS=[['dmg','공격력',v=>v?`${v[0]}~${v[1]}`:'-',v=>v?(v[0]+v[1])/2:0],['ac','방어 (AC)',v=>v?`-${v}`:'0'],['atk','추가 공격력',v=>`+${v}`],['sp','주문력',v=>`+${v}`],['aspd','공격 속도',v=>`+${v}%`],['hp','체력',v=>`+${v}`],['mp','MP',v=>`+${v}`],['hpr','체력 회복',v=>`+${v}%`],['mpr','MP 회복 속도',v=>`+${v}%`],['mpf','MP 회복',v=>`+${v}/초`],['mr','마법 방어',v=>`+${v}`]];
/* 비교할 착용 장비: 반지는 빈손이 있으면 빈손, 아니면 왼손(실제로 바뀌는 쪽) */
const wornFor=it=>{const E=G.INV.eq;if(it.slot=='r')return!E.r1?null:!E.r2?null:E.r1;return E[it.slot]||null};
function statTable(k){const it=G.IT(k),A=statN(it,G.enhK(k)),wk=wornFor(it),B=wk?statN(G.IT(wk),G.enhK(wk)):null,can=G.clsOk(it);let h='';
  for(const[f,l,fmt,num]of ROWS){const n=num||(v=>v||0),a=n(A[f]),b=B?n(B[f]):0;if(!a&&!b)continue;const d=Math.round((a-b)*10)/10;
    h+=`<tr><th>${l}</th><td class="v">${a||f=='dmg'?fmt(A[f]):'0'}</td><td class="w">${b?fmt(B[f]):wk?'0':'-'}</td><td class="d ${d>0?'up':d<0?'dn':''}">${d?`${d>0?'▲':'▼'} ${Math.abs(d)}`:'='}</td></tr>`}
  if(!h)return'';
  return `<table class="st"><thead><tr><th></th><td>이 장비</td><td>착용 중</td><td>차이</td></tr></thead><tbody>${h}</tbody></table><p class="cmp">${wk?`착용 중: ${nmH(wk)}`:`착용 중인 ${slotN(it)} 없음`}${can?'':' · 내 직업은 쓸 수 없는 장비'}</p>`}
const traits=k=>{const it=G.IT(k),t=[];if(it.kind=='bow')t.push('사거리 중간, 느린 공격');if(it.hands==2)t.push('양손을 써서 방패를 함께 들 수 없음');if(it.kind=='staff')t.push('기본 공격은 근접');if(it.kind=='orb'||it.kind=='book')t.push('방패 칸에 착용');
  if(it.set&&G.SETS[it.set])t.push(`${G.SETS[it.set].name} 세트`);if(it.ub)t.push('+3 강화부터 추가 능력');if(it.pb)t.push(`강화할 때마다 ${it.pb=='hp'?'체력':'MP'} +10`);return t};
const clsLine=it=>{const o=G.clsOnly(it),ok=G.clsOk(it);return `<span class="cl${ok?'':' no'}">${o||'모든 직업'}${ok?'':` · 나는 ${G.CLS[G.P.cls].t}`}</span>`};
/* 한 줄 요약: 목록과 창고 아래 칸에 쓴다 */
const brief=k=>{if(k=='gold')return'창고에 맡긴 금화는 이 캐릭터만 찾을 수 있어요';if(isC(k))return G.CONS[k].desc;const A=statN(G.IT(k),G.enhK(k)),o=[];for(const[f,l,fmt,num]of ROWS)if((num||(v=>v))(A[f]))o.push(`${l.replace('방어 (AC)','AC')} ${fmt(A[f])}`);return o.join(' · ')||typeN(G.IT(k))};

/* ---------- 파는 물건 목록 (예전 renderShop과 같은 규칙, 시험에서 두 목록을 맞춰 봄) ---------- */
function stock(){const few=S.n.starter&&(S.kind=='armor'||S.kind=='weapon'),out=[];
  for(const[cat,label]of G.SHOPCAT[S.kind]||[]){const L=[];
    if(cat=='cons'){for(const k in G.CONS)if(!['ticket','aticket','jenh','bjenh','jsafe','spd0'].includes(k))L.push(k)}
    else for(const k in G.ITEMS){const it=G.ITEMS[k];if(!it.price||few&&!G.STARTER.has(k))continue;
      const ok=cat=='staff'?it.kind=='staff'&&it.hands==1:cat=='staff2'?it.kind=='staff'&&it.hands==2:cat=='oh'?it.slot=='sh'&&it.kind:cat=='bow'?it.kind=='bow':it.slot==cat&&!(cat=='w'&&it.kind!='sword')&&!(cat=='sh'&&it.kind);if(ok)L.push(k)}
    if(L.length)out.push([label,L])}
  return out}
const owned=k=>isC(k)?G.CONS[k].get()||0:G.INV.bag.filter(x=>G.baseK(x)==k).length+Object.values(G.INV.eq).filter(x=>x&&G.baseK(x)==k).length;
const price=k=>isC(k)?G.CONS[k].price:G.ITEMS[k].price,room=()=>G.BAG_MAX-G.INV.bag.length;
const maxBuy=k=>{const m=Math.floor(G.P.gold/price(k));return Math.max(0,Math.min(999,isC(k)?m:Math.min(m,room())))};
/* 서버가 맡은 캐릭터인지. need: 서버로 하기로 한 접속인데 아직 이어지지 않았으면 기기 안에서 거래하지 않는다 */
const SV=()=>!!(window.SHARED&&SHARED.own),need=()=>!!window.SHARED&&!SHARED.own&&/[?&]srvtok=/.test(location.search);
/* 판매 줄의 이름표: 'w_knight+7'은 잠기지 않은 같은 장비 묶음, 'w_knight+7#12'는 번호 12의 잠근 장비 하나 (서버일 때만) */
const kOf=r=>r?r.split('#')[0]:r,uOf=r=>r&&r.includes('#')?+r.split('#')[1]:null;
const uids=sd=>SHARED.ids[sd=='s'?'store':'bag'],lku=u=>!!SHARED.ids.lock[u];
const openIds=k=>uids('b').filter((u,i)=>G.INV.bag[i]===k&&!lku(u));
const cnt=r=>!SV()?G.INV.bag.filter(x=>x==r).length:uOf(r)!=null?+uids('b').includes(uOf(r)):openIds(r).length;
const sellKeys=()=>SV()?[...new Set(G.INV.bag.map((k,i)=>lku(uids('b')[i])?k+'#'+uids('b')[i]:k))]:[...new Set(G.INV.bag)];

/* ---------- 거래 ---------- */
const consAll=()=>{const o={};for(const k in G.CONS)o[k]=G.CONS[k].get()||0;return o};
const snap=()=>JSON.parse(JSON.stringify({g:G.P.gold,b:G.P.bank||0,sc:G.P.sc||{},st:G.P.store||[],bag:G.INV.bag,lost:G.P.lost||[],learn:G.P.learn,hot:G.P.hot,c:consAll()}));
const put=(a,v)=>a.splice(0,a.length,...v);
function restore(s){const P=G.P;P.gold=s.g;P.bank=s.b;P.sc=s.sc;put(P.store,s.st);put(G.INV.bag,s.bag);P.lost=s.lost;put(P.learn,s.learn);for(const i in s.hot)P.hot[i]=s.hot[i];const c=consAll();for(const k in s.c)if(c[k]!=s.c[k])G.CONS[k].add(s.c[k]-c[k])}
/* 가진 것 전부(가방+창고, 금화+맡긴 금화)의 합계 */
const tally=s=>{const o={gold:s.g+s.b};for(const k of s.bag.concat(s.st))o[k]=(o[k]||0)+1;for(const k in s.c)o['c:'+k]=s.c[k]+(s.sc[k]||0);return o};
/* want: 거래 뒤 합계가 얼마나 달라져야 하는지 {gold:-80, w_iron:+1}. 창고는 {} (하나도 달라지면 안 됨) */
async function tx(req,want,fn){if(busy)return false;busy=true;if(SV()||need()||G.send)return remote(req);const a=snap();let bad='';
  try{fn();const b=snap(),A=tally(a),B=tally(b);for(const k of new Set([...Object.keys(A),...Object.keys(B),...Object.keys(want)]))if((B[k]||0)-(A[k]||0)!==(want[k]||0))bad='합계 '+k;
    if(!(b.g>=0&&b.b>=0&&b.bag.length<=Math.max(G.BAG_MAX,a.bag.length)&&b.st.length<=Math.max(G.STORE_MAX,a.st.length))||Object.values(b.c).some(v=>!(v>=0))||Object.values(b.sc).some(v=>!(v>=0)))bad=bad||'범위';
    if(!bad){G.save();const w=G.saved();if(!w||w.gold!==G.P.gold||JSON.stringify(w.inv&&w.inv.bag)!==JSON.stringify(G.INV.bag)||JSON.stringify(w.store)!==JSON.stringify(G.storeOut()))bad='저장'}}
  catch(e){bad='오류 '+(e&&e.message)}
  if(bad){restore(a);try{G.save()}catch(e){}console.warn('trade: rolled back,',bad);say(bad=='저장'?'저장하지 못해 거래를 취소했어요. 물건과 금화는 그대로예요':'거래를 취소했어요. 물건과 금화는 그대로예요')}
  /* 빠르게 두 번 눌린 것이 두 번 사지 않게 잠깐 잠근다 */setTimeout(()=>{busy=false},220);return!bad}
/* 서버가 거래를 맡을 때: 거래 번호를 붙여 보내고, 답이 오기 전에는 화면의 물건과 금화를 바꾸지 않는다. 답이 없으면 같은 번호로 다시 묻는다 (서버는 한 번만 처리) */
const newId=()=>(crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2));
/* 답이 너무 늦으면(late) 안 됐다고 하지 않고 같은 번호로 됐는지 묻는다. 그래도 모르면 모른다고 말한다 */
async function askSv(m){let a=await SHARED.trade(m);if(!a||!a.late||!SHARED.tradeResult)return a||{why:'거래하지 못했어요'};say('답이 늦어 거래 결과를 확인하고 있어요');
  for(let i=0;i<6;i++){let q=null;try{q=await SHARED.tradeResult(a.n)}catch(e){}if(q)return q.done?q:{why:'거래가 되지 않았어요. 물건과 금화는 그대로예요'};await new Promise(r=>setTimeout(r,2000))}
  return{why:'거래 결과를 아직 확인하지 못했어요. 다시 연결되면 가방과 금화가 서버의 값으로 맞춰져요'}}
async function remote(req){const sv=req.sv;delete req.sv;
  if(!G.send){ov.classList.add('wait');let a;try{a=need()?{why:'서버와 연결된 뒤에 거래할 수 있어요'}:sv?await askSv(sv):{why:'이 캐릭터는 성장하면서 스스로 배워요'}}catch(e){a={why:'거래하지 못했어요. 가방과 금화를 확인해 주세요'}}finally{busy=false;ov.classList.remove('wait')}
    sig=sigOf();if(!a.why)return a;say(a.why);draw();return false}
  req={id:newId(),npc:S.n.name,...req};ov.classList.add('wait');let ans=null;
  try{for(let i=0;i<3&&!ans;i++){let t=0;try{ans=await Promise.race([G.send(req),new Promise((_,no)=>{t=setTimeout(()=>no(Error('늦음')),5000)})])}catch(e){}clearTimeout(t)}}
  finally{busy=false;ov.classList.remove('wait')}
  if(ans&&ans.ok)return true;say(ans?ans.why||'거래하지 못했어요. 물건과 금화는 그대로예요':'서버의 답이 없어요. 다시 접속하면 거래가 됐는지 확인할 수 있어요');draw();return false}
const say=t=>G.toast(t);
/* 늦게 온 답이나 다른 까닭으로 서버의 값이 바뀌면 열려 있는 창을 다시 그린다 */
let sig='';const sigOf=()=>SV()?JSON.stringify([G.P.gold,G.P.bank,G.INV.bag,G.P.store,G.P.sc,SHARED.ids,consAll()]):'';
setInterval(()=>{if(!ov||ov.hidden||busy||drag||!SV())return;const n=sigOf();if(n===sig)return;sig=n;if($('.md'))return;if(isStore()){for(const id of [...S.picks.keys()])if(!have(S.side,id))S.picks.delete(id);if(S.sel&&!have(S.side,S.sel)){S.sel=null;S.side=null;S.qty=1;S.picks.clear()}}else if(S.tab=='sell'&&S.sel&&!cnt(S.sel)){S.sel=null;S.qty=1}if(document.activeElement&&ov.contains(document.activeElement)&&document.activeElement.classList.contains('qv')){sig='';return}draw()},300);
/* ---------- 장비 잠금 ----------
   서버가 캐릭터를 맡으면 장비마다의 번호(u)로 하나씩 잠그고 서버에 남는다. 아래의 기기 안 잠금은 서버가 없을 때의 시안이다.
   지금 저장본은 장비를 'w_knight+7' 같은 글자로만 가져서 같은 장비 두 개를 구별하지 못한다. 그래서 시안에서는 이름과 강화 수치가 같은 장비가 함께 잠긴다.
   */
const LOCK='sonmat-lock-draft',lkAll=()=>{try{return JSON.parse(localStorage.getItem(LOCK)||'{}')||{}}catch(e){return{}}},locked=(r,u=uOf(r))=>!r||r=='gold'||isC(r)?false:SV()?u!=null&&lku(u):!need()&&(lkAll()[G.who()]||[]).includes(kOf(r));
/* 되면 true. 서버일 때는 u(장비 번호)가 있어야 한다 */
async function setLock(k,on,u){if(need()){say('서버와 연결된 뒤에 할 수 있어요');return false}
  if(SV()){if(u==null||busy)return false;busy=true;let a;try{a=await askSv({op:'lock',id:u,on:on?1:0})}catch(e){a={why:'잠금을 바꾸지 못했어요'}}finally{busy=false}if(a.why){say(a.why);return false}G.SND.play('click');say(`${nameOf(k)}: ${on?'잠갔어요. 풀기 전에는 팔거나 강화할 수 없어요':'잠금을 풀었어요'}`);return true}
const a=lkAll(),w=G.who(),L=new Set(a[w]||[]);on?L.add(k):L.delete(k);a[w]=[...L];try{localStorage.setItem(LOCK,JSON.stringify(a))}catch(e){say('잠금을 저장하지 못했어요');return false}
  if(on&&S&&!isStore()&&S.picks.has(k))S.picks.delete(k);G.SND.play('click');say(`${nameOf(k)}: ${on?'잠갔어요. 풀기 전에는 팔거나 강화할 수 없어요':'잠금을 풀었어요'}`);return true}
const LKI='<svg class="lki" viewBox="0 0 16 16"><path d="M4.8 7V5a3.2 3.2 0 0 1 6.4 0v2"/><rect x="3" y="7" width="10" height="7" rx="1.2"/></svg>';
const lockBtn=(k,u)=>{const l=locked(k,u);return `<button class="lkb${l?' on':''}" data-a="lock" data-k="${esc(k)}"${u!=null?` data-u="${u}"`:''} aria-pressed="${l}">${LKI}<span>${l?'잠김':'잠금'}</span></button>`};
async function buy(){const k=S.sel,n=S.qty,why=k&&whyBuy(k,n);if(!k||why){if(why)say(why);return}const cost=price(k)*n;
  if(!await tx({do:'buy',k,n,sv:{op:'buy',k,q:n}},{gold:-cost,[isC(k)?'c:'+k:k]:n},()=>{G.P.gold-=cost;if(isC(k))G.CONS[k].add(n);else for(let i=0;i<n;i++)G.INV.bag.push(k)}))return;
  G.SND.play('buy');G.log(`${nameOf(k)} ${n}개를 샀습니다. (-${won(cost)} 금화)`,'#f0c35a');done(`${nameOf(k)} ${n}개를 샀어요`,-1);S.qty=1;draw()}
const whyBuy=(k,n)=>{if(n>999)return'한 번에 999개까지 살 수 있어요';const c=price(k)*n;return c>G.P.gold?`금화가 ${won(c-G.P.gold)} 부족해요`:!isC(k)&&n>room()?room()>0?`가방에 빈칸이 ${room()}칸뿐이에요`:`가방이 가득 찼어요 (${G.INV.bag.length}/${G.BAG_MAX})`:''};
/* 판매 목록: 여러 개 고르기면 고른 것 전부, 아니면 고른 하나 */
const sellList=()=>S.multi?[...S.picks].map(([k,n])=>[k,Math.min(n,cnt(k))]).filter(x=>x[1]>0&&!locked(x[0])):S.sel&&cnt(S.sel)&&!locked(S.sel)?[[S.sel,Math.min(S.qty,cnt(S.sel))]]:[];
const sellSum=L=>L.reduce((t,[k,n])=>t+G.sellPrice(k)*n,0);
/* mode: '' 처음 누름, 'safe' 강화한 장비를 빼고, 'all' 확인 표시를 한 뒤 강화한 장비까지 */
async function sell(mode){let L=sellList();if(!L.length)return;const hot=L.filter(([k])=>G.enhK(k)>0);
  if(hot.length&&!mode){ask(L,hot);return}if(mode=='safe')L=L.filter(([k])=>!G.enhK(k));if(!L.length)return;
  const sum=sellSum(L),want={gold:sum};for(const[k,n]of L)want[k]=-n;
  if(!await tx({do:'sell',items:L.map(([k,n])=>({k,n})),enh:mode=='all',sv:SV()?{op:'sell',L:L.flatMap(([k,n])=>openIds(k).slice(0,n)),hot:mode=='all'?1:0}:null},want,()=>{for(const[k,n]of L)for(let i=0;i<n;i++){const j=G.INV.bag.indexOf(k);if(j<0)throw Error('없는 물건');if(locked(k))throw Error('잠긴 장비');G.lostAdd(k,'상점 판매');G.INV.bag.splice(j,1)}G.P.gold+=sum}))return;
  const t=L.length>1?`${L.reduce((a,x)=>a+x[1],0)}개`:`${nameOf(L[0][0])}${L[0][1]>1?` ${L[0][1]}개`:''}`;G.SND.play('coin');G.log(`${L.map(([k,n])=>nameOf(k)+(n>1?` ${n}개`:'')).join(', ')}을(를) 팔았습니다. (+${won(sum)} 금화)`,'#f0c35a');
  S.picks.clear();if(S.sel&&!cnt(S.sel))S.sel=null;S.qty=1;done(`${t}를 팔았어요. 금화 +${won(sum)}`,1);draw()}
async function learn(){const k=S.sel,Q=G.SKSHOP[k],w=whySkill(k);if(w){say(w);return}
  if(!await tx({do:'learn',k},{gold:-Q.price},()=>{G.P.gold-=Q.price;G.P.learn.push(k);G.skillHot(k)}))return;
  const nm=G.SKL[k]().name;G.SND.play('lvl');G.log(`${nm}을(를) 배웠습니다! 스킬창(K)에서 단축키나 마우스 휠에 등록하세요.`,'#bff5cf');done(`${nm} 습득!`,-1);draw()}
const whySkill=k=>{const Q=G.SKSHOP[k],P=G.P;return P.learn.includes(k)?'이미 배운 스킬이에요':P.cls!=Q.cls?`${G.CLS[Q.cls].t} 전용이에요`:P.lv<Q.lv?`레벨 ${Q.lv}부터 배울 수 있어요 (지금 ${P.lv})`:P.gold<Q.price?`금화가 ${won(Q.price-P.gold)} 부족해요`:''};
/* 창고: 한쪽(b 가방, s 창고)에서 고른 것을 반대쪽으로. L=[[id,개수]], id는 gold / c:종류 / g:칸:열쇠 */
const have=(side,id)=>{const P=G.P;if(id=='gold')return Math.max(0,Math.floor((side=='s'?P.bank:P.gold)||0));if(id[0]=='c'){const k=id.slice(2);return Math.max(0,(side=='s'?(P.sc||{})[k]:k=='spd0'?0:G.CONS[k].get())||0)}
  const[,i,k]=id.split(':');return(side=='s'?P.store:G.INV.bag)[+i]===k?1:0};
const keyOf=id=>id=='gold'?'gold':id[0]=='c'?id.slice(2):id.split(':')[2];
async function move(side,L){L=L.map(([id,n])=>[id,Math.min(n,have(side,id))]).filter(x=>x[1]>0);if(!L.length)return false;
  const P=G.P,out=side=='s',from=out?P.store:G.INV.bag,to=out?G.INV.bag:P.store,gi=L.filter(x=>x[0][0]=='g'&&x[0]!='gold').map(x=>+x[0].split(':')[1]).sort((a,b)=>b-a),free=(out?G.BAG_MAX:G.STORE_MAX)-to.length;
  if(gi.length>free){say(`${out?'가방':'창고'}에 빈칸이 ${Math.max(0,free)}칸뿐이에요`);return false}
  const ok=await tx({do:out?'take':'put',items:L.map(([id,n])=>({k:keyOf(id),i:id[0]=='g'&&id!='gold'?+id.split(':')[1]:undefined,n})),sv:SV()?{op:out?'out':'in',L:gi.map(i=>uids(side)[i]).reverse(),c:Object.fromEntries(L.filter(x=>x[0][0]=='c').map(([id,n])=>[id.slice(2),n])),g:(L.find(x=>x[0]=='gold')||[0,0])[1]}:null},{},()=>{for(const[id,n]of L){if(id=='gold'){P.gold+=out?n:-n;P.bank=(P.bank||0)+(out?-n:n)}else if(id[0]=='c'){const k=id.slice(2);P.sc[k]=(P.sc[k]||0)+(out?-n:n);if(!(P.sc[k]>0))delete P.sc[k];G.CONS[k].add(out?n:-n)}}
    const mv=[];for(const i of gi)mv.unshift(from.splice(i,1)[0]);to.push(...mv)});if(!ok)return false;
  const nm=L.map(([id,n])=>{const k=keyOf(id);return k=='gold'?`금화 ${won(n)}`:nameOf(k)+(isC(k)?` ${won(n)}개`:'')});
  G.SND.play('crate');if(L.some(x=>x[0]=='gold'))G.SND.play('coin');G.log(`창고에${out?'서 찾았습니다':' 맡겼습니다'}: ${nm.join(', ')}`,'#cfe8ff');say(`${nm.length>1?`${nm.length}가지를`:nm[0]+(/개$|\d$/.test(nm[0])?'':'')} ${out?'찾았어요':'맡겼어요'}`);
  S.sel=null;S.side=null;S.picks.clear();S.qty=1;draw();return true}
function moveSel(){const L=S.multi?[...S.picks]:S.sel?[[S.sel,S.qty]]:[];if(L.length)move(S.side,L)}

/* 금화가 옮겨 가는 짧은 표시 (0.26초). 조작을 막지 않고, 연달아 거래하면 건너뛴다 */
function done(t,dir){say(t);const now=performance.now(),skip=now-fxT<700;fxT=now;if(skip||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const a=$('.hd .gd .cn'),b=$('.go');if(!a||!b||!a.animate)return;const A=a.getBoundingClientRect(),B=b.getBoundingClientRect(),o=$('.pnl').getBoundingClientRect(),z=o.width/$('.pnl').offsetWidth||1,f=[(A.left-o.left)/z,(A.top-o.top)/z],g=[(B.left+B.width/2-o.left)/z,(B.top-o.top)/z],[p,q]=dir<0?[f,g]:[g,f];
  for(let i=0;i<3;i++){const c=document.createElement('i');c.className='cn fly';$('.pnl').appendChild(c);const an=c.animate([{transform:`translate(${p[0]}px,${p[1]+i*5}px)`,opacity:1},{transform:`translate(${q[0]}px,${q[1]}px)`,opacity:.9}],{duration:200+i*30,easing:'ease-in-out'});an.onfinish=an.oncancel=()=>c.remove()}}

/* ---------- 화면 ---------- */
function build(){ov=document.createElement('div');ov.id='trOv';ov.className='ov tr';ov.hidden=true;document.getElementById('shopOv').after(ov);
  ov.addEventListener('pointerdown',down);ov.addEventListener('click',click);ov.addEventListener('dblclick',e=>e.preventDefault());ov.addEventListener('contextmenu',e=>e.preventDefault());
  ov.addEventListener('input',e=>{const t=e.target;if(t.classList.contains('qv')){const n=Math.min(1e12,+t.value.replace(/\D/g,'')||0);S.qty=n;if(n&&String(t.value)!==won(n))t.value=won(n);if(isStore()){S.qty=Math.min(n,have(S.side,S.sel));if(S.qty!=n)t.value=won(S.qty)}else if(S.tab=='sell'){S.qty=Math.min(n,cnt(S.sel));if(S.qty!=n)t.value=won(S.qty)}else if(n>999){S.qty=999;t.value='999'}pickQty();foot2()}
    else if(t.classList.contains('q')){S.q=t.value.trim();body()}});
  ov.addEventListener('change',e=>{if(e.target.classList.contains('so')){S.sort=e.target.value;body()}});
  ov.addEventListener('focusout',e=>{if(e.target.classList.contains('qv')&&!(S.qty>0)){S.qty=1;e.target.value='1';pickQty();foot2()}});
  ov.addEventListener('pointerover',e=>{if(e.pointerType!='mouse')return;const c=e.target.closest('.sl[data-id]');if(!c||drag){tipOff();return}const id=c.dataset.id,k=keyOf(id);tip.innerHTML=`<b>${nmH(k)}</b>${have(c.dataset.sd,id)>1?` <span>${won(have(c.dataset.sd,id))}${k=='gold'?'':'개'}</span>`:''}<small>${esc(brief(k))}</small>`;tip.hidden=false;const r=c.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight;tip.style.left=Math.max(6,Math.min(innerWidth-w-6,r.left+r.width/2-w/2))+'px';tip.style.top=(r.top-h-6<6?r.bottom+6:r.top-h-6)+'px'});
  ov.addEventListener('pointerleave',tipOff);
  tip=document.createElement('div');tip.id='trTip';tip.hidden=true;document.body.appendChild(tip);
  /* 글자 칸에서 Esc와 Enter, 확인 창에서 Esc: 게임의 키 처리보다 먼저 받는다 */
  addEventListener('keydown',e=>{if(!ov||ov.hidden)return;const inp=ov.contains(e.target)&&/INPUT|SELECT/.test(e.target.tagName),md=$('.md');
    if(md&&(e.code=='Escape'||e.code=='KeyF')){md.remove();stop(e);return}
    if(inp){if(e.code=='Escape'){e.target.blur();stop(e)}else if(e.key=='Enter'&&!e.isComposing){stop(e);if(e.target.classList.contains('qv')){e.target.blur();main()}else e.target.blur()}else e.stopImmediatePropagation()}},true)}
const stop=e=>{e.preventDefault();e.stopImmediatePropagation()},tipOff=()=>{if(tip)tip.hidden=true};
const main=()=>{if(isStore())moveSel();else if(S.kind=='skill')learn();else if(S.tab=='sell')sell();else buy()};

function open(n){if(!ov)build();S={n,kind:n.kind,tab:'buy',sel:null,qty:1,multi:false,picks:new Map(),cat:'all',q:'',sort:'got',side:null,pane:'b'};
  const w=WHO[n.name]||[n.title,'천천히 둘러보세요.'];ov.dataset.kind=n.kind;ov.dataset.tab='buy';
  ov.innerHTML=`<div class="pnl" role="dialog" aria-label="${esc(w[0])}"><div class="hd"><i class="em" style="--e:${EMB[n.kind]??0}"></i><div class="ti"><h3>${esc(w[0])}</h3><p>${esc(n.name)}<q>${esc(w[1])}</q></p></div><div class="pu"></div><button class="cx" data-a="x" aria-label="닫기"><svg viewBox="0 0 20 20"><path d="M4 4l12 12M16 4L4 16"/></svg></button></div><div class="tb"></div><div class="bd"></div><div class="ft"></div></div>`;
  if(!isStore())first();draw();G.showUI('trOv')}
function first(){if(S.kind=='skill'){const L=skills();S.sel=L[0]&&L[0].k;return}if(S.tab=='buy'){const L=stock().flatMap(x=>x[1]),own=L.find(k=>!isC(k)&&G.clsOk(G.ITEMS[k]));S.sel=own||L[0]}else S.sel=null}
function draw(){const P=G.P;tipOff();
  $('.pu').innerHTML=gold(P.gold)+(isStore()?`<span class="ro">창고 <b>${P.store.length}</b>/${G.STORE_MAX}칸</span>`:S.kind=='skill'?`<span class="ro">${G.CLS[P.cls].t} Lv ${P.lv}</span>`:`<span class="ro">가방 <b>${G.INV.bag.length}</b>/${G.BAG_MAX}칸</span>`);
  bar();body();foot()}
function bar(){const t=$('.tb'),tog=`<button class="mt${S.multi?' on':''}" data-a="multi" aria-pressed="${S.multi}"><i class="ck"></i>여러 개 고르기</button>`;t.hidden=S.kind=='skill';
  if(isStore()){if(!t.querySelector('.q'))t.innerHTML=`<div class="tabs pn"><button data-pane="b"></button><button data-pane="s"></button></div><div class="ch"></div><label class="sr"><svg viewBox="0 0 20 20"><circle cx="8.5" cy="8.5" r="5"/><path d="M12.5 12.5l4.5 4.5"/></svg><input class="q" type="text" placeholder="이름 찾기" autocomplete="off" enterkeyhint="search" aria-label="아이템 이름으로 찾기"></label><select class="so" aria-label="정렬"><option value="got">넣은 순서</option><option value="kind">종류순</option><option value="name">이름순</option><option value="enh">강화 높은 순</option></select><span class="mw"></span>`;
    t.querySelector('.ch').innerHTML=CATS.map(([c,l])=>`<button data-cat="${c}"${S.cat==c?' class="on"':''}>${l}</button>`).join('');t.querySelector('.mw').innerHTML=tog;
    const pb=t.querySelectorAll('.pn button');pb[0].innerHTML=`내 가방 <small>${G.INV.bag.length}/${G.BAG_MAX}</small>`;pb[1].innerHTML=`창고 <small>${G.P.store.length}/${G.STORE_MAX}</small>`;pb.forEach(b=>b.classList.toggle('on',b.dataset.pane==S.pane));return}
  if(S.kind=='skill')return;
  t.innerHTML=`<div class="tabs"><button data-tab="buy"${S.tab=='buy'?' class="on"':''}>구매</button><button data-tab="sell"${S.tab=='sell'?' class="on"':''}>판매</button></div>${S.tab=='sell'?tog:''}`}
/* 스킬 상점: 새 방식(레벨이 오르면 스스로 배움) 캐릭터는 안내만, 예전 방식 캐릭터는 살 수 있다 */
function skills(){const P=G.P,N=G.SK40,on=N&&N.on();if(on){const L=[];for(const[lv,k]of(N.AUTO[P.cls]||[]))L.push({k,lv,own:P.learn.includes(k),how:`Lv ${lv}에 스스로 배움`});
    for(const k in N.BOOK){const b=N.BOOK[k];if(b.cls==P.cls)L.push({k,lv:b.lv,own:P.learn.includes(k),name:b.name,desc:b.desc,base:b.base,how:`스킬북 · 조각 ${N.count(k)}/${b.need}`,book:b})}return L}
  return Object.keys(G.SKSHOP).map(k=>({k,lv:G.SKSHOP[k].lv,own:P.learn.includes(k),price:G.SKSHOP[k].price,cls:G.SKSHOP[k].cls})).sort((a,b)=>(b.cls==P.cls)-(a.cls==P.cls)||(a.cls<b.cls?-1:a.cls>b.cls?1:a.lv-b.lv))}
const row=(id,pic,nm,sub,right,o={})=>`<button class="rw${o.on?' on':''}${o.off?' off':''}${o.pk?' pk':''}${o.lack?' lk':''}${o.lock?' lkd':''}" data-id="${id}"${o.dis?' disabled':''}>${o.ck?'<i class="ck"></i>':''}<span class="ic">${pic}</span><span class="tx"><b>${nm}${o.lock?LKI:''}</b><small>${sub}</small></span><span class="rt">${right}</span></button>`;
function listHtml(){let h='';
  if(S.kind=='skill'){let last=null;for(const s of skills()){const K=G.SKL[s.base||s.k]();if(s.cls&&s.cls!=last){last=s.cls;h+=`<h4>${G.CLS[s.cls].t}</h4>`}h+=row(s.k,K.ic,esc(s.name||K.name),s.price?`Lv ${s.lv} · ${esc(K.cost)}`:esc(s.how),s.own?'<em>배움</em>':s.price?gold(s.price):`<em>Lv ${s.lv}</em>`,{on:S.sel==s.k,off:!s.own&&(s.price?!!whySkill(s.k):G.P.lv<s.lv),lack:!s.own&&s.price>G.P.gold})}return h}
  if(S.tab=='buy'){const st=stock();for(const[l,L]of st){if(st.length>1)h+=`<h4>${l}</h4>`;for(const k of L){const o=owned(k),lack=price(k)>G.P.gold;h+=row(k,picOf(k),nmH(k),(isC(k)?'':`${esc(brief(k))} · ${typeN(G.IT(k))}${only(G.IT(k))}`)+(o?`${isC(k)?'':' · '}<i class="hv">보유 ${won(o)}</i>`:isC(k)?'보유 0':''),gold(price(k)),{on:S.sel==k,off:lack,lack})}}return h}
  const keys=sellKeys().filter(k=>G.IT(kOf(k)));if(!keys.length)h+='<p class="em0">가방에 팔 수 있는 장비가 없어요</p>';
  for(const id of keys){const k=kOf(id),c=cnt(id),lo=locked(id);h+=row(id,picOf(k),nmH(k),`${esc(brief(k))} · ${typeN(G.IT(k))}${only(G.IT(k))}`,(c>1?`<em>${c}개</em>`:'')+gold(G.sellPrice(k)),{on:!S.multi&&S.sel==id,pk:S.picks.has(id),ck:S.multi&&!lo,lock:lo,off:lo})}
  const W=Object.values(G.INV.eq).filter(Boolean);if(W.length){h+='<h4>착용 중이라 팔 수 없음</h4>';for(const k of W)h+=row('',picOf(k),nmH(k),typeN(G.IT(k)),'<em>착용 중</em>',{off:1,dis:1})}
  return h+'<p class="nt">물약과 주문서는 상인이 사지 않아요.</p>'}
function cells(side){const P=G.P,L=[];const g=have(side,'gold');if(g>0)L.push({id:'gold',k:'gold',n:g});
  for(const k in G.CONS){const n=side=='s'?(P.sc||{})[k]||0:G.CONS[k].get()||0;if(n>0)L.push({id:'c:'+k,k,n,lock:side=='b'&&k=='spd0'})}
  const A=(side=='s'?P.store:G.INV.bag).map((k,i)=>({id:`g:${i}:${k}`,k,i,n:1})).filter(x=>G.IT(x.k));
  const ord={got:null,name:(a,b)=>G.IT(a.k).name.localeCompare(G.IT(b.k).name,'ko')||G.enhK(b.k)-G.enhK(a.k),enh:(a,b)=>G.enhK(b.k)-G.enhK(a.k)||a.i-b.i,kind:(a,b)=>KO.indexOf(G.IT(a.k).slot)-KO.indexOf(G.IT(b.k).slot)||(G.baseK(a.k)<G.baseK(b.k)?-1:G.baseK(a.k)>G.baseK(b.k)?1:G.enhK(b.k)-G.enhK(a.k))}[S.sort];if(ord)A.sort(ord);
  const q=S.q.replace(/\s/g,'').toLowerCase(),f=x=>(S.cat=='all'||catOf(x.k)==S.cat)&&(!q||(x.k=='gold'?'금화':nameOf(x.k)).replace(/\s/g,'').toLowerCase().includes(q));
  return{use:L.filter(f),gear:A.filter(f),free:S.cat=='all'&&!q?(side=='s'?G.STORE_MAX-P.store.length:G.BAG_MAX-G.INV.bag.length):0}}
const KO=['w','sh','h','u','c','a','s','p','g','b','r','n','e'];
const short=n=>n>=1e8?(n/1e8).toFixed(1).replace(/\.0$/,'')+'억':n>=1e4?(n/1e4).toFixed(n<1e5?1:0).replace(/\.0$/,'')+'만':won(n);
const uCell=(sd,id)=>SV()&&id[0]=='g'&&id!='gold'?uids(sd)[+id.split(':')[1]]:null;
const cell=(x,sd)=>{const lo=locked(x.k,uCell(sd,x.id)),e=isC(x.k)||x.k=='gold'?0:G.enhK(x.k),on=S.side==sd&&(S.multi?S.picks.has(x.id):S.sel==x.id);return `<button class="sl${on?' on':''}${x.lock?' off':''}" data-id="${esc(x.id)}" data-sd="${sd}" aria-label="${esc(x.k=='gold'?'금화':nameOf(x.k))}">${picOf(x.k)}${e?`<i class="pl">+${e}</i>`:''}${x.n>1||x.k=='gold'?`<i class="n">${short(on&&S.multi?S.picks.get(x.id):x.n)}</i>`:''}${on&&S.multi?'<i class="ck"></i>':''}${!(on&&S.multi)&&lo?LKI:''}</button>`};
function pane(sd){const c=cells(sd),t=sd=='s'?'창고 보관함':'내 가방',n=sd=='s'?`${G.P.store.length}/${G.STORE_MAX}`:`${G.INV.bag.length}/${G.BAG_MAX}`;let h='';
  if(c.use.length)h+=`<h5>금화·소모품 <small>칸을 쓰지 않아요</small></h5><div class="gr">${c.use.map(x=>cell(x,sd)).join('')}</div>`;
  if(c.gear.length||c.free)h+=`<h5>장비 <small>${n}칸</small></h5><div class="gr">${c.gear.map(x=>cell(x,sd)).join('')}${'<i class="sl mt0"></i>'.repeat(Math.max(0,c.free))}</div>`;
  if(!h)h=`<p class="em0">${S.q||S.cat!='all'?'찾는 물건이 없어요':'비어 있어요'}</p>`;
  return[`<h4 class="ph4">${t}<small>${n}칸</small></h4>`,h]}
function body(){const b=$('.bd');ov.dataset.tab=S.tab;ov.dataset.pane=S.pane;ov.classList.toggle('mul',S.multi);
  if(isStore()){if(!b.querySelector('.pa'))b.innerHTML='<section class="pa" data-p="b"><div class="hh"></div><div class="sc"></div></section><section class="pa" data-p="s"><div class="hh"></div><div class="sc"></div></section>';
    for(const sd of['b','s']){const p=b.querySelector(`[data-p=${sd}]`),[a,h]=pane(sd),sc=p.querySelector('.sc'),y=sc.scrollTop;p.querySelector('.hh').innerHTML=a;sc.innerHTML=h;sc.scrollTop=y}return}
  if(!b.querySelector('.ls'))b.innerHTML='<div class="ls sc"></div><div class="dt sc"></div>';const l=b.querySelector('.ls'),y=l.scrollTop;l.innerHTML=listHtml();l.scrollTop=y;detail()}
/* 스크롤은 그대로 두고 고른 표시만 바꾼다 */
function mark(){if(isStore()){body();return}for(const r of ov.querySelectorAll('.rw[data-id]')){r.classList.toggle('on',!S.multi&&!!r.dataset.id&&r.dataset.id==S.sel);r.classList.toggle('pk',S.picks.has(r.dataset.id))}detail()}
function card(r,u=uOf(r)){const k=kOf(r);if(k=='gold')return`<div class="tp"><span class="bi">${G.COINIC}</span><div><h4>금화</h4></div></div><p class="ds">${brief('gold')}</p>`;
  if(isC(k)){const c=G.CONS[k];return `<div class="tp"><span class="bi">${G.cicon(k)}</span><div><h4>${esc(c.name)}</h4><p class="ty">소모품 · 모든 직업</p></div></div><p class="ds">${esc(c.desc)}</p><p class="ow">가진 개수 <b>${won(c.get())}</b>${(G.P.sc||{})[k]?` · 창고에 <b>${won(G.P.sc[k])}</b>`:''}</p>`}
  const it=G.IT(k),t=traits(k);return `<div class="tp"><span class="bi">${picOf(k)}</span><div><h4>${nmH(k)}</h4><p class="ty">${typeN(it)} · ${clsLine(it)}</p></div>${SV()?u!=null?lockBtn(k,u):'':G.INV.bag.includes(k)||G.P.store.includes(k)?lockBtn(k):''}</div>${statTable(k)}${t.length?`<p class="tr0">${t.map(x=>`<span>${esc(x)}</span>`).join('')}</p>`:''}<p class="ds">${esc(it.desc)}</p>`}
/* 폰 세로의 접힌 상세: 이름과 가장 중요한 차이 한 줄. 누르면 펼친다 */
function foldLine(){if(wide)return'<span><b>상세 설명</b></span>';if(S.tab=='sell'&&S.multi){const n=sellList().reduce((a,x)=>a+x[1],0);return`<span><b>판매 예정 ${n}개</b><small>${n?'펼치면 개수를 바꿀 수 있어요':'위에서 팔 장비를 누르세요'}</small></span>`}
  const k=kOf(S.sel);if(!k)return'<span><b>상세 설명</b></span>';if(S.kind=='skill'){const s=skills().find(x=>x.k==k);return s?`<span><b>${esc(s.name||G.SKL[s.base||k]().name)}</b><small>자세한 설명 보기</small></span>`:'<span></span>'}
  if(isC(k))return`<span><b>${nmH(k)}</b><small>${esc(G.CONS[k].desc)}</small></span>`;
  const it=G.IT(k),A=statN(it,G.enhK(k)),wk=wornFor(it),B=wk?statN(G.IT(wk),G.enhK(wk)):null,o=[];for(const[f,l,fmt,num]of ROWS){const n=num||(v=>v||0),a=n(A[f]),b=B?n(B[f]):0,d=Math.round((a-b)*10)/10;if(d&&o.length<3)o.push(`${l.replace('방어 (AC)','방어')} <i class="${d>0?'up':'dn'}">${d>0?'▲':'▼'}${Math.abs(d)}</i>`)}
  return`<span><b>${nmH(k)}</b><small>${wk?'착용 중과 비교: ':''}${o.join(', ')||'차이 없음'}</small></span>`}
/* 판매에서 고른 줄이 가리키는 장비 번호: 잠기지 않은 묶음이면 그 가운데 첫 장비 */
const rowU=r=>!SV()||!r||isC(r)?null:uOf(r)??openIds(r)[0]??null,selU=()=>S.tab=='sell'?rowU(S.sel):null;
function detail(){const d=$('.dt');if(!d)return;let h='';
  if(S.kind=='skill'){const s=skills().find(x=>x.k==S.sel);if(!s){ov.classList.add('wide');d.innerHTML='<p class="em0">직업을 고른 뒤에 스킬을 볼 수 있어요</p>';return}const K=G.SKL[s.base||s.k](),w=s.price?whySkill(s.k):'';
    h=`<div class="tp"><span class="bi">${K.ic}</span><div><h4>${esc(s.name||K.name)}</h4><p class="ty">${G.CLS[s.cls||G.P.cls].t} · Lv ${s.lv}${K.cost?` · ${esc(K.cost)}`:''}</p></div></div><p class="ds">${esc(s.desc||K.desc)}</p><p class="ow">${s.own?'이미 배운 스킬이에요.':s.price?w||'지금 배울 수 있어요.':s.book?`레벨 ${s.book.ml} 이상 몬스터가 스킬북을 아주 드물게 떨어뜨려요. 조각 ${s.book.need}개를 모아도 한 권이 돼요.`:`레벨 ${s.lv}이 되면 따로 사지 않아도 스스로 배워요.`}</p>`}
  else if(S.tab=='sell'&&S.multi){const L=sellList();h=`<h4 class="lt">판매 예정 <small>${L.reduce((a,x)=>a+x[1],0)}개</small></h4>`+(L.length?L.map(([k,n])=>`<div class="pl0"><span class="ic">${picOf(k)}</span><b>${nmH(k)}</b>${cnt(k)>1?`<span class="qs"><button data-pq="-1" data-k="${k}" aria-label="하나 빼기">−</button><i>${n}</i><button data-pq="1" data-k="${k}" aria-label="하나 더">+</button></span>`:''}${gold(G.sellPrice(k)*n)}</div>`).join(''):'<p class="em0">왼쪽에서 팔 장비를 눌러 고르세요</p>')}
  else if(S.sel)h=card(S.sel,selU());else h=`<p class="em0">${S.tab=='sell'?'팔 장비를 고르세요':'물건을 고르세요'}</p>`;
  ov.classList.toggle('wide',wide);const y=d.dataset.k==S.sel?d.scrollTop:0;d.innerHTML=`<button class="dh" data-a="fold" aria-expanded="${wide}">${foldLine()}<u>${wide?'접기':'펼치기'}</u></button><div class="dc">${h}</div>`;d.dataset.k=S.sel||'';d.scrollTop=y}
const stepper=(v,Q)=>`<div class="qy"><div class="sp"><button data-d="-1" aria-label="하나 줄이기">−</button><input class="qv" type="text" inputmode="numeric" autocomplete="off" value="${won(v)}" aria-label="수량"><button data-d="1" aria-label="하나 늘리기">+</button></div>${Q.length?`<div class="qk">${Q.map(([n,l])=>`<button data-q="${n}">${l}</button>`).join('')}</div>`:''}</div>`;
function foot(){const f=$('.ft');let h='';
  if(isStore()){const k=S.sel&&keyOf(S.sel),n=S.picks.size,mx0=k?have(S.side,S.sel):0,big=S.multi&&[...S.picks.keys()].some(i=>have(S.side,i)>1);
    const info=S.multi&&!n?`<div class="si"><div><b>옮길 물건을 모두 누르세요</b><small>한쪽에서 고른 것을 한 번에 옮겨요</small></div></div>`:
      k?`<button class="si" data-a="info"><span class="ic">${picOf(k)}</span><div><b>${nmH(k)}</b><small>${S.multi&&n>1?`모두 ${n}가지 골랐어요`:mx0>1?`${S.side=='s'?'창고':'가방'}에 ${won(mx0)}${k=='gold'?'':'개'}`:esc(brief(k))}</small></div><u>자세히</u></button>`:`<div class="si"><div><b>물건을 고르세요</b><small>${touch()?'길게 누르면 자세한 설명이 나와요':'두 번 누르거나 끌어 놓아도 옮겨져요'} · 보관료 없음</small></div></div>`;
    h=info+(k&&(mx0>1||n>1&&big)?stepper(S.qty,k=='gold'?[[1000,'1천'],[10000,'1만'],[100000,'10만'],['max','전부']]:n>1?[[10,'10'],['max','전부'],['all','고른 것 전부']]:[[1,'1'],[10,'10'],[100,'100'],['max','전부']]):'<div class="qy no"></div>')+'<div class="g2"><button class="go in" data-a="in">맡기기</button><button class="go out" data-a="out">찾기</button></div>'}
  else if(S.kind=='skill'){const s=skills().find(x=>x.k==S.sel);h=s&&s.price?`<div class="sm"></div><button class="go" data-a="go">배우기</button>`:'<div class="sm"><p class="wy ok">이 캐릭터는 스킬을 사지 않고 성장하면서 배워요. 스킬 창(K)에서도 볼 수 있어요.</p></div>'}
  else{const k=S.sel,sl=S.tab=='sell';h=(k&&!S.multi&&(!sl||cnt(k)>1&&!locked(k))?stepper(S.qty,sl?[['max','전부']]:isC(k)?[[1,'1'],[10,'10'],[100,'100'],['max','최대']]:[]):'<div class="qy no"></div>')+`<div class="sm"></div><button class="go" data-a="go">${sl?'판매하기':'구매하기'}</button>`}
  f.innerHTML=h;foot2()}
/* 수량이 바뀔 때: 합계와 단추만 */
function foot2(){const f=$('.ft'),P=G.P;
  if(isStore()){const n=S.multi?S.picks.size&&(!S.sel||S.qty>0):S.sel&&S.qty>0?1:0;$('.in').disabled=!(n&&S.side=='b');$('.out').disabled=!(n&&S.side=='s');const mx=S.sel?have(S.side,S.sel):0;f.querySelectorAll('[data-q]').forEach(b=>{b.disabled=b.dataset.q>0&&+b.dataset.q>mx;b.classList.toggle('on',b.dataset.q>0&&+b.dataset.q==S.qty)});return}
  const sm=$('.sm'),go=$('.go');if(!go)return;let tot=0,why='',sgn=-1;
  if(S.kind=='skill'){tot=G.SKSHOP[S.sel].price;why=whySkill(S.sel)}
  else if(S.tab=='sell'){const L=sellList();tot=sellSum(L);sgn=1;why=L.length?'':S.multi?'팔 장비를 고르세요':S.sel?locked(S.sel)?'잠근 장비는 팔 수 없어요':'수량을 넣으세요':'팔 장비를 고르세요';go.textContent=S.multi&&L.length?`${L.reduce((a,x)=>a+x[1],0)}개 판매하기`:'판매하기'}
  else if(S.sel){tot=price(S.sel)*S.qty;why=S.qty>0?whyBuy(S.sel,S.qty):'수량을 넣으세요';const m=maxBuy(S.sel);f.querySelectorAll('[data-q]').forEach(b=>{if(b.dataset.q=='max'){b.innerHTML=`최대 <small>${won(m)}</small>`;b.disabled=!m}b.classList.toggle('on',b.dataset.q!='max'&&+b.dataset.q==S.qty)})}
  const own=S.kind=='skill'&&P.learn.includes(S.sel);
  sm.innerHTML=(own?'':`<p class="tt"><span>${sgn<0?'총 금액':'받을 금화'}</span>${gold(tot)}</p>`)+(why?`<p class="wy">${why}</p>`:`<p class="af"><span>거래 후</span>${gold(P.gold+sgn*tot)}</p>`);go.disabled=!!why}
/* 강화된 장비를 팔 때만 한 번 더 묻는다 */
function modal(h){const o=$('.md');if(o)o.remove();const m=document.createElement('div');m.className='md';m.innerHTML=`<div class="mb">${h}</div>`;$('.pnl').appendChild(m);return m}
function ask(L,hot){const sum=a=>a.reduce((t,x)=>t+x[1],0),n=sum(hot),rest=L.filter(x=>!G.enhK(x[0])),m=modal(`<h4>강화한 장비 ${n}개가 들어 있어요</h4><div class="ml">${hot.map(([k,c])=>`<div class="pl0"><span class="ic">${picOf(k)}</span><b>${nmH(k)}${c>1?` × ${c}`:''}</b>${gold(G.sellPrice(k)*c)}</div>`).join('')}</div><p>팔면 강화 수치까지 사라지고 되살 수 없어요.</p>${rest.length?`<button class="go sf" data-a="sellsafe"><span>강화 장비 빼고 ${sum(rest)}개 팔기</span>${gold(sellSum(rest))}</button>`:''}<label class="ag"><input type="checkbox" class="agc"><i class="ck"></i><span>강화한 장비 ${n}개도 파는 것을 확인했어요</span></label><div class="g2"><button class="go no" data-a="mx">팔지 않기</button><button class="go wn" data-a="sellok" disabled><span>${rest.length?`모두 ${sum(L)}개 팔기`:'팔기'}</span>${gold(sellSum(L))}</button></div>`);
  m.querySelector('.agc').onchange=e=>{m.querySelector('.wn').disabled=!e.target.checked};m.querySelector('.no').focus()}
const infoCard=(k,u)=>modal(`<div class="ci">${card(k,u)}</div><div class="g2"><button class="go no" data-a="mx">닫기</button></div>`);

/* ---------- 누르기, 두 번 누르기, 끌기, 길게 누르기 ---------- */
let drag=null,hold=0,mute=0,last={id:null,t:0};
const setQty=n=>{const s=isStore(),mx=s?have(S.side,S.sel):S.tab=='sell'?cnt(S.sel):999;S.qty=Math.max(1,Math.min(mx,n));const v=$('.qv');if(v)v.value=won(S.qty);pickQty();foot2()};
/* 여러 개 고르기에서 마지막에 고른 물건의 수량 */
function pickQty(){if(isStore()&&S.multi&&S.sel&&S.picks.has(S.sel)&&S.qty>0){S.picks.set(S.sel,S.qty);const c=[...ov.querySelectorAll('.sl.on .n')].find(x=>x.parentNode.dataset.id==S.sel);if(c)c.textContent=short(S.qty)}}
function down(e){if(e.target==ov){G.closeUI();return}const c=e.target.closest('.sl[data-id],.rw[data-id]');if(!c||e.button>0)return;clearTimeout(hold);const x0=e.clientX,y0=e.clientY,id=e.pointerId;let live=true;
  if(e.pointerType!='mouse'){const k=c.classList.contains('sl')?keyOf(c.dataset.id):S.kind=='skill'?null:c.dataset.id;if(!k)return;const end=()=>{clearTimeout(hold);off()},mv=v=>{if(Math.hypot(v.clientX-x0,v.clientY-y0)>10)end()},off=()=>{removeEventListener('pointerup',end);removeEventListener('pointercancel',end);removeEventListener('pointermove',mv)};
    addEventListener('pointerup',end);addEventListener('pointercancel',end);addEventListener('pointermove',mv);hold=setTimeout(()=>{off();mute=performance.now()+700;infoCard(k,c.classList.contains('sl')?uCell(c.dataset.sd,c.dataset.id):S.tab=='sell'?rowU(k):null)},430);return}
  if(!c.classList.contains('sl')||c.classList.contains('off'))return;const sd=c.dataset.sd,iid=c.dataset.id,html=c.querySelector('svg').outerHTML;
  const mv=v=>{if(v.pointerId!=id||!live)return;if(!drag){if(Math.hypot(v.clientX-x0,v.clientY-y0)<7)return;tipOff();drag=document.createElement('div');drag.className='trDrag';drag.innerHTML=html;document.body.appendChild(drag)}
      drag.style.transform=`translate(${v.clientX-26}px,${v.clientY-26}px)`;const o=document.elementFromPoint(v.clientX,v.clientY),p=o&&o.closest&&o.closest('.pa');ov.querySelectorAll('.pa').forEach(q=>q.classList.toggle('dr',q==p&&q.dataset.p!=sd))},
    up=v=>{live=false;removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);if(!drag)return;drag.remove();drag=null;mute=performance.now()+60;const p=ov.querySelector('.pa.dr');ov.querySelectorAll('.pa').forEach(q=>q.classList.remove('dr'));
      if(!p||v.type!='pointerup'||ov.hidden)return;/* 여러 개를 고른 상태에서 그중 하나를 끌면 고른 것 전부 */if(S.multi&&S.side==sd&&S.picks.has(iid))move(sd,[...S.picks]);else move(sd,[[iid,S.sel==iid&&S.side==sd?S.qty:1]])};
  addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up)}
function tapCell(c){const id=c.dataset.id,sd=c.dataset.sd,t=performance.now();if(c.classList.contains('off')){say('초급 속도 물약은 섬을 떠나면 사라져서 맡길 수 없어요');return}
  if(S.multi){if(S.side!=sd){S.picks.clear();S.side=sd}if(S.picks.has(id)){S.picks.delete(id);S.sel=[...S.picks.keys()].pop()||null;S.qty=S.sel?S.picks.get(S.sel):1}else{S.picks.set(id,1);S.sel=id;S.qty=1}G.SND.play('click');body();foot();return}
  if(last.id==sd+id&&t-last.t<380&&!touch()){last.id=null;move(sd,[[id,S.sel==id&&S.side==sd?S.qty:1]]);return}
  last={id:sd+id,t};if(S.sel!=id||S.side!=sd){S.sel=id;S.side=sd;S.qty=1;G.SND.play('click');body();foot()}}
function click(e){if(performance.now()<mute){mute=0;return}const b=e.target.closest('button');if(!b){if(e.target.classList.contains('md'))e.target.remove();return}if(b.disabled)return;const d=b.dataset,a=d.a;
  if(a=='x'){G.closeUI();return}if(a=='mx'){$('.md').remove();return}if(a=='sellok'){if(!$('.agc')||!$('.agc').checked)return;$('.md').remove();sell('all');return}if(a=='sellsafe'){$('.md').remove();sell('safe');return}
  if(a=='lock'){const k=d.k,md=!!b.closest('.md'),u=d.u?+d.u:null,on=!locked(k,u);if(!SV()){setLock(k,on);if(md)infoCard(k);if(!isStore()&&S.sel==k)S.qty=1;body();foot();return}
    b.disabled=true;setLock(k,on,u).then(ok=>{if(ov.hidden)return;if(ok&&!isStore()&&S.tab=='sell'){S.picks.clear();if(!S.multi){S.sel=on?k+'#'+u:k;S.qty=1}}sig=sigOf();if($('.md'))infoCard(k,u);draw()});return}if($('.md'))return;
  if(a=='fold'){wide=!wide;G.SND.play('click');detail();return}
  if(a=='go'||a=='in'||a=='out'){main();return}if(a=='info'){if(S.sel)infoCard(keyOf(S.sel),uCell(S.side,S.sel));return}
  if(a=='multi'){S.multi=!S.multi;S.picks.clear();if(S.multi&&!isStore()&&S.sel&&!locked(S.sel))S.picks.set(S.sel,Math.max(1,S.qty));if(S.multi&&isStore()&&S.sel)S.picks.set(S.sel,Math.max(1,S.qty));if(!S.multi){S.qty=1;if(isStore())S.sel=null}G.SND.play('click');bar();body();foot();return}
  if(d.tab){if(S.tab==d.tab)return;S.tab=d.tab;S.multi=false;S.picks.clear();S.qty=1;first();G.SND.play('click');bar();body();$('.ls').scrollTop=0;foot();return}
  if(d.pane){S.pane=d.pane;if(S.side&&S.side!=S.pane){S.sel=null;S.picks.clear();S.side=null;S.qty=1}G.SND.play('click');bar();body();foot();return}
  if(d.cat){S.cat=d.cat;G.SND.play('click');bar();body();return}
  if(d.d){setQty((S.qty||0)+ +d.d);return}
  if(d.q=='all'){G.SND.play('click');for(const id of S.picks.keys())S.picks.set(id,have(S.side,id));S.qty=have(S.side,S.sel);body();foot();return}
  if(d.q){G.SND.play('click');setQty(d.q=='max'?isStore()?have(S.side,S.sel):S.tab=='sell'?cnt(S.sel):maxBuy(S.sel):+d.q);return}
  if(d.pq){const k=d.k,n=(S.picks.get(k)||0)+ +d.pq;if(n<1)S.picks.delete(k);else S.picks.set(k,Math.min(n,cnt(k)));mark();foot2();return}
  if(b.classList.contains('sl')){tapCell(b);return}
  if(b.classList.contains('rw')){const k=d.id;G.SND.play('click');if(S.multi){if(locked(k)){say('잠근 장비예요. 길게 누르거나 여러 개 고르기를 끄면 잠금을 풀 수 있어요');return}if(S.picks.has(k))S.picks.delete(k);else S.picks.set(k,cnt(k));mark();foot2();return}if(S.sel!=k){S.sel=k;S.qty=1}mark();foot()}}
return{init(g){G=g},locked,setLock,sendTest:f=>{G.send=f}/* 시험용: 서버 대신 답할 함수를 끼운다 */,open,takes:n=>!!G&&(n.kind in EMB),get S(){return S},stock,statN,tx,snap,tally}})();
