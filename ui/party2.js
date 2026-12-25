/* 파티 창과 머리 위 HP·MP바 시안 (2026-12-25 운영자 지시서). 기본 꺼짐.
   ?party2=a  A안: 반투명 흑갈색 바탕과 얇은 앤티크 골드 테두리
   ?party2=b  B안: 테두리를 최소로 줄인 반투명 바탕
   표시 기준
     내 캐릭터  이름과 HP(빨강)·MP(파랑) (2026-12-25 1차 검수에서 이름을 늘 보이게 바꿈)
     파티원     이름과 HP만
     그 밖의 유저  이름만. HP는 화면에 그리지 않고, 받은 값도 갖고 있지 않으며, 파티가 없는 내 HP는 보내지도 않는다
   회복·버프 대상(PSEL)만 바꾸고 몬스터 공격 대상과 스킬 조건은 건드리지 않는다. 고르는 것만으로 스킬이 나가지 않는다.
   파티원 HP는 공유 서버(world/shared.js)가 파티원에게만 보내는 'pm' 소식으로 받는다 (docs/party-privacy.md).
   그 서버가 없으면 시험용 주소(localhost, 집 안 공유기 주소)에서만 접속 정보에 HP를 싣는다. 정식 주소에서는 싣지도 읽지도 않는다. */
