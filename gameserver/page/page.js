/* 시험 페이지: 먼저 시작한 기기의 페이지 안에서 게임 서버(core.js 그대로)가 돌고, 게임 화면들이 거기에 붙는다.
   다른 기기는 이 페이지의 실시간 연결(room)을 지나 같은 서버에 붙는다. 바깥 서버는 쓰지 않는다. */
{
const $=i=>document.getElementById(i),li=t=>{const e=document.createElement('li');e.textContent=t;return e},KO={knight:'여명기사',elf:'숲그림자',mage:'별술사'},LAG=25,wait=ms=>new Promise(r=>setTimeout(r,ms));
let W=null,reg=null,store=new Map(),clients=[],timer=0,room=null,remote=false,hostPeer='',run=null,wd=0,mt=0,bot=null;
const msg=(t,ms)=>{clearTimeout(mt);$('st').textContent=t;if(ms)mt=setTimeout(()=>$('st').textContent='',ms)},cls=()=>document.querySelector('input[name=c]:checked').value;

/* ---------- 서버 ---------- */
const mem={load(u){if(!store.has(u)){const c=MMOCHARS.make(u);if(!c)return null;if(u.endsWith('-bot'))c.nm='연습 동료';store.set(u,JSON.stringify(c))}return JSON.parse(store.get(u))},save(D){for(const[u,c]of D)store.set(u,JSON.stringify(c))}};
function boot(){W=MMOCORE.create(reg,MMOSTAT,{store:mem,bossResp:40})}
const note=t=>{if(run){run.log.push(t);if(run.log.length>60)run.log.shift()}};
/* 접속자 하나: 화면(iframe)이든 다른 기기든 여기로 모인다 */
function client(u,send,up){const c={u,up,send,link:null,cut:false,
  dial(){if(c.cut||!W||c.dead)return;up(true)},
  recv(o){if(o.t=='join'){if(c.link)c.link.leave();c.link=W.join(u,m=>{if(m.t=='bye'){c.dead=true}watch(c,m);if(!c.cut)send(m)},o.me)}else if(c.link&&!c.cut)c.link.msg(o)},
  drop(){if(c.link)c.link.leave();c.link=null;up(false)}};clients.push(c);return c}
/* 결과 기록은 서버가 보낸 것에서 그대로 옮겨 적는다 */
function watch(c,m){if(m.t!='s')return;const n=c.u.replace(/^t-/,'').replace(/-.*/,k=>k=='-bot'?' (연습 동료)':k=='-2'?' (둘째 화면)':/^-r/.test(k)?' (다른 기기)':''),who=KO[n.split(' ')[0]]+(n.includes(' ')?' '+n.split(' ').slice(1).join(' '):'');
  for(const q of m.my||[]){const b=W.byId.get(q.i),t=b?b.t.name:'';if(q.e=='xp')note(`${t} 처치: ${who} 피해 몫 ${q.s}%, 경험치 +${q.n.toLocaleString()}`);if(q.e=='got'&&q.d.k=='gold')note(`금화 ${q.d.n}개: ${who}`);if(q.e=='got'&&q.d.k=='item')note(`장비 획득: ${who}`)}
  if(c===clients[0])for(const e of m.e||[])if(e[0]=='born'){const b=W.byId.get(e[1]);if(b)note(`${b.t.name} 부활`)}}
function loop(){let last=performance.now(),acc=0;clearInterval(timer);timer=setInterval(()=>{const a=performance.now();acc=Math.min(.5,acc+(a-last)/1000);last=a;while(W&&acc>=W.TICK){acc-=W.TICK;W.tick();for(const c of clients)if(c.flush)c.flush()}if(W&&bot)think()},25)}
/* 서버를 껐다 켜도 이번 시험 전체 수를 센다 */
const sum=()=>{const s=W?W.stats:{kills:0,hits:0,drops:0},a=run.sum||[0,0,0];return[a[0]+s.kills,a[1]+s.hits,a[2]+s.drops]};
function restart(){run.sum=sum();for(const c of clients)c.up(false);W=null;msg('서버를 껐어요. 2초 뒤에 다시 켜요');setTimeout(()=>{if(!run)return;boot();msg('');for(const c of clients)c.dial();note('서버를 껐다 켬: 캐릭터는 저장된 값으로, 몬스터는 처음 상태로 시작')},2000)}

/* ---------- 연습 동료: 내가 싸우는 몬스터를 함께 때린다 (이 시험 페이지에만 있음) ---------- */
function addBot(){const u='t-'+(cls()=='elf'?'knight':'elf')+'-bot',b={k:0,q:0,at:0};const c=client(u,m=>{if(m.t=='hi')b.q=0;if(m.t=='back'){b.x=m.x;b.y=m.y}},up=>{if(up)c.recv({t:'join',me:{}})});c.dial();bot={c,b,u}}
function think(){const{c,b,u}=bot,p=W.pl.get(u),me=W.pl.get(clients[0].u),now=performance.now();if(!p||!p.send||!me||now<b.at)return;b.at=now+100;b.k++;if(p.dead){if(!(b.k%25))c.recv({t:'revive',q:++b.q});return}
  const act=o=>c.recv(Object.assign(o,{q:++b.q})),far=Math.hypot(me.x-p.x,me.y-p.y);if(far>14){p.x=me.x;p.y=me.y;p.bud=5}
  let m=null,bd=99;for(const x of W.mobs)if(!x.dead&&(x.th.get(me.u)>0||x.tg===u)){const d=Math.hypot(x.x-p.x,x.y-p.y);if(d<bd&&d<13){bd=d;m=x}}
  const R=p.cls=='elf'?5:1,pos=o=>c.recv({t:'pos',v:Object.assign({x:p.x,y:p.y,a:b.a||'',ak:b.ak||0,t:Date.now(),g:p.cls=='elf'?'f':'m'},o)});if(p.hp<p.S.maxHp()*.4&&b.k%15==0)act({t:'drink',g:2});
  const T=m||(far>2.5?me:null);if(!T)return;const dx=T.x-p.x,dy=T.y-p.y,d=Math.hypot(dx,dy)||1,f={fx:dx-dy,fy:(dx+dy)/2};
  if(d>(m?R:2)||m&&!W._.los(p.x,p.y,m.x,m.y)){for(const a of[0,.6,-.6,1.2,-1.2,1.9,-1.9]){const c2=Math.cos(a),s=Math.sin(a),x=p.x+(dx/d*c2-dy/d*s)*.155,y=p.y+(dx/d*s+dy/d*c2)*.155;if(W._.free(x,y,.25)){pos({x,y,...f,a:''});break}}}
  else if(m&&now>(b.hit||0)){b.hit=now+1400;b.ak=(b.ak||0)+1;b.a=p.cls=='elf'?'shot':['sA','sB','sC'][b.ak%3];pos(f);setTimeout(()=>{if(W&&!m.dead)act({t:'hit',i:m.id,k:'atk'})},250)}}

/* ---------- 이 기기의 게임 화면 ---------- */
function frame(acc){const f=document.createElement('iframe');f.title='게임 화면';f.src='game.html#'+acc;$('fr').append(f);return f}
addEventListener('message',e=>{const d=e.data,f=[...$('fr').children].find(f=>f.contentWindow===e.source);if(!f||!d||!run)return;
  if(d.mmo&&d.open){const w=f.contentWindow,up=v=>w.postMessage({mmo:1,up:v},'*'),send=m=>{const s=JSON.stringify(m);setTimeout(()=>w.postMessage({mmo:1,s},'*'),remote?0:LAG)};if(remote){run.up=up;run.send=send;join()}else{f.c=client(d.open,send,up);f.c.dial()}return}
  if(d.mmo&&d.s){const o=JSON.parse(d.s);if(remote)tell(o);else setTimeout(()=>f.c&&f.c.recv(o),LAG);return}
  if(d.src=='mmo-test'){if(d.ready){run.ready=1;clearTimeout(wd);$('bar').hidden=false;msg('')}if(d.fail)msg('게임을 불러오지 못했어요. 나가기를 누르고 다시 해 주세요');if(d.perf){run.perf=d.perf;for(const x of d.err)if(!run.err.includes(x))run.err.push(x)}}});

/* ---------- 다른 기기와 잇기 (room): 한 번에 4KB까지라 나눠 보내고, 빠진 것이 있으면 처음부터 다시 맞춘다 ---------- */
const enc=new TextEncoder();
function pipe(to){let q=[],id=0,at=0,z=Date.now();return{push(o){q.push(o)},flush(){const now=performance.now();if(!q.length||now<at||!room)return;at=now+95;const s=JSON.stringify(q);q=[];id++;const P=[];let a=0;while(a<s.length){let n=3000;while(enc.encode(s.slice(a,a+n)).length>3300)n=n*.7|0;P.push(s.slice(a,a+n));a+=n}
    P.forEach((p,i)=>room.emit('mmo',{to,z,id,i,n:P.length,s:p}).catch(()=>{}))},reset(){q=[];id=0;z=Math.max(z+1,Date.now())}}}
/* 순서가 조금 뒤바뀌어 와도 맞춰서 읽고, 1초 넘게 빠진 조각이 있으면 lost */
function reader(on,lost){let z=0,want=1,B=new Map(),t=0;return{take(d){if(d.z>z){z=d.z;want=1;B.clear()}if(d.z<z||d.id<want||!(d.n>0&&d.n<60&&d.i>=0&&d.i<d.n)||B.size>60)return;let p=B.get(d.id);if(!p)B.set(d.id,p={n:d.n,c:0,s:[]});if(p.s[d.i]==null){p.s[d.i]=d.s;p.c++}
    while((p=B.get(want))&&p.c==p.n){B.delete(want);want++;t=0;let L=[];try{L=JSON.parse(p.s.join(''))}catch(e){}if(Array.isArray(L))for(const o of L)on(o)}
    if(!B.size)t=0;else if(!t)t=performance.now();else if(performance.now()-t>1000){t=0;lost()}}}}
let rem=new Map(),out=null,inn=null,myPeer='',heard=0,again=0;
function join(){out=pipe(hostPeer);inn=reader(o=>{if(run&&run.send)run.send(o)},resync);run.up(true)}
function resync(){if(performance.now()<again)return;again=performance.now()+1500;run.up(false);setTimeout(()=>{if(!run)return;out.reset();run.up(true)},400)}
function tell(o){if(o.t=='join')o.c=cls();out.push(o);out.flush()}
setInterval(()=>{if(remote&&run&&out){out.flush();if(run.ready&&performance.now()-heard>4000){heard=performance.now();msg('방을 연 기기와 연결이 끊겼어요. 다시 잇는 중이에요',2500);resync()}}},50);
function hear(m){const d=m.data;if(!d||typeof d!='object'||m.sameTab||typeof d.s!='string')return;if(d.to!==myPeer)return;heard=performance.now();
  if(remote){if(m.peer===hostPeer)inn&&inn.take(d);return}if(!W||!run)return;let r=rem.get(m.peer);
  if(!r){if(rem.size>=3)return;r={o:pipe(m.peer)};r.i=reader(o=>{if(!o||typeof o!='object')return;if(o.t=='join'){const u='t-'+(KO[o.c]?o.c:'knight')+'-r'+m.peer.replace(/\W/g,'').slice(0,8);if(!r.c||r.c.u!==u){r.c=client(u,x=>r.o.push(x),()=>{});r.c.flush=()=>r.o.flush()}r.o.reset();r.c.recv(o);if(!run.guest){run.guest=1;note('다른 기기가 들어옴')}msg('다른 기기가 들어왔어요',1500)}else if(o.t=='boss')toBoss([r.c]);else if(r.c)r.c.recv(o)},()=>{});rem.set(m.peer,r)}
  r.i.take(d)}
(async()=>{try{room=window.claude&&claude.use?await claude.use('room'):null}catch(e){}if(!room){$('how').hidden=true;return}room.on('mmo',hear,()=>{});room.onPeers(({peers,left})=>{const me=peers.find(p=>p.sameTab);if(me)myPeer=me.peer;for(const p of left){const r=rem.get(p.peer);if(r){rem.delete(p.peer);if(r.c){r.c.drop();clients=clients.filter(c=>c!==r.c)}}}
    const h=peers.find(p=>!p.sameTab&&p.presence&&p.presence.host===1);$('room').hidden=!h;if(h&&!(run&&remote))hostPeer=h.peer})})();

/* ---------- 단추 ---------- */
async function start(mode){if(!reg)reg=await(await fetch('region.json')).json();run={log:[],err:[],t:Date.now(),mode};remote=mode=='room';clients=[];rem=new Map();store=new Map();$('stage').classList.add('on');$('bar').hidden=true;$('fr').replaceChildren();$('srv').hidden=remote;
  try{const p=$('stage').requestFullscreen&&$('stage').requestFullscreen();if(p)p.then(()=>screen.orientation.lock('landscape')).catch(()=>{})}catch(e){}
  if(!remote){boot();loop();if(room)room.presence({host:1}).catch(()=>{})}
  const c=cls();frame('t-'+c+'-1');if(mode=='two')frame('t-'+(c=='elf'?'knight':'elf')+'-2');msg('사냥터 불러오는 중');clearTimeout(wd);wd=setTimeout(()=>{$('bar').hidden=false;msg('오래 걸리고 있어요. 나가기를 누르고 다시 해 주세요')},120000);
  if(mode=='go'){while(run&&!run.ready)await wait(300);if(run&&run.mode=='go')addBot()}}
$('go').onclick=()=>start('go');$('two').onclick=()=>start('two');$('room').onclick=()=>start('room');$('srv').onclick=restart;
$('cut').onclick=()=>{if(remote){again=0;resync();return}const c=clients[0];if(!c||c.cut)return;c.cut=true;c.drop();msg('연결을 끊었어요. 5초 뒤에 다시 이어요',4800);setTimeout(()=>{c.cut=false;if(run){c.dial();note('5초 끊겼다가 다시 접속')}},5000)};
$('boss').onclick=()=>{if(remote){out.push({t:'boss'});return}toBoss(clients.filter(c=>!/-r/.test(c.u)))};
function toBoss(L){const b=W&&W.mobs.find(m=>m.type=='orcl');if(!b)return;if(b.dead)return msg(`보스는 ${Math.ceil(b.resp)}초 뒤에 다시 나와요`,1500);L.forEach((c,i)=>{const p=c&&W.pl.get(c.u);if(!p||p.dead||!p.send)return;for(let r=4;r<8;r+=.5)for(let a=i;a<i+6;a+=.7){const x=b.hx+Math.cos(a)*r,y=b.hy+Math.sin(a)*r;if(W._.free(x,y,.4)){p.x=x;p.y=y;p.bud=5;p.send({t:'back',x,y});return}}})}
$('quit').onclick=()=>{clearTimeout(wd);clearInterval(timer);msg('');const w=W,tot=sum();W=null;bot=null;if(room&&!remote)room.presence({host:null}).catch(()=>{});$('fr').replaceChildren();$('stage').classList.remove('on');try{document.fullscreenElement&&document.exitFullscreen()}catch(e){}
  const p=run.perf,L=[];if(p){L.push(`평균 ${p.fps} FPS, 느린 화면(p95) ${p.p95}ms, 0.1초 넘는 멈춤 ${p.long}번`,`서버 왕복 가운데 ${p.lat}ms, 95% ${p.lat95}ms`,`받은 양 ${(p.in/1024/Math.max(1,(Date.now()-run.t)/1000)).toFixed(1)}KB/초`)}if(w)L.push(`처치 ${tot[0]}번, 공격 ${tot[1]}번, 떨어진 아이템 ${tot[2]}개`);L.push(run.err.length?`오류 ${run.err.length}개: ${run.err[0]}`:'오류 없음');
  $('tb').replaceChildren(...L.map(li));$('lg').replaceChildren(...(run.log.length?run.log.slice().reverse():[remote?'기록은 방을 연 기기에 남아요':'아직 없음']).map(li));$('res').hidden=false;run=null;clients=[];$('res').scrollIntoView()};
}
