/* 손맛 온라인 · 몬스터 공유 (world/shared.js, B-102 시험판. 기본 꺼짐. 설계: docs/shared-world.md)
   켜기: ?srv=ws://주소:포트 (또는 ?srv=1: 이 페이지와 같은 컴퓨터의 8787). 시험용 주소(localhost, 집 안 공유기 주소)에서 연 게임에서만 켜진다: 정식 주소에서는 무엇을 적어도 켜지지 않는다.
   켜면 몬스터의 생성, 이동, 공격, HP, 죽음, 드롭, 경험치를 모두 서버(server/)가 정한다. 이 파일은
     1 서버가 말한 상태를 조금(약 0.1초) 늦게, 두 상태 사이를 이어서 부드럽게 보여 주고
     2 내가 가려는 자리와 내가 누구를 무슨 스킬로 쳤는지만 서버에 말한다.
   몬스터의 m.sid 가 서버의 고유 번호다. 끄면 이 파일의 코드는 불리지 않는다. */
(function(){'use strict';
/* ?srvtok=세션: 로그인한 계정의, 서버가 가진 캐릭터로 들어간다 (server/auth.js). 주소창에는 남기지 않는다 */
const t0=(/[?&]srvtok=([\w.-]+)/.exec(location.search)||[])[1];if(t0){try{sessionStorage.setItem('sonmat-srv-tok',t0);const u=new URL(location.href);u.searchParams.delete('srvtok');history.replaceState(null,'',u)}catch(e){}}const TOK=t0||sessionStorage.getItem('sonmat-srv-tok');
const q0=(/[?&]srv=([^&#]+)/.exec(location.search)||[])[1],HOME=/^(localhost|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(location.hostname);
const X=window.SHARED={on:!!(q0&&HOME),hold:false,uid:'',rtt:0,stat:{snap:0,bytes:0,held:0,fix:0,cut:0,dupAward:0}};if(!X.on){/* 공유를 켜 달라고 했는데 켤 수 없는 주소다: 혼자 하는 화면을 공유로 알지 않게 알린다 */if(q0)addEventListener('load',()=>{const b=document.createElement('div');b.id='srvOff';b.style.cssText='position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:9999;padding:9px 16px;border-radius:8px;background:#7a1f14;color:#fff;font:700 15px sans-serif;text-align:center';b.textContent='몬스터 공유가 꺼져 있어요. 이 주소에서는 혼자 하는 화면입니다. 기록 화면에 나온 주소로 다시 열어 주세요';document.body.appendChild(b)});return}
let url=decodeURIComponent(q0);if(!/^wss?:\/\//.test(url))url='ws://'+location.hostname+':8787';
if(window.SPACE&&!SPACE.on){SPACE.on=true;SPACE.mode='e12'}
const hyp=Math.hypot,TAU=Math.PI*2,now=()=>performance.now(),VER=1;
let G=null,ws=null,up=false,types=[],dtS=1000/30,me=0,ep='',seq=0,inSeq=0,fix=0,kn=0,back=500,tryT=0,heard=0;
const M=new Map(),H=new Map(),DR=new Map(),Q=[],AW=[],HITQ=[];/* 번호로 찾는 몬스터, 유저, 물건, 때가 되면 보여 줄 일, 받을 상, 묶어서 보낼 공격 */
/* ---------- 서버 시계 ----------
   서버의 틱마다 시각이 있다. 가장 빨리 온 꾸러미로 두 시계의 차이를 재고, 늦게 오는 만큼(흔들림) 더 뒤를 보여 준다 */
let born=0,off=null,offT=0,jit=0,D=110,tk=0,prevT=0;let aliveT=0,stallT=0,stale=0;/* aliveT: 마지막 장면의 때, stallT: 화면이 멈췄다 풀린 때 */const srvT=()=>now()-off-D;
function clock(t){const n=now(),o=n-t;if(off==null||Math.abs(o-off)>3000){off=o;jit=0}else if(o<off)off=o;else off+=Math.min(o-off,(n-offT)*.002);offT=n;/* 내 화면이 멈춘 동안 와서 쌓여 있던 꾸러미의 늦음은 통신의 흔들림이 아니다: 그것으로 표시를 늦추면 멈춤이 풀린 뒤에도 십여 초 동안 다른 유저보다 옛 자리를 그린다 (시험 2) */if(n-aliveT>50)stallT=n;if(t+off<stallT){stale++;return}const late=o-off;jit=Math.max(late,jit*.994);const w=Math.max(95,Math.min(700,80+jit*1.05));D+=(w-D)*(w>D?.25:.02)}
let hold=null;const send=o=>{if(hold){hold.push(o);return}if(up&&ws.readyState===1)ws.send(typeof o==='string'?o:JSON.stringify(o))};
/* ---------- 연결 ---------- */
function banner(t){let b=document.getElementById('srvBan');if(!t){if(b)b.hidden=true;return}if(!b){b=document.createElement('div');b.id='srvBan';b.style.cssText='position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:60;padding:7px 14px;border-radius:8px;background:rgba(20,14,8,.92);border:1px solid #a8823c;color:#ffe9b8;font:700 14px sans-serif;pointer-events:none';document.body.appendChild(b)}b.textContent=t;b.hidden=false}
let sig='';const char=()=>{const P=G.P;return{lv:P.lv,cls:P.cls,clsLv:P.clsLv||0,learn:P.learn||[],hpA:P.hpA||[],buffs:(P.buffs||[]).filter(b=>b.kind!=='curse'&&b.t>0).map(b=>({kind:b.kind,mul:b.mul,t:Math.round(b.t)})),eq:Object.fromEntries(Object.entries(G.INV.eq).filter(([k,v])=>v)),x:P.x,y:P.y,lay:G.lay,dead:!!P.dead,voy:!!(P.voy||P.raft)}};
const csig=c=>JSON.stringify([c.lv,c.cls,c.clsLv,c.learn,c.hpA,c.eq,c.buffs.map(b=>[b.kind,b.mul])]);
function open(){if(ws||!G.started)return;clearTimeout(tryT);X.uid=G.uid()||sessionStorage.getItem('sonmat-srv-uid')||('t'+Math.random().toString(36).slice(2,12));sessionStorage.setItem('sonmat-srv-uid',X.uid);const w=ws=new WebSocket(url);w.binaryType='arraybuffer';heard=now();
  w.onopen=()=>{const c=char();sig=csig(c);w.send(JSON.stringify(TOK?{t:'hello',ver:VER,tok:TOK,slot:0,make:born?{nm:G.P.nm,g:G.P.gender}:undefined,c:{dead:!!G.P.dead},v:look}:{t:'hello',ver:VER,uid:X.uid,c,v:look}))};
  w.onmessage=e=>{if(w!==ws)return;heard=now();if(typeof e.data==='string'){X.stat.bytes+=e.data.length;let j;try{j=JSON.parse(e.data)}catch(er){return}if(j.k==='hi')hi(j);else if(j.k==='e'){for(const v of j.e)try{event(v,j.t)}catch(er){console.error('srv',v.k,er)}}}else{X.stat.bytes+=e.data.byteLength;snap(new DataView(e.data))}};
  w.onclose=e=>{if(w!==ws)return;lost();if(e.code===4005&&!born){/* 아직 캐릭터가 없다: 이름과 성별만 보내고 서버가 레벨 1로 만든다 */born=1;clearTimeout(tryT);tryT=setTimeout(open,50);return}if(e.code===4006){clearTimeout(tryT);tryT=-1;banner(e.reason||'이 이름은 쓸 수 없어요');return}if(e.code===4003||e.code===4005){clearTimeout(tryT);tryT=-1;banner(e.code===4003?'다른 기기에서 로그인했거나 로그인이 끝났어요. 다시 로그인해 주세요':'이 계정에 캐릭터가 없어요')}if(e.code===4009){/* 같은 계정이 다른 창에서 들어왔다: 서로 밀어내지 않게 이쪽은 멈춘다 */clearTimeout(tryT);tryT=-1;banner('다른 창에서 접속해서 이 창은 멈췄어요. 새로고침하면 이 창에서 이어 할 수 있어요')}};w.onerror=()=>{}}
function lost(){if(ws){const w=ws;ws=null;try{w.close()}catch(e){}}if(up)X.stat.cut++;up=false;X.hold=true;banner('서버와 다시 연결하는 중');clearTimeout(tryT);tryT=setTimeout(open,back);back=Math.min(5000,back*1.7)}
function hi(j){X.own=!!j.own;if(j.grow){X.loss=j.grow.loss;j.grow.need.forEach((v,i)=>{G.XPN[i]=v})}/* 성장 시험값: 필요 경험치와 잃는 비율도 서버가 알려 준 것을 쓴다 */if(j.uid)X.uid=j.uid;if(j.me){me0={};pend=[];castN=0;V.h=0;V.m=0;V.z=null;V.f=1;mine(j.me,true)}types=j.types;dtS=j.dt*1000;me=j.id;for(const q of TR.values())setTimeout(()=>send(q.m),0);if(ep!==j.ep){ep=j.ep;aid=+localStorage.getItem(akey())||0}seq=Math.max(seq,j.s);fix=j.i;kn=j.kn;off=null;clear();up=true;back=500;X.hold=false;banner('');X.test=j.test;if(hyp(j.x-G.P.x,j.y-G.P.y)>.05||j.l!==G.lay)G.warp(j.x,j.y,j.l);lay=G.lay;lx=G.P.x;ly=G.P.y;sx=NaN}
function clear(){for(const m of M.values())m.gone=1;for(let i=G.mobs.length-1;i>=0;i--)if(G.mobs[i].net)G.mobs.splice(i,1);for(let i=G.drops.length-1;i>=0;i--)if(G.drops[i].net)G.drops.splice(i,1);M.clear();DR.clear();for(const u of H.values())G.NET.gone(u.uid);H.clear();Q.length=0;G.eproj.length=0;G.TELE.length=0;if(G.target&&G.target.net)G.target=null;G.stop()}
/* ---------- 받은 상태 ---------- */
function mk(id,ti,life,hx,hy,mx){const type=types[ti],t0=G.MT[type],t=t0.hp===mx?t0:Object.assign({},t0,{hp:mx});return{net:true,sid:id,life,type,t,x:0,y:0,hx,hy,hp:t.hp,st:'idle',wt:9,tx:0,ty:0,cd:9,fl:0,dead:false,die:0,resp:1e9,face:1,ph:Math.random()*6,aggro:false,lunge:0,lay:G.lay,b:[],na:0,hpT:0,bossUp:true}}
function rm(id){const m=M.get(id);if(!m)return;M.delete(id);if(m.dead&&m.die>0){m.gone=1;return}const i=G.mobs.indexOf(m);if(i>=0)G.mobs.splice(i,1);if(G.target===m){G.target=null;G.stop()}}
function snap(v){let p=3;if(v.getUint8(2)!==G.lay)return;/* 내가 방금 떠난 층의 것 */if(v.getUint8(1))clear();const T=v.getUint32(p,true);p+=6;const t=T*dtS;X.stat.snap++;prevT=tk*dtS;tk=T;clock(t);X.sx=v.getFloat32(p,true);X.sy=v.getFloat32(p+4,true);p+=8;const n=v.getUint16(p,true),g=v.getUint16(p+2,true);p+=4;
  for(let i=0;i<n;i++){const id=v.getUint16(p,true),f=v.getUint8(p+2),x=v.getUint16(p+3,true)/96,y=v.getUint16(p+5,true)/96,a=v.getUint8(p+7)/256*TAU,hp=v.getUint16(p+8,true);p+=10;let m=M.get(id);if(f&1){const ti=v.getUint8(p),lf=v.getUint8(p+1),hx=v.getUint16(p+2,true)/96,hy=v.getUint16(p+4,true)/96,mx=v.getUint16(p+6,true);p+=8;if(m&&m.life!==lf){rm(id);m=null}if(!m){m=mk(id,ti,lf,hx,hy,mx);m.x=x;m.y=y;m.na=a;M.set(id,m);G.mobs.push(m);mark('new',m,T,hp)}}const z=f&16?v.getUint8(p++):0;if(!m)continue;
    const b=m.b,l=b[b.length-1];if(l&&l[0]<prevT-1)b.push([prevT,l[1],l[2],l[3],l[4]]);b.push([t,x,y,a,z]);if(b.length>40)b.shift();
    if(T>=m.hpT){if(hp<m.hp-.5&&!m.dead)m.fl=.12;if(hp!==m.hp&&!m.dead)mark('hp',m,T,hp);m.hp=hp;m.hpT=T}if(m.f&128&&!(f&128))m.akE=t;/* 공격 동작이 끝난 때. 그 때를 그릴 차례에 자세를 푼다 */m.f=f;if(f&8&&!m.dead)die(m,0)}
  for(let i=0;i<g;i++,p+=2)rm(v.getUint16(p,true));const N=v.byteLength,nh=v.getUint8(N-2),ng=v.getUint8(N-1);
  for(let i=0;i<nh;i++,p+=8){const id=v.getUint16(p,true),u=H.get(id)||(H.set(id,{id,uid:'',b:Object.assign([],{leap:2.2})}),H.get(id)),b=u.b,l=b[b.length-1];if(l&&l[0]<prevT-1)b.push([prevT,l[1],l[2]]);b.push([t,v.getUint16(p+2,true)/96,v.getUint16(p+4,true)/96]);if(b.length>40)b.shift();u.d=v.getUint8(p+6)/256*TAU;u.fl=v.getUint8(p+7)}
  for(let i=0;i<ng;i++,p+=2){const id=v.getUint16(p,true),u=H.get(id);if(u){H.delete(id);if(u.uid)G.NET.gone(u.uid)}}}
/* 두 상태 사이의 자리. 다음 상태가 늦으면 가던 쪽으로 잠깐만 더 간다 */
function at(b,t){while(b.length>2&&b[1][0]<=t)b.shift();const A=b[0],B=b[1];if(!B||t<=A[0]||b.leap&&t<B[0]&&hyp(B[1]-A[1],B[2]-A[2])>b.leap/* 순간이동은 미끄러지지 않고 그 자리에 나타난다 */)return[A[1],A[2],A[3],A[4]];const u=Math.min(1,(t-A[0])/(B[0]-A[0]||1));let e=(B[3]||0)-(A[3]||0);while(e>Math.PI)e-=TAU;while(e<-Math.PI)e+=TAU;/* 몸을 반대로 돌린 것: 사이의 옆모습을 지나가지 않는다. 몸이 길어서 자리도 함께 바뀌므로 자리도 앞 상태나 뒤 상태 그대로 */if(e>1.6||e<-1.6)return u<.5?[A[1],A[2],A[3],A[4]]:[B[1],B[2],B[3],B[4]];return[A[1]+(B[1]-A[1])*u,A[2]+(B[2]-A[2])*u,(A[3]||0)+e*u,(A[4]||0)+((B[4]||0)-(A[4]||0))*u]}
const byU=new Map();X.at=uid=>{const u=byU.get(uid);if(!u||!u.b.length||off==null)return null;return at(u.b,srvT())};
/* 파티에 누가 들어오고 나갔나: 서버의 명단이 바뀐 때만 알린다. 새로고침해도 다시 알리지 않게 명단을 이 창에 적어 둔다 */
const CK='sonmat-srv-crew';let quit=false;function crew(e){let o=null;try{o=JSON.parse(sessionStorage.getItem(CK))}catch(er){}const L=Object.fromEntries(e.m.filter(p=>p.u!==X.uid).map(p=>[p.u,p.n||'모험가'])),say=(n,w,c)=>G.log(`${n}님이 파티${w}`,c),same=o&&(o.pa===e.pa||!e.pa);
  if(same){if(!quit)for(const u in o.L)if(!L[u])say(o.L[u],'를 떠났어요.','#c8c8c8');for(const u in L)if(!o.L[u])say(L[u],'에 들어왔어요.','#9ff0b0')}else if(e.pa&&e.ld===X.uid)for(const u in L)say(L[u],'에 들어왔어요.','#9ff0b0');quit=false;try{if(e.pa)sessionStorage.setItem(CK,JSON.stringify({pa:e.pa,L}));else sessionStorage.removeItem(CK)}catch(er){}}
/* ---------- 시험용 기록: 서버의 몇 번째 틱의 일을 언제 받아서 언제 처음 그렸나 ----------
   때는 모두 서버 시각의 ms (가장 빨리 온 꾸러미 기준)라서 기기의 시계가 달라도 견줄 수 있다. X.trace를 켠 때만 적는다 */
const TRC=[],SEEN=[];function mark(k,m,T,hp){if(X.trace&&off!=null&&TRC.length<600){const e={k,m:m?m.sid:0,l:m?m.life:0,ty:m?m.type:'',T,hp,r:Math.round(now()-off),s:0,p:0};TRC.push(e);SEEN.push(e);return e}}
/* s: 받은 것이 들어간 첫 장면, p: 그 몬스터의 그림이 준비된 첫 장면 */function marked(n){for(let i=SEEN.length-1;i>=0;i--){const e=SEEN[i];if(!e.s)e.s=Math.round(n-off);if(e.k!=='new'||!window.MOBART||!MOBART.known(e.ty)||MOBART.ready(e.ty)||n-off-e.r>20000){e.p=Math.round(n-off);SEEN.splice(i,1)}}}
/* 지금이 서버 시각으로 몇 ms인가 (기록용) */X.clk=()=>off==null?0:Math.round(now()-off);
X.drain=()=>{const L=TRC.filter(e=>e.p);for(const e of L)TRC.splice(TRC.indexOf(e),1);return L.map(e=>{const row=[e.k,e.m,e.l,e.T,e.hp,e.r,e.s,e.p];if(e.observed)row.push(e.observed);return row})};
/* ---------- 받은 일 ---------- */
const LATER=new Set(['act','atk','tele','proj','pend','hurt','dodge','dot','curse','enr']);
function event(e,T){if(LATER.has(e.k)){Q.push([T*dtS,e]);return}now1(e,T)}
function now1(e,T){const P=G.P;switch(e.k){
  case'hr':{const m=M.get(e.m),s=SENT.get(e.s);SENT.delete(e.s);if(!m||m.life!==e.l&&e.w!==9)return;if(e.w===9||e.w===3)return;m.hpT=T;if(e.hp!=null){if(e.hp!==m.hp&&!m.dead)mark('hp',m,T,e.hp);m.hp=e.hp}if(m.dead||P.dead)return;res={w:e.w?1:0,c:!!e.c};try{G.hit(m,s?s[1]:1,s?s[2]:undefined,s?s[3]:undefined)}finally{res=null}m.hp=e.hp;if(!X.own&&s&&s[1]===1.4&&!s[2]&&e.d>0)G.healSelf(Math.max(1,Math.round(e.d*.2)));return}
  case'die':{const m=M.get(e.m);if(m&&m.life===e.l&&!m.dead){m.b.length=0;m.b.push([0,m.x,m.y,m.na,0]);m.hpT=T;die(m,e.u)}return}
  case'mark':{const t=(G.MT[e.b]||{}).name||'우두머리',mine=e.u===me,s=mine?`${t}의 증표를 얻었습니다. (${e.n}개)`:`${t}의 증표는 ${e.nm}님의 차례였습니다.`;G.log(s,mine?'#ffd23f':'#c8b8a0');if(mine)G.toast(s,true);return}
  case'award':if(!e.a.d)mark('award',{sid:e.a.m,life:e.a.l&255,type:e.a.nm},T,e.a.x);if(e.a.s)shown1(e.a);else{AW.push(e.a);awards()}return;
  case'me':mine(e.v);return;
  /* 서버가 배에 태우지 않았다: 내려서 표와 금화를 서버의 것으로 */
  case'novoy':P.voy=null;P.raft=null;mine({gold:me0.gold,cons:me0.cons});G.toast(e.s);return;
  case'tr':{const q=TR.get(e.n);if(q){TR.delete(e.n);q.r(e.v)}return}
  case'tq':{const q=TQ.get(e.n);if(q){TQ.delete(e.n);q(e.v)}return}
  case'slow':G.toast('서버가 저장하는 중이에요. 잠시만 기다려 주세요');return;
  case'tp':G.teleport(e.x,e.y,e.l);return;
  /* 3단계: HP, MP, 버프는 서버의 것 */
  case'vit':if(e.h>0)V.z=null;else if((V.h>0||V.f)&&!P.dead)V.z=T*dtS;V.f=0;V.h=e.h;V.m=e.m;while(pend.length&&pend[0][0]<=e.n)pend.shift();return;
  case'bf':P.buffs=e.b.map(b=>({kind:b[0],mul:b[1],t:b[2]})).concat(P.buffs.filter(b=>b.kind==='curse'));return;
  case'heal':if(e.v>0)G.float(P.x,P.y,'+'+e.v,'#9ff0a0');return;
  case'drank':G.SND.play('potion',{ns:'sip',r8:'sip'});if(e.i==='anti')P.dot=null;return;case'say':G.toast(e.s);return;
  /* 기사 보완의 글자 (서버가 셈했다) */case'kn5':G.float(e.x,e.y,e.w==='block'?'막기!':'강타!',e.w==='block'?'#bfe2ff':'#ffd98a');return;
  case'drop':{const d=e.d;if(d.l!==G.lay||DR.has(d.id))return;const o={net:true,id:d.id,x:d.x,y:d.y,k:d.k,n:d.n,t:d.t,lay:G.lay,mine:d.u,until:now()+d.o*1000};if(d.g!=null)o.g=d.g;if(d.it)o.it=d.it;if(d.rr)o.rr=d.rr;DR.set(d.id,o);G.drops.push(o);if(d.u&&d.t<.5&&d.k==='item'&&d.rr)G.SND.play('dropRare');return}
  case'dgone':for(const i of e.d){const o=DR.get(i);if(o){DR.delete(i);const k=G.drops.indexOf(o);if(k>=0)G.drops.splice(k,1)}}return;
  case'who':{const u=H.get(e.h);if(!u)return;u.uid=e.u;byU.set(e.u,u);const b=u.b[u.b.length-1];G.NET.upd(e.u,Object.assign({},e.v,{x:b[1],y:b[2],fx:0,fy:1,t:Date.now(),mt:undefined,pit:undefined}));return}
  case'pr':G.NET.upd(e.u,e.v);return;
  /* 파티원의 HP는 파티원에게만 온다. X.party: 새 파티 창이 읽는 명단 {pa,ld,m,t} */
  case'pm':X.party=e.m.length?{pa:e.pa,ld:e.ld,m:e.m,t:now()}:null;for(const p of e.m)if(byU.has(p.u))G.NET.upd(p.u,{h:p.h});crew(e);if(X.onParty)X.onParty(X.party);return;
  case'rej':if(X.onRej)X.onRej(e);else if(e.r)G.toast(e.s);return;
  case'pos':fix=e.i;X.stat.fix++;if(e.l!==G.lay||hyp(e.x-P.x,e.y-P.y)>1.5){G.warp(e.x,e.y,e.l);lay=G.lay;ease=null}else ease=[e.x-P.x,e.y-P.y,e.x,e.y];lx=P.x;ly=P.y;return;
  case'kn':kn=e.i&65535;G.raw(e.dx,e.dy);lx=P.x;ly=P.y;return;
  case'pty':G.NET.setPty(e.pa);if(look.pa!=null)look.pa=e.pa;if(e.why)G.toast(e.why);return;
  case'pong':X.rtt=now()-e.c;return}}
function show(e){const P=G.P,m=M.get(e.m);switch(e.k){
  /* 넷째 자리는 '빗나가지 않음'이고 서버가 정한 피해는 다섯째다. 한 칸 밀리면 화면이 피해를 따로 셈해 HP와 쓰러짐이 서버와 달라진다 */case'hurt':if(P.dead||P.voy)return;if(X.own)P.hp=e.h+e.d;G.hurt(m||{x:null,t:{lv:1,atk:1},type:''},1,0,0,e.d);return;
  case'dodge':if(!P.dead&&!P.voy)G.dodge();return;
  case'dot':P.dot={t:e.t,acc:0,dps:e.dps,m:m||{}};return;case'curse':G.addBuff('curse',e.mul,e.t);G.float(P.x,P.y,'저주: 느려짐','#b89cff','sm');return;
  case'pend':{const i=G.eproj.findIndex(q=>q.id===e.id);if(i>=0)G.eproj.splice(i,1);return}
  case'proj':if(m)G.eproj.push({id:e.id,m,k:e.s,x:e.x,y:e.y,t:0,u:e.u,fx:e.fx,fy:e.fy,vx:e.fx||0,vy:e.fy||0});return}
  if(!m||m.dead)return;switch(e.k){
  case'atk':m.ak=1;if(m.akE<=shown)m.akE=null;m.am=e.a;m.lunge=e.a===0?1:e.a===1?.5:.2;if(e.r){m.shot=.4;G.SND.play(m.t.bolt?'zap':'bow',{mob:m})}else{if(window.MATK&&MATK.atk)G.SND.play('mobA',{mob:m});if(m.t.boss&&hyp(P.x-m.x,P.y-m.y)<9)G.shake=.14}return;
  case'act':m.act={k:e.s,t:0,sx:e.x0,sy:e.y0,tx:e.x,ty:e.y,dx:e.dx,dy:e.dy,len:e.len,wind:e.wind,air:e.air||0,fly:e.s==='rock'?.55:0,r:e.r,lg:e.lg};m.ak=1;m.am=e.s==='slam'||e.s==='nova'||e.s==='leap'||e.s==='rock'?1:2;return;
  case'tele':G.TELE.push({m,k:e.s,x:e.x,y:e.y,x1:e.x1,y1:e.y1,r:e.r,w:e.w,t:0,dur:e.dur,follow:!!e.f,col:e.col});return;
  case'enr':G.float(m.x,m.y,'분노!','#ff5040',true);G.ring(m.x,m.y,2,'#ff6040',24);return}}
function die(m,u){const P=G.P;const sample=mark('die',m,m.hpT||tk,0);m.dead=true;m.hp=0;m.act=null;m.jz=0;m.die=.6;m.dk=window.FEEL2&&FEEL2.d?FEEL2.fall(G.mobH(m),m.t.boss):1;if(window.HITFEEL)HITFEEL.die(m,G.iso);for(let i=G.TELE.length-1;i>=0;i--)if(G.TELE[i].m===m)G.TELE.splice(i,1);
  G.SND.play('die',{type:m.type,h:G.mobH(m),dx:m.x-P.x,dy:m.y-P.y,slime:m.type==='slime'||m.type==='bslime',big:!!m.t.boss||m.t.h>60});const selected=sample&&G.target===m;if(G.target===m)G.target=null;if(sample)sample.observed=[+(m.hp===0),+(m.dead===true),+selected,+(G.target===null)];if(u===me&&window.TUT)try{TUT.ev('kill',m)}catch(e){}if(m.t.boss)G.toast(m.t.name+'을(를) 쓰러뜨렸다!',true)}
/* ---------- 상: 번호가 있어서 다시 받아도 한 번만 들어간다 ---------- */
/* 서버가 가진 캐릭터: 받은 그대로 보여 준다. 기기에서 바꿔도 0.4초 안에 서버의 것으로 돌아온다 */
let me0={};const FLD=['lv','xp','cls','clsLv','gold','gender','nm','grad'];
function mine(v,first){Object.assign(me0,v);const P=G.P,l0=P.lv;for(const k of FLD)if(k in v)P[k]=v[k];for(const k of['hpA','learn'])if(v[k])P[k]=v[k].slice();if(v.bag)G.INV.bag=v.bag.slice();if(v.store)P.store=v.store.slice();if(v.sc)P.sc=Object.assign({},v.sc);if(v.bank!=null)P.bank=v.bank;if(v.bmk&&window.BOSSMARK)P.bmk=BOSSMARK.read(v.bmk);for(const[a,b]of[['bid','bag'],['sid','store'],['eid','eq'],['lk','lock']])if(v[a])X.ids[b]=v[a];if(v.eq){for(const k in G.INV.eq)G.INV.eq[k]=null;Object.assign(G.INV.eq,v.eq)}if(v.cons)for(const k in G.CONS){const n=(v.cons[k]||0)-G.CONS[k].get();if(n)G.CONS[k].add(n)}
  if(first)P.hpP=[];else if(P.lv>l0){G.SND.play('lvlUp');G.lvFx();G.log(`레벨 ${P.lv}! 최대 체력 ${G.maxHp()}`,'#ffd23f')}P.hp=Math.min(P.hp,G.maxHp());sel0=mineSig();G.refresh()}
let sel0='';const mineSig=()=>JSON.stringify([FLD.map(k=>G.P[k]),G.P.hpA,G.P.learn,G.INV.bag,G.INV.eq,G.P.store,G.P.bank,G.P.sc]);
function shown1(a){X.got=(X.got||0)+1;if(a.d){const d=a.d;G.SND.play(d.k==='item'?'pick':'coin');if(d.k==='gold')G.log(`금화 ${d.n}을(를) ${String(a.id)[0]==='m'?'파티와 나눠 받았':'주웠'}습니다.`,'#ffd23f');return}const t=G.MT[a.nm]||{name:'몬스터',xp:0};G.log(`${t.name}을(를) 쓰러뜨렸습니다. 경험치 +${G.fmtN(a.x)}`+(a.x<t.xp?' (함께 싸운 몫)':''));for(const[k,n]of a.bk||[]){G.SND.play(n?'pick':'dropRare');G.log(n?`스킬북 조각을 얻었습니다. (${n}개)`:'스킬북을 얻었습니다! 스킬 창(K)에서 확인하세요.','#ffd23f')}}
let V={h:0,m:0},pend=[],castN=0;
/* 스킬: MP를 쓴 스킬이면 먼저 "썼다"고 말하고, 그 사이에 나온 말(돌격, 당기기)은 그 뒤에 보낸다. MP는 서버의 답이 올 때까지 미리 빼 둔다 */
X.cast=(k,f)=>{if(!X.own||hold)return f();const b=G.P.mp;hold=[];X.hu=X.aim=null;try{return f()}finally{const L=hold,used=b-G.P.mp;hold=null;if(used>0&&k!=='sk:atk'){pend.push([++castN,used]);send(Object.assign({t:'cast',k,i:castN,u:X.hu||undefined},X.aim?{x:+X.aim[0].toFixed(2),y:+X.aim[1].toFixed(2)}:null))}L.forEach(send)}};
/* 서버는 쓰러졌다고 했는데 마지막 타격의 소식을 받지 못했으면 (끊겼다 이어진 사이) 그 때를 그리고 0.2초 뒤에 쓰러뜨린다 */
function vit(){const P=G.P;if(V.z!=null){if(P.dead||P.voy)V.z=null;else if(shown>V.z+200&&!Q.some(q=>q[1].k==='hurt')){V.z=null;G.hurt({x:null,t:{lv:1,atk:1},type:''},1,0,0,Math.max(1,P.hp))}}if(V.h>0&&!P.dead)P.hp=V.h;if(!P.dead)P.mp=Math.max(0,pend.reduce((a,p)=>a-p[1],V.m))}
/* 거래 (사기, 팔기, 창고, 강화, 잠금): 하고 싶은 일만 보내고 서버의 답을 기다린다. 답이 {why}면 안 된 것이고 아무것도 바뀌지 않았다.
   끊겨서 답을 못 받으면 다시 이어졌을 때 같은 번호로 또 묻는다: 서버는 같은 번호를 두 번 하지 않는다.
   5초마다 두 번 더 묻고, 15초가 지나면 {why, late:1, n}. 그때는 tradeResult(n)으로 됐는지({done:1, ...답}) 안 됐는지({done:0}) 물을 수 있다.
   s는 순번: 서버는 다음 순번만 하므로 늦게 닿은 옛 요청은 되지 않는다.
   ids: 장비마다의 번호 {bag:[], store:[], eq:{칸:번호}, lock:{번호:1}} 순서는 INV.bag, P.store와 같다 */
X.ids={bag:[],store:[],eq:{},lock:{}};const TR=new Map(),TQ=new Map(),trn=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('');
X.trade=o=>new Promise(r=>{if(!X.own||!up){r({why:'서버와 연결된 뒤에 할 수 있어요'});return}if(TR.size){r({why:'앞의 거래를 마치는 중이에요'});return}const n=trn(),m=Object.assign({},o,{t:'tr',n,s:(me0.ts||0)+1});TR.set(n,{m,r});send(m);for(const t of[5e3,1e4])setTimeout(()=>{if(TR.has(n)&&up)send(m)},t);setTimeout(()=>{if(TR.delete(n))r({why:'서버의 답이 늦어요. 가방과 금화를 확인해 주세요',late:1,n})},15000)});
X.tradeResult=n=>new Promise(r=>{if(!X.own||!up){r(null);return}TQ.set(n,r);send({t:'tq',n});setTimeout(()=>{if(TQ.delete(n))r(null)},5000)});
X.own=false;X.cmd=o=>{if(up)send(o);else G.toast('서버와 연결된 뒤에 할 수 있어요')};
let aid=0;const akey=()=>'sonmat-srv-aid:'+X.uid+':'+ep;
function awards(){let any=false;while(AW.length){const a=AW[0];if(a.i<=aid){X.stat.dupAward++;AW.shift();send({t:'ack',i:aid});continue}
    if(a.d){const o=Object.assign({t:0},a.d);if(!G.gotDrop(o))break;/* 가방이 가득 찼다: 자리가 나면 다시 */}
    else{const t=G.MT[a.nm]||{name:'몬스터',xp:0};G.P.xp=G.xpGain(a.x);if(a.own&&window.SK40)try{SK40.kill(Object.assign({type:a.nm,t,x:G.P.x,y:G.P.y},M.get(a.m)||{}))}catch(e){}G.log(`${t.name}을(를) 쓰러뜨렸습니다. 경험치 +${G.fmtN(a.x)}`+(a.x<t.xp?' (함께 싸운 몫)':''));G.lvCheck()}
    aid=a.i;X.got=(X.got||0)+1;any=true;AW.shift();try{localStorage.setItem(akey(),aid)}catch(e){}}
  if(any){G.save();send({t:'ack',i:aid})}}
/* ---------- 보내기 ---------- */
let res=null;const SENT=new Map();
const DK=new WeakMap();function dice(sp){if(!sp)return'';let k=DK.get(sp);if(k==null){k='';for(const n in G.SPDICE)if(G.SPDICE[n]===sp)k=n;if(!k)k=sp.hk==='frost'?'frost':sp[0]===22&&sp[1]===44?'ml2':sp[0]===34&&sp[1]===68?'md1':'?';DK.set(sp,k)}return k}
/* 게임의 hit()가 부른다. 결과가 이미 왔으면 그것을, 아니면 서버에 묻고 null */
X.ask=(m,mult,sp,dk)=>{if(res)return res;if(!up||m.dead||m.gone)return null;const s=++seq,k=dice(sp);SENT.set(s,[now(),mult,sp,dk]);if(SENT.size>200)SENT.delete(SENT.keys().next().value);const o={s,m:m.sid,l:m.life,x:mult};if(k)o.k=k;if(dk)o.d=dk;HITQ.push(o);return null};
X.pull=L=>{pos(true);send({t:'pull',m:L.map(m=>m.sid)})};
let leapN=0;X.leap=k=>{pos(true);if(k==='blink'){leapN=2;/* 자리가 다 바뀐 뒤에 불린다 */}else send({t:'leap',s:k})};
X.pick=d=>{const n=now();if(!up||d.ask>n)return;if(!d.mine&&n<d.until){if(!d.say){d.say=1;G.toast('다른 모험가가 먼저 주울 수 있는 물건이에요')}return}if(d.k==='item'&&!G.CONS[d.it]&&G.INV.bag.length>=G.BAG_MAX){if(!d.warn){d.warn=1;G.toast('가방이 가득 찼어요')}return}d.ask=n+1500;pos(true);send({t:'pick',id:d.id})};
let look={};X.pres=b=>{if(!b)return;const v={};let n=0;for(const k in b)if(k!=='x'&&k!=='y'&&k!=='fx'&&k!=='fy'&&k!=='t'&&k!=='a'&&JSON.stringify(b[k])!==JSON.stringify(look[k])){v[k]=b[k];n++}if(!n)return;if(v.pa==='')quit=true;else if(v.pa)quit=false;if(v.ak!=null)v.a=b.a;Object.assign(look,v);delete look.hl;delete look.m;delete look.mt;delete look.pi;delete look.pit;send({t:'pr',v})};
let shown=0,sx=NaN,sy=0,sd=0,sf=0,sT=0,lx=0,ly=0,lay=0,ease=null,cT=0,pT=0;const pb=new DataView(new ArrayBuffer(16));
function pos(force){if(!up)return;const P=G.P,n=now(),x=ease?ease[2]:P.x,y=ease?ease[3]:P.y,a=Math.round(((Math.atan2(P.fy,P.fx)/TAU)%1+1)*256)&255,f=(P.dead?1:0)|(P.voy||P.raft?2:0),mv=!(Math.abs(x-sx)<.004&&Math.abs(y-sy)<.004)||f!==sf;if(!(mv&&(force||n-sT>64||f!==sf)||a!==sd&&n-sT>120||n-sT>1000))return;sx=x;sy=y;sd=a;sf=f;sT=n;inSeq=inSeq+1&65535;pb.setUint8(0,2);pb.setUint16(1,inSeq,true);pb.setFloat32(3,x,true);pb.setFloat32(7,y,true);pb.setUint8(11,a);pb.setUint8(12,f);pb.setUint8(13,fix);pb.setUint16(14,kn,true);ws.send(pb.buffer.slice(0))}
/* ---------- 매 장면 ---------- */
/* 파티에 들어가거나 첫 파티원이 생기면 한 번 알려 준다: 한 마리에 몰리는 것보다 나누어 잡는 것이 빠르다 */
let ptyTip=0;const tip=()=>{const on=!!(look.pa&&G.NET.party().length);if(on&&!ptyTip){const t='가까이서 몬스터를 나누어 잡으면 더 빨리 성장해요';G.toast(t);G.log(t+'.','#9ff0b0')}if(on||!look.pa)ptyTip=on?1:0};
let stepT=0,run5=false,tipT=0;X.step=dt=>{const P=G.P,n=now();if(n-tipT>1000){tipT=n;tip()}if(n-aliveT>50)stallT=n;aliveT=n;if(SEEN.length&&off!=null)marked(n);const rd=Math.min(1,(n-stepT)/1000);stepT=n;/* 화면이 잠깐 멈췄다 와도 몬스터는 그동안 흐른 시간만큼 따라간다 */if(!ws&&!tryT)open();if(ws&&n-heard>(up?4000:8000)){lost();return}
  /* 서버의 말이 1.2초 끊기면 그 자리에 선다: 혼자 걸어가 서버와 어긋나지 않게 */
  if(up){const h=n-heard>1200;if(h!==X.hold){X.hold=h;banner(h?'연결이 불안정해요':'')}}
  if(G.lay!==lay){lay=G.lay;clear();ease=null;if(up)send({t:'jump',x:P.x,y:P.y,l:lay});lx=P.x;ly=P.y}
  else{const d=hyp(P.x-lx,P.y-ly);if(leapN>0&&--leapN>=0&&d>.3){leapN=0;send({t:'leap',s:'blink',x:P.x,y:P.y});sx=P.x;sy=P.y}else if(d>2.6&&!P.voy&&!P.raft&&up)send({t:'jump',x:P.x,y:P.y,l:lay});lx=P.x;ly=P.y}
  /* 기사의 짧은 돌진을 시작했다: 서버가 그만큼 더 걷게 해 준다 */if(window.KN5){const r=KN5.mv()>1;if(r&&!run5&&up&&G.target&&G.target.net)send({t:'run',m:G.target.sid});run5=r}
  if(ease){const k=Math.min(1,dt*10),a=ease[2]-P.x,b=ease[3]-P.y;if(hyp(a,b)<.03||hyp(a,b)>2.5)ease=null;else{P.x+=a*k;P.y+=b*k;lx=P.x;ly=P.y}}
  const S=window.SPACE,t=off==null?0:srvT();shown=t;
  while(Q.length&&(Q[0][0]<=t||Q.length>400)){const e=Q.shift();try{show(e[1])}catch(er){console.error('srv',e[1].k,er)}}
  for(let i=G.mobs.length-1;i>=0;i--){const m=G.mobs[i];if(!m.net)continue;if(m.dead){m.die=Math.max(0,m.die-dt/(m.dk||1));if(m.gone&&m.die<=0)G.mobs.splice(i,1);continue}
    const f=m.f||0;m.st=f&2?'chase':f&4?'return':'idle';m.aggro=!!(f&2);m.enr=!!(f&32);m.fl-=dt;if(m.hs>0)m.hs-=dt;m.lunge=Math.max(0,m.lunge-dt*4);if(m.shot)m.shot=Math.max(0,m.shot-dt);
    if(m.ak>0){const pk=m.ak;m.ak=Math.max(0,m.ak-dt/.5);if(m.am===2&&pk>.62&&m.ak<=.62)m.lunge=1;if(m.am===1&&pk>.4&&m.ak<=.4&&m.t.boss)G.shake=.18}m.ph+=dt;
    /* 서버가 공격 동작을 일찍 끝내고 걷기 시작했으면 화면도 자세를 푼다. 그러지 않으면 휘두르는 자세로 미끄러진다 */if(m.akE!=null&&t>=m.akE){m.akE=null;if(!m.act)m.ak=0}
    const p=at(m.b,t),x0=m.x,y0=m.y;let qx=p[0],qy=p[1];const near=S&&S.on&&!P.voy&&!(p[3]>4)&&Math.abs(qx-P.x)<3&&Math.abs(qy-P.y)<3&&S.state(m),nh=near?S.heroNeed(m)*.9:0;
    /* 몸이 긴 몬스터(늑대)는 이번 장면에 그릴 방향으로 견준다. 앞 장면의 방향으로 견주면 도는 동안 한두 장면 겹쳐 보인다 */
    if(near){const q=m._sp,c=q?hyp(q.px,q.py):0;if(c){const u=Math.cos(p[2]),v=Math.sin(p[2]),X=(u-v)*2,Y=(u+v)*S.K.yk,l=hyp(X,Y)||1;q.px=X/l*c;q.py=Y/l*c}}
    const inside=(x,y)=>{m.x=x;m.y=y;return S.bodySep(m)<nh},out=(x,y,u,v,k)=>{for(let i=1;i<=k&&inside(x,y);i++){x+=u*.05;y+=v*.05}return[x,y]};
    /* 내 캐릭터는 지금, 몬스터는 0.1초 전을 본다. 그 사이에 두 몸이 겹치는 만큼만, 많아야 0.45칸 바깥에 그린다. 자리와 판정은 서버의 것 그대로다 */
    if(near&&inside(qx,qy)){const a=qx-P.x,b=qy-P.y,l=hyp(a,b)||1,o=out(qx,qy,a/l,b/l,9);qx=o[0];qy=o[1];X.stat.held++}
    /* 화면이나 통신이 잠깐 멎었다 풀리면 순간이동하지 않고 빠르게 따라간다. 사이에 내 몸이 있으면 둘레로 돈다 */
    {const a=qx-x0,b=qy-y0,l=hyp(a,b),w=14*Math.max(dt,rd);let x=qx,y=qy;if(m.sh&&l>w&&l<6){x=x0+a/l*w;y=y0+b/l*w;if(near&&l>.4&&inside(x,y)&&!inside(qx,qy)){const A=Math.atan2(y0-P.y,x0-P.x);let q=Math.atan2(qy-P.y,qx-P.x)-A;while(q>Math.PI)q-=TAU;while(q<-Math.PI)q+=TAU;const r=Math.max(.6,hyp(x0-P.x,y0-P.y)),v=w/r,c=A+Math.max(-v,Math.min(v,q)),o=out(P.x+Math.cos(c)*r,P.y+Math.sin(c)*r,Math.cos(c),Math.sin(c),9);x=o[0];y=o[1]}}m.x=x;m.y=y;m.sh=1}
    m.na=p[2];m.jz=p[3];m.face=Math.cos(p[2])-Math.sin(p[2])>=0?1:-1;
    if(m.act)actStep(m,dt)}
  if(S&&S.on){S.begin(G.mobs,dt);S.end(dt)}
  if(X.own&&up)vit();
  if(up){if(HITQ.length){pos(true);send({t:'h',a:HITQ.splice(0)})}else pos();if(n-cT>400){cT=n;if(X.own&&mineSig()!==sel0){X.stat.undone=(X.stat.undone||0)+1;mine(Object.assign({},me0,{cons:undefined}))}const c=char(),s=csig(c);if(s!==sig){sig=s;send({t:'c',c})}if(AW.length)awards();for(const u of H.values())if(u.uid)G.NET.upd(u.uid,{})}if(n-pT>3000){pT=n;send({t:'ping',c:n})}}};
function actStep(m,dt){const a=m.act,P=G.P;a.t+=dt;if(a.k==='charge'){m.lunge=a.t<a.wind?.3:1;if(a.t>a.wind+.95)m.act=null;return}const end=a.k==='leap'?a.wind+a.air:a.k==='rock'?a.wind+a.fly:a.wind;if(a.k==='sting'||a.k==='volley')m.shot=.4;if(a.t<end)return;m.act=null;for(let i=G.TELE.length-1;i>=0;i--)if(G.TELE[i].m===m)G.TELE.splice(i,1);
  const self=a.k==='slam'||a.k==='nova';if(self||a.k==='leap'||a.k==='rock'||a.k==='mark'){const x=self?m.x:a.tx,y=self?m.y:a.ty;if(hyp(x-P.x,y-P.y)<9&&a.k!=='mark')G.shake=a.k==='nova'?.24:m.t.boss?.22:.12;if(window.HITFEEL&&(self||a.k==='leap'))HITFEEL.quake(x,y,a.r,G.iso,!!m.t.boss||a.k==='nova');G.ring(x,y,a.r,a.k==='mark'?'#c4b4f0':a.k==='nova'?'#f0b878':'#c8b090',a.k==='nova'?22:14);G.SND.play(a.k==='mark'?'zap':'die',a.k==='mark'?{mob:m}:{big:true,mob:m})}
  if(self||a.k==='poison'||a.k==='sting')m.lunge=1;if(a.k==='sting'||a.k==='volley')G.SND.play(a.k==='volley'&&m.t.bolt?'zap':'bow',{mob:m})}
/* 몬스터가 쏜 것: 그림만 난다. 맞았는지는 서버가 말한다 */
X.eproj=dt=>{const P=G.P;for(let i=G.eproj.length-1;i>=0;i--){const q=G.eproj[i];q.t+=dt;if(q.fx!=null){q.x+=q.fx*9*dt;q.y+=q.fy*9*dt;if(q.t>1.2)G.eproj.splice(i,1);continue}let x=P.x,y=P.y;if(q.u!==me){const u=H.get(q.u),p=u&&u.b.length?at(u.b,srvT()):null;if(!p){G.eproj.splice(i,1);continue}x=p[0];y=p[1]}const a=x-q.x,b=y-q.y,L=hyp(a,b),s=10*dt;q.vx=a/(L||1);q.vy=b/(L||1);if(L<=s+.2||q.t>2){G.eproj.splice(i,1);continue}q.x+=q.vx*s;q.y+=q.vy*s}};
X.init=g=>{G=g;if(TOK){for(const k in g.SKL){const f=g.SKL[k];g.SKL[k]=()=>{const o=f(),u=o.use;if(u)o.use=(...a)=>X.cast(k,()=>u.apply(o,a));return o}}const nh=g.NET.heal;g.NET.heal=(u,n)=>{if(X.own){if(!X.hu)X.hu=u;return}return nh(u,n)}}clear();G.mobs.length=0;G.drops.length=0;lay=G.lay;addEventListener('pagehide',()=>{if(ws){const w=ws;ws=null;up=false;w.close()}});addEventListener('online',()=>{if(!ws&&tryT!==-1){back=500;clearTimeout(tryT);open()}})};
/* ---------- 시험용: 지금 화면에 보이는 것. tick: 몬스터와 다른 유저의 자리가 서버의 몇 번째 틱 것인가, at: 그 HP와 죽음은 몇 번째 틱 것인가 ---------- */
X.view=()=>({up,id:me,tick:shown/dtS,latest:tk,delay:D,rtt:X.rtt,x:G.P.x,y:G.P.y,mobs:[...M.values()].map(m=>({id:m.sid,life:m.life,type:m.type,x:m.x,y:m.y,hp:m.hp,dead:m.dead,at:Math.max(tk,m.hpT),st:m.st,air:(m.jz||0)>4})),users:[...H.values()].map(u=>{const p=u.b.length?at(u.b,shown):[0,0];return{uid:u.uid,x:p[0],y:p[1]}}),drops:[...DR.keys()],xp:G.P.xp,got:X.got||0,stat:X.stat})
})();