(()=>{
const m=/[?&]party2=([ab])\b/.exec(location.search);if(!m)return;
document.documentElement.classList.add('pty2','pty2'+m[1]);
const G2=m[1]=='a'&&!/[?&]pgfx=0\b/.test(location.search);/* 그림 개선판. 끄면(&pgfx=0) 예전 그림 */if(G2)document.documentElement.classList.add('ptg');
const MAX=4,LOW=25,REACH=9/* doHeal의 사거리 */;
const CN={knight:'여명기사',elf:'숲그림자',mage:'별술사',squire:'견습'};
/* 왼쪽부터 중요한 순서. 물약의 마나 회복처럼 전투에 바로 쓰이지 않는 것은 뺀다 */
const BUF={dawn:'여명의 가호',star:'별빛 각성',gale:'바람걸음',sight:'바람의 시야',edge:'날 선 바람',boost:'투지',speed:'속도 향상'},BK=Object.keys(BUF);
/* 속도 향상: 왼쪽 위 버프 줄과 같은 그림 */const SPD='<svg viewBox="0 0 32 32"><path d="M13 4h6v6l5 6a8 8 0 1 1-16 0l5-6z" fill="#23362a"/><path d="M9.5 18a6.5 6.5 0 0 0 13 0z" fill="#4cd07a"/><path d="M17 13l-4 7h3l-1 6 5-8h-3l1-5z" fill="#fff6b0" stroke="#1e140c" stroke-width=".6"/><rect x="12" y="3" width="8" height="3" rx="1" fill="#c9a227"/></svg>';
const CROWN=G2?'<svg class="cr" viewBox="0 0 18 13" aria-label="파티장"><path d="M2.4 10.6 1.2 4.2 5.2 7 9 1.6 12.8 7l4-2.8-1.2 6.4z" fill="#b98435" stroke="#1d1005" stroke-width="1" stroke-linejoin="round"/><path d="M9 2.4 5.5 7.6l.6 2.7H9zM1.9 5.3l3 2.3.4 2.7H2.8z" fill="#f4d78d"/><path d="M2.3 10h13.4v2.2H2.3z" fill="#8c5e24" stroke="#1d1005" stroke-width=".7"/><path d="M2.8 10.5h12.4" stroke="#f0cf86" stroke-width=".7"/><g fill="#ffe7a8" stroke="#1d1005" stroke-width=".5"><circle cx="1.4" cy="3.7" r="1.1"/><circle cx="9" cy="1.4" r="1.1"/><circle cx="16.6" cy="3.7" r="1.1"/></g><circle cx="9" cy="8" r="1.1" fill="#d5281c" stroke="#3a0a06" stroke-width=".5"/></svg>':'<svg class="cr" viewBox="0 0 16 12" aria-label="파티장"><path d="M1.5 2.5 4.6 5.6 8 1l3.4 4.6 3.1-3.1L13 11H3z"/></svg>';
const WARN='<svg class="wr" viewBox="0 0 14 13" aria-label="체력 위험"><path d="M7 .8 13.6 12.4H.4z"/><path class="x" d="M7 4.6v3.6M7 9.6v1.3"/></svg>';
const TRIAL=/^(localhost|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(location.hostname);
const SV=()=>!!(window.SHARED&&SHARED.on);
const SEAT=600e3;/* 접속이 끊긴 파티원의 자리를 남겨 두는 시간. 서버의 규칙과 같다 */
const now=()=>performance.now();
let PM=null,ldr='',founder=true,told=0;/* 서버가 보낸 파티 소식, 지금 파티장, 내가 만든 파티인지, 고르기 안내를 보여 준 횟수 */
let E,box,list,cnt,rows=new Map(),shut=false,hudT=0,mine=0;
try{shut=localStorage.getItem('sonmat-pty-shut')=='1'}catch(e){}

/* ---------- 파티 명단 ---------- */
const join=new Map(),seenOn=new Map();/* uid -> 들어온 때, uid -> {t:물어본 때, on:접속 여부} */
/* 같은 지역에 없는 파티원이 다른 지역에 있는지, 접속을 끊었는지 20초마다 한 번 물어본다 */
function online(u){let s=seenOn.get(u);if(!s)seenOn.set(u,s={t:-1e9,on:null});
  if(now()-s.t>20000){s.t=now();E.net.onl(u).then(v=>{if(v!==undefined)s.on=typeof v=='number'&&Date.now()-v<75000;s.off=s.on?0:s.off||now()}).catch(()=>{})}return s.on}
function buffs(){return BK.filter(k=>E.P.buffs.some(b=>b.kind==k&&b.t>0)).join(',')}
const myHp=()=>E.P.dead?0:Math.max(1,Math.min(100,Math.round(E.P.hp/Math.max(1,E.maxHp())*100)));
const sent=h=>E.P.dead?0:Math.max(1,h);/* 살아 있으면 0%로 보내지 않는다 (0은 사망) */
const healer=()=>E.P.cls=='mage'&&(E.knows('sk:heal')||E.knows('sk:heal2'));
const stOf=(dead,x,y)=>dead?'dead':healer()&&Math.hypot(x-E.P.x,y-E.P.y)>REACH?'far':'';
const cut=b=>b?String(b).split(',').map(q=>q.split(':')[0]).filter(k=>BUF[k]):[];
/* 서버의 버프는 '종류:남은 초'이고 초는 걸린 때의 것이다. 여기서 세어 끝난 것은 뺀다 */
const BT=new Map();const cutT=(u,b)=>b?String(b).split(',').filter(q=>{const[k,s]=q.split(':'),id=u+k;let o=BT.get(id);if(!o||o.s!==s)BT.set(id,o={s,t:now()});return BUF[k]&&(s==null||now()-o.t<s*1000)}).map(q=>q.split(':')[0]):[];
const self=()=>({u:E.me(),n:E.name(),c:E.P.cls,h:myHp(),st:E.P.dead?'dead':'',bf:E.P.dead?[]:cut(buffs()),me:1});
/* 명단: 들어온 순서. 파티장은 나가지 않은 사람 가운데 가장 먼저 들어온 사람이다.
   파티장이 나가면 다음 사람이 이어받고, 접속이 끊긴 것만으로는 바뀌지 않는다. 자리를 남겨 두는 10분이 지나야 나간 것으로 본다 */
function members(){if(SV()){/* 나간 뒤에 늦게 온 소식, 다른 파티의 소식은 쓰지 않는다 */if(!PM||PM.pa!==E.net.partyId)return[];const near=new Map(E.net.list().map(r=>[r.uid,r]));
    return PM.m.map(q=>{if(q.u===E.me())return Object.assign(self(),{ld:q.u===PM.ld});const r=near.get(q.u),off=q.s===1,aw=!off&&q.z!==E.lay();
      return{u:q.u,n:q.n,c:q.c,h:off||aw?null:q.s===2?0:q.h,st:off?'off':aw?'away':stOf(q.s===2,r?r.dx:q.x,r?r.dy:q.y),bf:q.s===2?[]:cutT(q.u,q.b),ld:q.u===PM.ld}})}
  const L=E.net.party();if(!L.length)return[];const pa=E.net.partyId,near=new Map(E.net.list().map(r=>[r.uid,r])),out=[];
  for(const e of L){const r=near.get(e.uid),v=e.here&&r?r.v:null;if(v&&v.pj)join.set(e.uid,v.pj);if(e.here)seenOn.delete(e.uid);let st='';
    if(!e.here){const on=online(e.uid),s=seenOn.get(e.uid);if(on===false&&now()-s.off>SEAT)continue;st=on===false?'off':'away'}else if(v)st=stOf(v.h===0,r.dx,r.dy);
    out.push({u:e.uid,n:e.n,c:e.c,h:v&&v.h!=null?v.h:null,st,bf:v&&st!='dead'?cut(v.bf):[]})}
  if(!out.length)return[];out.push(self());join.set(E.me(),mine||1);
  const o=x=>join.get(x.u)??(x.u===pa?1:1e15);out.sort((a,b)=>o(a)-o(b)||(a.u===pa?-1:b.u===pa?1:a.u<b.u?-1:1));out.forEach((x,i)=>x.ld=!i);return out}
/* 머리 위 막대에 쓸 파티원의 HP */
const hpOf=r=>{if(!SV())return r.v.h;const q=PM&&PM.pa===E.net.partyId&&PM.m.find(q=>q.u===r.uid);return q?q.s===2?0:q.h:null};

/* ---------- 왼쪽 파티 창 ---------- */
const WORD={off:'접속 끊김',away:'다른 지역',dead:'사망',far:'거리 밖'};
/* 폰 가로의 창 자리: 조이스틱 위에 들어가면 왼쪽 위 구석, 줄을 30px까지 줄여도 자리가 모자라면(파티원 3명은 높이 321px, 5명은 381px 이하) 조이스틱 오른쪽 맨 위.
   주소줄이 나왔다 들어갔다 해도 창이 오가지 않게, 한 번 낮아지면 화면을 돌리거나 전체 화면을 바꿀 때까지 그대로 둔다. 글자판이 올라온 동안은 보지 않는다 */
let low=false,fresh=0,nR=3;/* 폰에 보이는 파티원 줄 수 */function place(re){if(re)fresh=now()+1200;const a=document.activeElement;if(a&&/^(INPUT|TEXTAREA)$/.test(a.tagName))return;const w=innerWidth,h=innerHeight;if(h>=w)return;const l=h<232+30*nR;if(now()<fresh)low=l;else if(l)low=true;document.documentElement.classList.toggle('ptlow',low)}
function watch(){let o=innerWidth>innerHeight;place(1);addEventListener('resize',()=>{const n=innerWidth>innerHeight,a=document.activeElement,typing=a&&/^(INPUT|TEXTAREA)$/.test(a.tagName);if(n!==o&&!typing){o=n;place(1);try{E.relay()}catch(e){}}else place()});document.addEventListener('fullscreenchange',()=>{place(1);setTimeout(place,300);setTimeout(place,1000)});document.addEventListener('focusout',()=>setTimeout(place,500))}
function build(){box=document.getElementById('ptyBox');box.innerHTML='<div class="ph2"><button class="ptT" type="button" aria-label="파티 목록 접기, 펼치기"><svg class="pp" viewBox="0 0 18 14" aria-hidden="true"><circle cx="6.5" cy="4" r="2.7"/><path d="M1.2 13c.2-3.4 2.3-5 5.3-5s5.1 1.6 5.3 5z"/><path d="M11.2 1.6a2.7 2.7 0 0 1 0 4.8M13.2 8.4c2.1.6 3.4 2.2 3.6 4.6"/></svg><b></b><span class="hc">'+CROWN+'</span><span class="lw"></span><svg class="ar" viewBox="0 0 12 8" aria-hidden="true"><path d="M1.5 6.5 6 2l4.5 4.5"/></svg></button><button class="ptS" type="button" aria-label="파티 메뉴"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="3" cy="8" r="1.5"/><circle cx="8" cy="8" r="1.5"/><circle cx="13" cy="8" r="1.5"/></svg></button></div><div class="pl2"></div>';
  cnt=box.querySelector('.ptT b');list=box.querySelector('.pl2');
  /* pointerdown: 조이스틱을 잡은 채 두 번째 손가락으로 눌러도 되게 (click은 오지 않는다) */
  box.addEventListener('pointerdown',e=>{if(e.button>0)return;const t=e.target.closest('button');if(!t)return;e.preventDefault();e.stopPropagation();
    if(t.className=='ptT'){shut=!shut;try{localStorage.setItem('sonmat-pty-shut',shut?'1':'0')}catch(_){}E.snd('click');hud(1)}
    else if(t.className=='ptS')menu(e.clientX,e.clientY);
    else pick(t.dataset.u)})}
function menu(x,y){E.snd('click');const p=E.pop('<b>파티</b><div><button data-p="q">파티 탈퇴</button><button data-p="x">닫기</button></div>',x,y+90,8000);
  p.onclick=e=>{const b=e.target.closest('button');if(!b)return;e.stopPropagation();p.hidden=true;if(b.dataset.p=='q'){E.net.quit();hud(1)}}}
function row(){const b=document.createElement('button');b.type='button';b.innerHTML='<span class="l1"><i class="no"></i><b class="nm2"></b><span class="rs"><span class="bf"></span><span class="cl"></span></span></span><span class="hb"><u></u><em></em></span>';
  const q=s=>b.querySelector(s);return{b,no:q('.no'),nm:q('.nm2'),l1:q('.l1'),bar:q('u'),pc:q('em'),cl:q('.cl'),bf:q('.bf'),k:{}}}
/* 바뀐 것만 고쳐 쓴다: 누르는 중인 줄이 새로 만들어지지 않고, 전투 중 화면 계산도 늘지 않는다 */
function put(R,k,v,f){if(R.k[k]!==v){R.k[k]=v;f(v)}}
function hud(force){if(!E)return;if(!force&&now()-hudT<200)return;hudT=now();if(!box)build();
  const L=members();const n=Math.max(1,L.length-1);if(L.length&&n!==nR){nR=n;box.style.setProperty('--n',n);place(1)}if(box.hidden!==!L.length){if(L.length)place(1);box.hidden=!L.length}if(!L.length){if(rows.size){list.textContent='';rows.clear()}if(E.sel())E.sel(null);ldr='';quick([]);join.clear();seenOn.clear();return}
  /* 잠깐 다른 지역에 갔거나 접속이 끊긴 사람의 선택은 남긴다: 말없이 풀면 회복이 나에게 나간다. 파티를 나간 사람은 푼다 */
  const s=E.sel();if(s&&!L.some(x=>x.u===s))E.sel(null);const ld=L.find(x=>x.ld);if(ld&&ld.u!==ldr){if(ldr)E.log(ld.me?'파티장이 되었어요.':`${ld.n}님이 파티장이 되었어요.`,'#ecca86');ldr=ld.u}quick(L);
  put(box._k||(box._k={k:{}}),'n',`파티 ${L.length}/${Math.max(MAX,L.length)}`,v=>cnt.textContent=v);put(box._k,'s',shut,v=>box.classList.toggle('shut',v));put(box._k,'m',!!(ld&&ld.me),v=>box.classList.toggle('ldme',v));
  put(box._k,'w',shut?L.filter(x=>!x.me&&x.h>0&&x.h<=LOW&&x.st!='off'&&x.st!='away').length:0,v=>box.querySelector('.lw').innerHTML=v?WARN+v:'');
  if(shut)return;const live=new Set(L.map(x=>x.u));for(const[u,R]of rows)if(!live.has(u)){R.b.remove();rows.delete(u)}
  L.forEach((x,i)=>{let R=rows.get(x.u);if(!R){rows.set(x.u,R=row());R.b.dataset.u=x.u}if(list.children[i]!==R.b)list.insertBefore(R.b,list.children[i]||null);
    const known=x.h!=null&&x.st!='off'&&x.st!='away';
    put(R,'c','pr2'+(x.st?' '+x.st:'')+(known&&x.h>0&&x.h<=LOW?' low':'')+(E.sel()===x.u?' sel':'')+(x.me?' me':'')+(x.n.length>7?' ln ln8':x.n.length>6?' ln':''),v=>R.b.className=v);
    put(R,'i',i+1,v=>R.no.textContent=v);put(R,'n',x.n,v=>R.nm.textContent=v);put(R,'l',x.ld,v=>{const o=R.l1.querySelector('.cr');if(o)o.remove();if(v)R.nm.insertAdjacentHTML('afterend',CROWN)});
    put(R,'w',known&&x.h>0&&x.h<=LOW,v=>{const h=R.pc.parentNode,o=h.querySelector('.wr');if(o)o.remove();if(v)h.insertAdjacentHTML('beforeend',WARN)/* 위험 표시는 HP바의 빈 오른쪽 끝에: 이름 줄을 차지하지 않는다 */});
    put(R,'h',known?x.h:0,v=>R.bar.style.width=v+'%');/* 상태는 HP바 안에: 거리 밖은 HP와 함께, 나머지는 HP 대신 */put(R,'p',x.st=='far'&&known?x.h+'% · '+WORD.far:WORD[x.st]||(known?x.h+'%':''),v=>R.pc.textContent=v);
    put(R,'j',CN[x.c]||'',v=>R.cl.textContent=v);
    put(R,'b',known?x.bf.slice(0,3).join():'',v=>R.bf.innerHTML=v?v.split(',').map(k=>`<i title="${BUF[k]}">${k=='speed'?SPD:E.icon(k)}</i>`).join(''):'')})}
/* 창에서 고르든 화면의 캐릭터를 누르든 같은 회복·버프 대상이 된다. 나를 고르면 나에게 쓴다 */
function pick(u){const x=members().find(q=>q.u===u);if(!x)return;const on=E.sel()!==u;if(on&&(x.st=='off'||x.st=='away')){E.toast(x.st=='off'?'접속이 끊긴 파티원이에요':'다른 지역에 있는 파티원이에요');return}
  E.sel(on?u:null);E.snd('click');hud(1);if(on&&told++<2)E.float(x.me?'나를 회복 대상으로 골랐어요':`${x.n}님을 회복 대상으로 골랐어요`)/* 금색 테두리로 보이므로 안내는 두 번까지만: 전투 화면을 가리지 않게 */}
/* 서버가 회복을 거절한 까닭 (화면과 서버가 잠깐 어긋났을 때만 온다) */
const NO={dead:'쓰러져 있어 회복할 수 없어요',far:'대상이 너무 멀어요',zone:'대상이 다른 지역에 있어요',off:'대상의 접속이 끊겼어요',party:'같은 파티가 아니에요'};
/* 회복할 수 없는 까닭. MP와 재사용 시간을 쓰기 전에 알려 준다. '' = 쓸 수 있음 */
function why(mp){const s=E.sel(),x=s&&s!==E.me()&&members().find(q=>q.u===s);if(x){if(x.st=='off')return`${x.n}님은 접속이 끊겼어요`;if(x.st=='away')return`${x.n}님은 다른 지역에 있어요`;if(x.st=='dead')return`${x.n}님은 쓰러져 있어 회복할 수 없어요`;if(x.st=='far')return`${x.n}님이 너무 멀어요`}return E.P.mp<mp?`MP가 모자라요 (${mp} 필요)`:''}
/* 폰의 오른손 쪽 단추: 닿는 거리에서 HP가 가장 낮은 파티원을 고른다. 고르기만 하고 스킬은 쓰지 않는다 */
const hurt=L=>L.filter(x=>!x.me&&!x.st&&x.h>0&&x.h<100).sort((a,b)=>a.h-b.h);let qb=null,qt=-1e9;
function quick(L){const on=L.length>1&&healer()&&document.body.classList.contains('touch');if(!on){if(qb&&!qb.hidden)qb.hidden=true;return}
  if(!qb){const c=document.getElementById('tCtl');if(!c)return;qb=document.createElement('button');qb.type='button';qb.id='bPty';qb.setAttribute('aria-label','다친 파티원 고르기');qb.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path class="c" d="M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5"/><path d="M10 6.5h4V10h3.5v4H14v3.5h-4V14H6.5v-4H10z"/></svg><span></span>';c.appendChild(qb);qb._k={k:{}};
    qb.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();const H=hurt(members());if(!H.length){E.float('다친 파티원이 없어요');return}/* 늘 가장 위험한 사람부터. 2초 안에 다시 누르면 그다음 사람 */const n=now(),i=n-qt<2000?H.findIndex(x=>x.u===E.sel()):-1,x=H[(i+1)%H.length];qt=n;if(x.u!==E.sel())pick(x.u)})}
  if(qb.hidden)qb.hidden=false;const H=hurt(L);put(qb._k,'t',H.length?H[0].h+'%':'파티원',v=>qb.lastChild.textContent=v);put(qb._k,'l',!!(H.length&&H[0].h<=LOW),v=>qb.classList.toggle('low',v))}

/* ---------- 머리 위 ---------- */
/* 화면의 실제 점에 맞춰 그려 1배에서도 가장자리가 흐리지 않다. X: 가운데, B: 막대 묶음의 아래 (월드 px) */
function geo(){const g=E.ctx(),T=g.getTransform(),k=T.a/E.zm(),w=2*Math.round(Math.max(36,Math.min(62,38*E.zm()))*k/2),pc=E.zm()>1.25;return{g,T,k,w,o:Math.max(1,Math.round(k)),hp:Math.round((pc?6:4)*k),mp:Math.round((pc?4:3)*k)}}
function bars(G,X,B,h,mp){if(G2)return bars2(G,X,B,h,mp);const{g,T,w,o}=G,H=o+G.hp+o+(mp==null?0:G.mp+o),x=Math.round(X*T.a+T.e)-w/2,y=Math.round(B*T.d+T.f)-H;
  g.save();g.setTransform(1,0,0,1,0,0);g.fillStyle='#050302';g.fillRect(x-o,y,w+2*o,H);
  const one=(yy,hh,v,c,e)=>{const f=v>0?Math.max(1,Math.round(w*Math.min(1,v))):0;g.fillStyle=e;g.fillRect(x+f,yy,w-f,hh);g.fillStyle=c;g.fillRect(x,yy,f,hh)};
  one(y+o,G.hp,h,'#e03a2c','#3a1512');if(mp!=null)one(y+2*o+G.hp,G.mp,mp,'#3f8cf0','#14233f');g.restore()}
/* 그림 개선판의 머리 위 막대: 어두운 금속 테두리와 붉은 보석. 크기마다 한 번만 그려 두고 옮겨 찍는다 */
const LQ={},SP=new Map();if(G2)for(const k of['hp','mp']){const i=LQ[k]=new Image();i.onload=()=>SP.clear();i.src='ui/hq/'+k+'-liquid.webp'}
function spr(key,w,h,draw){let c=SP.get(key);if(!c){if(SP.size>60)SP.clear();c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));draw(c.getContext('2d'));SP.set(key,c)}return c}
const grd=(g,x0,y0,x1,y1,...s)=>{const l=g.createLinearGradient(x0,y0,x1,y1);s.forEach((c,i)=>l.addColorStop(i/(s.length-1),c));return l};
function gem(kind,w,h){return spr(kind+w+'x'+h,w,h,g=>{g.fillStyle=kind=='hp'?grd(g,0,0,0,h,'#ff5d44','#dd2a1d','#a5150f'):grd(g,0,0,0,h,'#7ab9ff','#3d86f5','#2458c4');g.fillRect(0,0,w,h);
  const i=LQ[kind];if(i.naturalWidth){g.globalCompositeOperation='overlay';g.globalAlpha=.75;const s=w/420;g.drawImage(i,60,48-h/s/2,420,h/s,0,0,w,h);g.globalCompositeOperation='source-over';g.globalAlpha=1}
  g.fillStyle=grd(g,0,0,0,h,'rgba(255,240,228,.5)','rgba(255,255,255,.1)','rgba(0,0,0,0)','rgba(0,0,0,.34)');g.fillRect(0,0,w,h)})}
