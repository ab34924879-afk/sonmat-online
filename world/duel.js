/* 손맛 온라인 · 여명 결투장 1대1 결투 (B-062). 주소에 ?duel=1이 있을 때만 이 파일을 읽는다.
   승패와 피해는 서버 심판 함수(functions/duel.js)가 정하고, 여기는 화면과 조작만 맡는다.
   결투하는 동안 상대는 몬스터처럼 고를 수 있는 foe 하나로 두고, 게임의 hit()이 foe를 때리면 서버로 보낸다. */
window.DUEL=(()=>{'use strict';
const RING={x:319.2,y:326.9,s:7.8,d:13.8,near:14.7};/* functions/duel.js의 RING과 같아야 함 */
const EXIT={x:327.7,y:335.5},SPOT={a:[-1.5,1.5],b:[1.5,-1.5]};
const NAMES={place:'두 사람 모두 결투장 안에 있어야 해요',busy:'지금 다른 결투가 진행 중이에요',asked:'상대가 다른 신청에 답하는 중이에요',save:'캐릭터 저장을 확인하지 못했어요. 잠시 뒤 다시 해 주세요',gone:'신청 시간이 지났어요',rate:'잠시 뒤 다시 해 주세요'};
let E=null,D=null,id=null,side=null,foe=null,on=false,keep=null,hold=false,off=0,seen=0,asked=0,askT=0,chkT=0,boxT=0,sig='',lastEv='',ask=null,pop=null,doneId='';
const S={now:null,ask:null};
const srv=()=>E.net.srv(),me=()=>E.cloud.S&&E.cloud.S.uid,now=()=>Date.now()+off;
const rel=p=>[p.x-RING.x,p.y-RING.y],inRing=p=>{const[a,b]=rel(p);return Math.abs(a)<=RING.s&&Math.abs(b)<=RING.s&&Math.abs(a+b)<=RING.d};
const near=(p,r=RING.near)=>E.lay()==0&&Math.hypot(p.x-RING.x,p.y-RING.y)<=r;
const esc=s=>String(s).replace(/[<>&"]/g,'');
const live=d=>!!(d&&d.st=='fight'&&now()<d.end+20000);
const pos=u=>u===me()?{x:E.P.x,y:E.P.y}:(r=>r&&{x:r.dx,y:r.dy})(E.net.list().find(r=>r.uid===u));

/* ---------- 서버 ---------- */
async function call(m){const t0=Date.now();try{const r=await fetch(E.url||'https://asia-southeast1-sonmat-online.cloudfunctions.net/duel',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+await E.cloud.tok()},body:JSON.stringify({data:{srv:srv(),...m}})});
    if(!r.ok)throw 0;const j=(await r.json()).result,t1=Date.now();if(j&&j.now&&t1-t0<4000)off=j.now-(t0+t1)/2;return j||{ok:false,why:'net'}}catch(e){return{ok:false,why:'net'}}}
const say=r=>E.toast(r.why=='ban'?`접속이 자주 끊겨 ${Math.max(1,Math.ceil((r.until-now())/60000))}분 뒤에 신청할 수 있어요`:NAMES[r.why]||'결투장 서버에 연결하지 못했어요');
/* 실시간 읽기: 결투장 가까이에 있을 때만 연다 */
const ES={};
function sub(key,path){const h=ES[key]={es:null,dead:false,t:0,back:1500};const put=(p,d,patch)=>{const ks=p.split('/').filter(Boolean);if(!ks.length&&!patch){S[key]=d;return}if(!S[key]||typeof S[key]!='object')S[key]={};let o=S[key];
      for(const k of patch?ks:ks.slice(0,-1)){if(!o[k]||typeof o[k]!='object')o[k]={};o=o[k]}if(patch)for(const k in d)d[k]===null?delete o[k]:o[k]=d[k];else{const k=ks[ks.length-1];d===null?delete o[k]:o[k]=d}};
  const open=async()=>{if(h.dead)return;try{h.es&&h.es.close();const tk=await E.cloud.tok();if(h.dead)return;const es=h.es=new EventSource(`${E.rtdb}/duel/${srv()}/${path}.json?auth=${encodeURIComponent(tk)}`);h.t=Date.now();
      for(const k of['put','patch'])es.addEventListener(k,e=>{h.back=1500;let j;try{j=JSON.parse(e.data)}catch(_){return}if(!j)return;put(j.path,j.data,k=='patch');change(key)});
      const again=()=>{if(h.es!==es||h.dead)return;es.close();h.es=null;clearTimeout(h.r);h.r=setTimeout(open,h.back);h.back=Math.min(15000,h.back*2)};
      es.addEventListener('cancel',again);es.addEventListener('auth_revoked',again);es.onerror=()=>{if(es.readyState==2)again()}}catch(e){h.r=setTimeout(open,h.back)}};
  h.open=open;open()}
function unsub(){for(const k in ES){const h=ES[k];h.dead=true;clearTimeout(h.r);h.es&&h.es.close();delete ES[k]}S.now=S.ask=null}

/* ---------- 신청과 수락 ---------- */
const slot=()=>E.slot();
async function request(r){if(on)return;if(!near(E.P)||!near({x:r.dx,y:r.dy})){E.toast(NAMES.place);return}if(live(S.now)){E.toast(NAMES.busy);return}if(Date.now()-asked<3000)return;asked=Date.now();
  E.toast(`${r.v.n||'모험가'}님에게 결투를 신청하는 중`);await E.flush();const j=await call({a:'ask',to:r.uid,slot:slot()});if(!j.ok){say(j);return}askT=Date.now();E.toast(`${r.v.n||'모험가'}님에게 결투를 신청했어요`);E.log(`${r.v.n||'모험가'}님에게 결투를 신청했어요. 25초 안에 답을 기다려요.`,'#ffd98a')}
function onAsk(){const a=S.ask;if(!a||a.t===seen)return;if(Math.abs(now()-a.t)>25000&&!a.no){seen=a.t;return}seen=a.t;
  if(a.no){if(askT&&Date.now()-askT<40000){askT=0;E.toast('상대가 결투를 거절했어요');E.log('상대가 결투를 거절했어요.','#c8c8c8')}return}
  if(on||E.blocked(a.u))return;ask=a;const CN={knight:'여명기사',elf:'숲그림자',mage:'별술사',squire:'견습'};E.snd('open');E.log(`${a.n}님(Lv ${a.l} ${CN[a.c]||''})이 결투를 신청했어요.`,'#ffd98a');
  pop=E.pop(`<b>결투 신청</b><small>${esc(a.n)} · Lv ${a.l|0} ${CN[a.c]||''}</small><small>져도 잃는 것은 없어요</small><div><button data-d="y">수락</button><button data-d="n">거절</button></div>`,innerWidth/2,innerHeight*.44,25000);
  pop.onclick=async e=>{const b=e.target.closest('button');if(!b)return;e.stopPropagation();pop.hidden=true;ask=null;if(b.dataset.d=='n'){call({a:'no'});return}
    E.toast('결투를 준비하는 중');await E.flush();const j=await call({a:'yes',from:a.u,slot:slot()});if(!j.ok)say(j)}}
/* /결투 : 고른 사람에게, 고르지 않았으면 결투장 안에서 가장 가까운 사람에게 */
function cmd(t){if(t!='/결투')return false;const L=E.net.list().filter(r=>near({x:r.dx,y:r.dy})&&!E.blocked(r.uid)),s=L.find(r=>r.uid===E.sel())||L.sort((a,b)=>Math.hypot(a.dx-E.P.x,a.dy-E.P.y)-Math.hypot(b.dx-E.P.x,b.dy-E.P.y))[0];
  if(!near(E.P))E.toast('결투장 안에서만 쓸 수 있어요');else if(!s)E.toast('결투장 안에 신청할 사람이 없어요');else request(s);return true}

/* ---------- 결투 ---------- */
function change(k){if(k=='ask'){onAsk();return}D=S.now;const u=me();if(!D||!D.a||!D.b||!D.a.u||!D.b.u){D=null;return}
  const s=D.a.u===u?'a':D.b.u===u?'b':null;
  if(s&&!on&&live(D)&&D.id!==doneId)begin(s);
  if(D.ev&&D.id+D.ev.s!==lastEv){const first=!lastEv;lastEv=D.id+D.ev.s;if(!first||on)show(D.ev)}
  if(D.st=='done'&&D.res&&doneId!==D.id){const mine=on&&D.id===id;if(mine||id===D.id||(box&&!box.hidden&&boxId===D.id)){doneId=D.id;result(D,mine);if(mine)finish(D)}else doneId=D.id}}
function begin(s){const P=E.P;on=true;id=D.id;side=s;keep={hp:P.hp,mp:P.mp,buffs:P.buffs};P.buffs=[];P.dot=null;const q=D[s],o=D[s=='a'?'b':'a'];P.hp=q.hp;P.mp=E.maxMp();
  if(pop)pop.hidden=true;E.stop();E.closeUI();{const e=document.getElementById('toast');if(e)e.classList.remove('on')}/* '준비하는 중' 안내가 결투 글씨와 겹치지 않게 */
  if(now()<D.t0){P.x=RING.x+SPOT[s][0];P.y=RING.y+SPOT[s][1]}
  foe={duel:1,uid:o.u,x:RING.x,y:RING.y,hx:RING.x,hy:RING.y,dead:false,hp:o.hp,type:'duel',st:'idle',fl:0,hs:0,ph:0,lay:0,aggro:true,face:1,t:{name:o.n,lv:o.l,hp:o.mx,def:0,atk:1,xp:0,gold:[0,0],h:44,spd:0}};
  E.log(`${o.n}님과의 결투! 결투장 밖으로 나가면 져요.`,'#ffd98a');E.snd('open');chkT=0}
function restore(){const P=E.P;if(keep){P.hp=Math.min(E.maxHp(),keep.hp);P.mp=Math.min(E.maxMp(),keep.mp);P.buffs=keep.buffs}keep=null;on=false;hold=false;foe=null;E.stop();E.sel(null)}
function finish(d){const lost=d.res.why=='hp'&&d.res.w!==side;restore();if(lost){E.P.x=EXIT.x;E.P.y=EXIT.y;E.P.vx=E.P.vy=0}E.save()}
function result(d,mine){const r=d.res,w=r.w&&d[r.w].n,why=r.why=='out'?'결투장 밖으로 나감':r.why=='time'?'3분 종료, 남은 HP 비율':r.why=='cut'?'접속이 끊겨 승패 없음':'';
  const t=r.why=='cut'?'무효':!r.w?'무승부':mine?(r.w===side?'승리':'패배'):`${w} 승리`;big(t,why,mine?(r.w===side?'win':r.w?'lose':''):'',3600);
  E.log(r.why=='cut'?'접속이 끊겨 결투가 무효가 됐어요.':r.w?`${w}님이 결투에서 이겼어요.${why?` (${why})`:''}`:'결투가 무승부로 끝났어요.','#ffd98a');if(mine)E.snd(r.w===side?'lvl':'open')}
/* 게임의 hit()이 foe를 때렸을 때. 배수와 주사위로 어떤 기술인지 알아낸다 */
const BYD=sp=>({9:'fire',12:'farrow',10:'thunder',30:'brain',22:'ml2',34:'md1'})[sp[0]];
function hit(m,mult,sp,key){if(!on||hold)return;const k=key||(sp?BYD(sp):({1:'atk',1.25:'chop',1.6:'dash',.9:E.P.cls=='knight'?'whirl':'multi',.7:'whirl2',.6:'rain',.3:'ed1b',1.4:'kd1',1.5:'el1'})[mult]);if(k)send({a:'hit',k})}
async function send(m){if(!on)return;const my=id,j=await call({...m,id:my});if(!on||id!==my)return;if(j.why=='far')E.float(E.P.x,E.P.y,'사거리 밖','#ddd');else if(j.why=='net')E.toast('결투장 서버 연결이 불안정해요')}
const cast=(a,k)=>{if(on)send({a,k})};
/* 서버가 정한 결과 한 번: 맞는 그림, 소리, 숫자 */
function show(v){if(now()-v.t>4000||!D[v.by])return;const b=D[v.by],o=D[v.by=='a'?'b':'a'],A=pos(b.u),T=pos(o.u);
  if(v.y=='heal'){if(A)E.float(A.x,A.y,'+'+v.d,'#9ff0a0');return}if(v.y!='hit'||!T)return;
  if(v.m){E.float(T.x,T.y,'빗나감','#dfe6ee');E.snd('miss');return}
  E.fx(T,A||T,v,b.c);if(o.u===me())E.snd('hurt',{fem:E.P.gender=='f',heavy:v.d>=E.maxHp()*.12,cls:E.P.cls});/* 내가 맞으면 사냥할 때와 같은 피격 목소리 */E.float(T.x,T.y,'-'+v.d,v.c?'#ffd23f':o.u===me()?'#ff8a7a':'#ffffff')}

/* ---------- 매 프레임 ---------- */
let subT=0;
function tick(dt){if(!E||!E.cloud.S||E.net.down)return;const P=E.P,t=Date.now();
  if((subT-=dt)<=0){subT=.5;const c=near(P,16);if(c&&!ES.now){sub('now','now');sub('ask','ask/'+me())}else if(!c&&!on&&ES.now&&!near(P,21)){unsub();D=null}for(const k in ES)if(t-ES[k].t>50*60e3)ES[k].open()}
  if(on){
    if(!D||D.id!==id||now()>D.end+20000){big('무효','결투장 서버와 연결이 끊김','',3000);doneId=id;restore();E.save();hud();return}
    const q=D[side],o=D[side=='a'?'b':'a'],r=E.net.list().find(r=>r.uid===o.u);
    P.hp=Math.max(1,Math.min(E.maxHp(),q.hp/q.mx*E.maxHp()));foe.hp=o.hp;if(r){foe.x=r.dx;foe.y=r.dy}
    hold=now()<D.t0||!!(q.stn&&now()<q.stn);if(hold){P.mv=null;P.pend=null;E.freeze()}
    if(now()<D.t0&&!r)hold=true;E.sel(o.u);E.aim(foe);
    const out=now()>=D.t0&&(!inRing(P)||E.lay()!=0||r&&!inRing(foe)),gap=out||!r||now()>=D.end?1000:4000;if(D.st=='fight'&&t-chkT>gap){chkT=t;send({a:'check'})}
  }
  hud()}

/* ---------- 화면 ---------- */
let box=null,boxId='',cen=null,cenT=0,cnt='';
const css=`#duelHud{position:fixed;z-index:12;left:50%;top:env(safe-area-inset-top);transform:translateX(-50%);display:grid;grid-template-columns:1fr auto 1fr;gap:0 12px;align-items:baseline;width:min(360px,44vw);padding:3px 0 0;color:#fff3d6;font:13px/1.15 'Gowun Dodum',sans-serif;pointer-events:none}
#duelHud[hidden],#duelBig[hidden]{display:none}#duelHud b,#duelHud em,#duelHud small{-webkit-text-stroke:3px #140d06;paint-order:stroke fill;font-style:normal;white-space:nowrap}#duelHud b{font-weight:700;overflow:hidden;text-overflow:ellipsis;padding:0 2px;text-align:right}#duelHud b:nth-of-type(2){text-align:left}#duelHud em{font-weight:700;font-size:15px;color:#ffd98a;min-width:34px;text-align:center}
#duelHud small{grid-column:2;text-align:center;font-size:11px;color:#ffe9bd}
#duelBig{position:fixed;z-index:13;left:0;right:0;top:44px;line-height:1.1;text-align:center;pointer-events:none;color:#ffe2a0;font:700 34px/1.1 'Gowun Batang',serif;-webkit-text-stroke:4px #1a1008;paint-order:stroke fill}#duelBig small{display:block;font:700 14px/1.2 'Gowun Dodum',sans-serif;-webkit-text-stroke:3px #1a1008;paint-order:stroke fill;color:#f4ead2}#duelBig.lose{color:#c3cad4}#duelBig.warn{color:#ff9a7a;font-size:22px}
@media (max-height:480px){#duelHud{font-size:11px;width:min(280px,34vw)}#duelHud em{font-size:13px}#duelHud small{font-size:10px}#duelBig{font-size:24px;top:calc(32px + env(safe-area-inset-top))}#duelBig small{font-size:12px}#duelBig.warn{font-size:17px}}`;
function dom(){if(box)return;const s=document.createElement('style');s.textContent=css;document.head.append(s);box=document.createElement('div');box.id='duelHud';box.hidden=true;box.innerHTML='<b></b><em></em><b></b><small></small>';cen=document.createElement('div');cen.id='duelBig';cen.hidden=true;document.body.append(box,cen)}
function big(t,sub,cls,ms){dom();cen.className=cls||'';cen.textContent=t;if(sub){const s=document.createElement('small');s.textContent=sub;cen.append(s)}cen.hidden=false;clearTimeout(cenT);cenT=setTimeout(()=>{cen.hidden=true;cnt=''},ms)}
/* 이름, 남은 시간, '결투' 글씨만. 서로의 HP는 보여 주지 않는다 (운영자 요청) */
function hud(){const show=D&&(live(D)&&D.st=='fight'||D.st=='done'&&D.res&&now()-D.res.t<3500)&&near(E.P,16);if(!show){if(box&&!box.hidden)box.hidden=true;sig='';return}dom();boxId=D.id;
  const n=now(),left=Math.max(0,Math.ceil((D.end-Math.max(n,D.t0))/1000)),gone=D.a.off||D.b.off,s=[left,D.st,!!gone].join();
  if(s!==sig){sig=s;box.hidden=false;const[x,y]=box.querySelectorAll('b');x.textContent=D.a.n+' Lv '+D.a.l;y.textContent=D.b.n+' Lv '+D.b.l;
    box.querySelector('em').textContent=D.st=='done'?'끝':Math.floor(left/60)+':'+String(left%60).padStart(2,'0');box.querySelector('small').textContent=gone?'재접속 대기':'결투'}
  if(D.st!='fight')return;const c=Math.ceil((D.t0-n)/1000);
  if(c>0){const k=c>3?'준비':String(c);if(k!==cnt){cnt=k;big(k,'','',1400);if(c<=3)E.snd('click')}}
  else if(n-D.t0<900&&cnt!='go'){cnt='go';big('시작!','','',800)}
  else if(on){const[a,b]=rel(E.P);if(Math.abs(a+b)>RING.d-1.4&&inRing(E.P)){if(cnt!='warn'){cnt='warn';big('더 나가면 패배예요','','warn',900)}}else if(gone&&cnt!='gone'){cnt='gone';big('상대 접속이 끊겼어요','10초 안에 돌아오지 않으면 무효','warn',2500)}else if(!gone&&cnt=='gone')cnt=''}}
return{RING,init(api){E=api},tick,hit,cast,cmd,request,get on(){return on},get hold(){return on&&hold},/* 결투 중인 두 사람의 HP는 아무 화면에도 그리지 않는다 */hides:u=>!!D&&live(D)&&(D.a.u===u||D.b.u===u),get foes(){return foe?[foe]:[]},get keep(){return keep},
  can:r=>!!E&&!on&&!!E.cloud.S&&near(E.P)&&near({x:r.dx,y:r.dy}),busy(){if(on)E.toast('결투 중에는 쓸 수 없어요');return on},get dbg(){return{D,S,off,side,id,es:Object.keys(ES).map(k=>[k,ES[k].es&&ES[k].es.readyState,ES[k].back,ES[k].t])}}}})();