/* 살아 있으면 HP 칸은 화면에서 적어도 3px 보인다(보이는 폭만, 값은 그대로). o: 바깥 어두운 선, e: 금속. 칸 둘(HP, MP)은 금속 한 줄로 나눈다 */
function geo2(G,mp){const o=Math.max(1,Math.round(G.k*.45)),e=Math.max(1,Math.round(G.k*.55)),hp=Math.max(3,G.hp-(G.k<1.5?1:0)),m=mp?G.mp:0;return{o,e,hp,m,H:2*o+2*e+hp+(mp?e+m:0)}}
function bars2(G,X,B,h,mp){const{g,T,w}=G,q=geo2(G,mp!=null),{o,e,hp,m,H}=q,low=h>0&&h<=LOW/100&&mp==null,s=o+e,W=w+2*s,x=Math.round(X*T.a+T.e)-w/2,y=Math.round(B*T.d+T.f)-H;
  const f=spr('f'+[W,H,m,low],W,H,c=>{c.fillStyle='#0a0604';c.beginPath();c.roundRect(0,0,W,H,o+e);c.fill();c.fillStyle=low?grd(c,0,0,0,H,'#ffa27c','#cf5a34','#7c2c16'):grd(c,0,0,0,H,'#d8bd86','#93774e','#57432a');c.beginPath();c.roundRect(o,o,W-2*o,H-2*o,e);c.fill();
    c.fillStyle=grd(c,0,s,0,s+hp,'#120404','#36110d');c.fillRect(s,s,w,hp);if(m){c.fillStyle=grd(c,0,s+hp+e,0,s+hp+e+m,'#050a18','#132348');c.fillRect(s,s+hp+e,w,m)}});
  g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(f,x-s,y);
  const one=(yy,hh,v,k)=>{const n=v>0?Math.max(k=='hp'?Math.ceil(3*G.k):1,Math.round(w*Math.min(1,v))):0;if(!n)return;g.drawImage(gem(k,w,hh),0,0,n,hh,x,yy,n,hh);if(n<w&&n>2){g.fillStyle='rgba(255,226,206,.8)';g.fillRect(x+n-e,yy,e,hh)}};
  one(y+s,hp,h,'hp');if(m)one(y+s+hp+e,m,mp,'mp');g.restore()}
/* 막대 묶음의 높이 (월드 px) */
const barH=mp=>{const G=geo();if(G2)return geo2(G,mp).H/G.T.d;return(G.o+G.hp+G.o+(mp?G.mp+G.o:0))/G.T.d};
const fz=()=>10.5/Math.sqrt(E.zm());
function text(g,s,X,Y,c){const f=fz();g.font=`bold ${f}px "Gowun Dodum",sans-serif`;g.textAlign='center';g.lineJoin='round';g.lineWidth=f/4;g.strokeStyle='rgba(0,0,0,.85)';g.strokeText(s,X,Y);g.fillStyle=c;g.fillText(s,X,Y)}
const TW=new Map();function wid(g,s){const k=s+fz();let w=TW.get(k);if(w==null){g.font=`bold ${fz()}px "Gowun Dodum",sans-serif`;w=g.measureText(s).width;if(TW.size>300)TW.clear();TW.set(k,w)}return w}
let PL=[],ME=null;
/* 이름과 막대의 자리를 먼저 정한다. 몬스터 이름표는 여기서 돌려준 자리를 비켜 간다.
   내 막대가 가장 먼저, 다음이 파티원(겹치면 위로 비켜 늘 보임), 그 밖의 유저 이름은 겹치면 숨긴다(가리키는 사람은 보임) */
function layout(){const g=E.ctx(),z=E.zm(),gap=5/z,f=fz(),hh=E.headH(),hov=E.hover(),out=[];PL=[];ME=null;const hit=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
  if(!E.P.dead&&!E.duel()){const[X,Y]=E.isoP(),B=Y-hh-gap,H=barH(1),nm=E.name(),w=Math.max(21,nm?wid(g,nm)/2+2:0);ME={X,B,nm,ny:B-H-3/z};out.push([X-w,B-H-(nm?f+4/z:0)-1,X+w,B+1])}
  const L=[];for(const r of E.net.seen()){const[X,Y]=E.isoH(r.dx,r.dy);if(X<-90||X>E.W()+90||Y<-60||Y>E.H()+150)continue;const pt=E.net.inParty(r),pr=pt?2:r===hov||r.uid===E.osel()?1:0;L.push({r,X,Y,pt,pr})}
  /* 파티원끼리는 늘 같은 순서로 쌓고, 그 밖의 유저는 지금 보이는 이름이 먼저다: 걸으며 앞뒤가 바뀌어도 이름이 서로 자리를 뺏지 않는다 */
  L.sort((a,b)=>b.pr-a.pr||(a.pt?(a.r.uid<b.r.uid?-1:1):(b.r._sv?1:0)-(a.r._sv?1:0)||b.Y-a.Y));const T=now();
  for(const c of L){const r=c.r,B=c.Y-hh-gap,hv=c.pt?hpOf(r):null,H=hv!=null&&!E.hides(r.uid)?barH(0):0,nm=r.v.n||'모험가',w=Math.max(H?21:0,wid(g,nm)/2+2),q=[c.X-w,B-H-f-(H?3/z:0),c.X+w,B];let up=0;
    if(c.pt)for(let k=0;k<5;k++){const b=out.find(b=>hit([q[0],q[1]-up,q[2],q[3]-up],b));if(!b)break;up=q[3]-b[1]+1}
    /* 비킨 높이는 바로 올리고, 0.6초 동안 자리가 비어 있을 때만 다시 내린다 */if(c.pt){const u=r._ut||0;if(up<u-.5&&!out.some(b=>hit([q[0],q[1]-u,q[2],q[3]-u],b))){if(!r._ul)r._ul=T;if(T-r._ul<600)up=u;else r._ul=0}else r._ul=0;r._ut=up}
    const d=up-(r._u2||0);r._u2=Math.abs(d)<.3||r._u2==null?up:r._u2+Math.sign(d)*Math.min(Math.abs(d)*Math.min(1,E.dt()*10),200*E.dt());
    c.hv=hv;if(c.pt||c.pr)c.show=true;else{/* 겹치면 바로 숨기고, 0.6초 동안 비어 있을 때만 다시 보인다 */const clr=!out.some(b=>hit(q,b));if(!clr)r._cl=0;else if(!r._cl)r._cl=T;c.show=clr&&(r._sv||r._sv==null||T-r._cl>600)}r._sv=c.show;c.B=B-r._u2;c.h=H;c.nm=nm;c.ny=c.B-H-(H?3/z:0);if(c.show)out.push([q[0],q[1]-up,q[2],q[3]-up]);PL.push(c)}
  return out}
function heads(){hud();const G=geo(),g=G.g,z=E.zm(),f=fz();g.save();g.globalAlpha=1;g.globalCompositeOperation='source-over';
  for(let i=PL.length-1;i>=0;i--){const c=PL[i];if(c.h)bars(G,c.X,c.B,c.hv/100);if(c.show)text(g,c.nm,c.X,c.ny-f*.06,c.pt?'#a8f0b8':'#dfe9f2');const s=c.r.say;if(s&&s.t>0){s.t-=E.dt();E.bubble(s,c.X,c.show?c.ny-f*.95:c.B)}}
  const P=E.P;if(P.say&&P.say.t>0&&!P.dead){P.say.t-=E.dt();const[X,Y]=E.isoP();E.bubble(P.say,X,ME?ME.ny-(ME.nm?f*.95:0):Y-E.headH()-5/z)}
  if(ME){bars(G,ME.X,ME.B,P.hp/E.maxHp(),P.mp/Math.max(1,E.maxMp()));if(ME.nm)text(g,ME.nm,ME.X,ME.ny-f*.06,'#fff2cf')}g.restore()}
/* 파티원의 발밑: 땅에 놓인 황동 고리. 앞쪽이 두껍고 뒤쪽이 얇아 쿼터뷰로 눕는다. 고른 사람은 밝고 네 곳에 작은 못(이동 조이스틱과 같은 무늬), 다른 파티원은 가늘고 어둡다 */
/* 밤에는 땅이 어두워지는 만큼 다른 파티원의 고리만 조금 더 밝힌다(q 0~4). 고른 사람보다는 늘 어둡다 */
function brass(sel,z,q=0){const L=(...c)=>c.map(c=>'rgb('+[1,3,5].map(i=>Math.min(255,Math.round(parseInt(c.substr(i,2),16)*(1.08+.05*q)))).join()+')');return spr('r'+sel+q+z.toFixed(3),44*z,24*z,g=>{g.scale(z,z);g.translate(22,12);
  g.save();g.scale(1,.5);const s=g.createRadialGradient(0,0,11,0,0,20.5);s.addColorStop(0,'rgba(12,7,2,0)');s.addColorStop(.72,`rgba(12,7,2,${sel?.42:.3})`);s.addColorStop(1,'rgba(12,7,2,0)');g.fillStyle=s;g.fillRect(-22,-22,44,44);g.restore();
  const el=(a,b,y)=>g.ellipse(0,y,a,b,0,0,6.2832),A=sel?[17.8,8.8,15.8,7.25,-.45]:[16.2,8,15.25,7.25,-.25];
  g.beginPath();el(A[0],A[1],0);el(A[2],A[3],A[4]);g.lineWidth=1;g.strokeStyle='rgba(16,8,2,.8)';g.stroke();
  g.fillStyle=sel?grd(g,-14,-8,14,8,'#ffe29a','#d9a448','#94652a','#e2ae58'):grd(g,-14,-8,14,8,...L('#d0ac6c','#977442','#6c4f29','#a5814b'));g.fill('evenodd');
  if(sel){g.beginPath();el(14.5,6.6,-.45);g.lineWidth=.45;g.strokeStyle='rgba(233,196,122,.55)';g.stroke();for(const[x,y]of[[-16.8,-.2],[16.8,-.2],[0,-8.1],[0,8.1]]){const a=x?2.5:2,b=x?1.25:1.35;g.beginPath();g.moveTo(x-a,y);g.lineTo(x,y-b);g.lineTo(x+a,y);g.lineTo(x,y+b);g.closePath();g.lineWidth=.9;g.strokeStyle='#1c0f04';g.stroke();g.fillStyle='#d9a245';g.fill();g.beginPath();g.moveTo(x-a,y);g.lineTo(x,y-b);g.lineTo(x+a,y);g.closePath();g.fillStyle='#ffe7a6';g.fill()}}})}
function ring(X,Y,soft){const g=E.ctx();if(G2){const z=g.getTransform().a;g.drawImage(brass(soft?0:1,z,soft&&window.DAYNIGHT?Math.round(4*Math.max(0,Math.min(1,DAYNIGHT.k||0))):0),X-22,Y-12,44,24);return}g.save();for(const[w,c]of[[3.4,'rgba(20,12,4,.7)'],[1.7,'#f0c35a']]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.ellipse(X,Y,17,7.5,0,0,6.283);g.stroke()}g.restore()}

window.PTY2={MAX,_pl:()=>PL,nameOn:()=>!!(ME&&ME.nm),layout,heads,ring,soft:G2,hud,barH:()=>barH(1),
  init(e){E=e;watch();if(SV()){SHARED.onParty=p=>PTY2.pm(p);SHARED.onRej=v=>{const s=NO[v.r]||(/^sk:heal/.test(v.i)?v.s:'');if(s)E.float(s)};if(SHARED.party)PM=SHARED.party}hud(1)},
  /* 보내는 값: 파티가 있을 때만 HP, 들어온 때, 버프를 보낸다 */
  join(pa){if(!pa){mine=0;founder=true;PM=null;try{sessionStorage.removeItem('af-ptyj')}catch(e){}return}if(mine)return;mine=E&&founder&&pa===E.me()?1:Date.now();/* 파티를 만든 사람이 첫 번째 */try{sessionStorage.setItem('af-ptyj',mine)}catch(e){}},
  resume(pa){if(!pa)return;try{mine=+sessionStorage.getItem('af-ptyj')||0}catch(e){}if(!mine)this.join(pa)},
  send:(pa,h,beat)=>SV()?{}:pa&&E&&TRIAL?{h:sent(h),pj:mine||1,bf:buffs()}:beat?{}:{h:null,pj:null,bf:null},
  sig:(pa,h)=>pa&&E&&TRIAL&&!SV()?sent(h)+buffs():'',
  /* 받은 값: 같은 파티가 아니면 HP와 버프를 바로 버린다 */
  got(v,same){if(!same||!TRIAL||SV()){delete v.h;delete v.bf;delete v.pj}},
  /* 서버의 파티 소식 {pa, ld:파티장, m:[{u,n,c,l,h,b,s:0 정상 1 끊김 2 쓰러짐,z:층,x,y}]}. 파티가 끝나면 pa가 비어 온다 */
  pm(e){PM=e&&e.pa&&e.m&&e.m.length?e:null;if(!PM)BT.clear();hud(1)},
  /* 회복 스킬을 누른 때: 쓸 수 없으면 까닭을 알리고 참 */
  block(mp){const w=why(mp);if(w){E.float(w);E.snd('click')}return!!w},
  accepting(){founder=false;mine=0},
  room(n){if(n<MAX)return true;E.toast(`파티가 가득 찼어요 (최대 ${MAX}명)`);return false},
  /* 다른 유저와 겹쳐 서 있으면 파티원이 먼저 눌린다 */
  near(sx,sy){const z=E.zm();let b=null,bd=16;for(const r of E.net.seen()){if(!E.net.inParty(r))continue;const[X,Y]=E.isoH(r.dx,r.dy),d=Math.hypot(sx/z-X,sy/z-(Y-24));if(d<bd){bd=d;b=r}}return b},
  /* 화면의 파티원을 누름: 처음이면 회복·버프 대상으로 고르고, 이미 고른 사람이면 예전처럼 메뉴를 연다 */
  tap(r){if(!E.net.inParty(r)||E.sel()===r.uid)return false;pick(r.uid);return true}};
})();
