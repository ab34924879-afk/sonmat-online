/* 같은 캐릭터를 두 탭에 열었을 때 오래된 탭이 새 기록을 덮어쓰지 않는지 (B-319). 실행: node tools/two_tab_check.js
   가짜 서버만 쓰고 바깥 연결은 막음. INDEX=다른 index.html 로 고치기 전 파일을, ROWS=파일 이면 한 줄씩 남김.
   고친 판은 나중에 연 탭만 진행하므로, 멈춘 탭에서 놀 때는 사람처럼 "이 창에서 이어 하기"를 누른다. 고치기 전 판에는 그 단추가 없어 그대로 논다 */
const{chromium}=require('playwright'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..'),IDX=process.env.INDEX||path.join(ROOT,'index.html'),base='http://localhost:34997',rows=[],errs=[];
const T=(t,v,d)=>{rows.push({시험:t,통과:!!v,값:d})},W=ms=>new Promise(r=>setTimeout(r,ms)),X=2000000;
(async()=>{const b=await chromium.launch({args:['--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND']});
const world=async(init)=>{const c=await b.newContext({viewport:{width:900,height:640},serviceWorkers:'block'});if(init)await c.addInitScript(init);
 await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==base)return r.abort();const f=decodeURIComponent(u.pathname).slice(1),x=f=='index.html'?IDX:path.join(ROOT,f);return fs.existsSync(x)&&fs.statSync(x).isFile()?r.fulfill({path:x}):r.fulfill({status:404,body:''})});
 const tab=async(o={})=>{const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());
  const ready=()=>p.waitForFunction(()=>document.body?.dataset.qa==='ready'&&QA.G.started,null,{timeout:90000});
  const arm=()=>p.evaluate(live=>{if(!live)window.requestAnimationFrame=()=>0;const q=__qa;
   window.KILL=q("()=>{const m={...mobs[0],x:P.x+1,y:P.y,t:{...MT.orc,lv:39,str:60}};for(let i=0;i<500&&!P.dead;i++){P.hp=1;hurt(m,9,0,1)}if(!P.dead)throw Error('살아 있음')}");
   window.SETUP=q("xp=>{QA.clear();QA.G.stop();P.xp=xp;P.gold=1000;P.hp=maxHp();P.mp=maxMp();save()}");
   window.GAIN=q("()=>{P.gold+=5000;P.xp+=777;INV.bag.push('w_dagger');INV.eq.w=INV.eq.w.replace(/\\+\\d+$/,'')+'+7';save()}");
   window.LOOK=q("()=>({xp:Math.round(P.xp),hp:P.hp,gold:P.gold,bag:INV.bag.length,w:INV.eq.w,dead:!!P.dead,max:maxHp()})");
   window.WANT=q("xp=>xp-Math.floor(xp*GROW.loss(P.lv))");
   const S=q("s=>s&&({xp:GROW.load(s.lv,s.xp),hp:s.hp,gold:s.gold,bag:s.inv.bag.length,w:s.inv.eq.w})");
   window.DISK=k=>S(q("k=>readBox().slots[k??SLOT]")(k));window.SERVER=k=>S(q("([r,k])=>JSON.parse(r).slots[k??SLOT]")([QANET.serverRaw('qauser'),k]))},!!o.live);
  const g={p,ev:(f,a)=>p.evaluate(f,a),ready,arm,locked:()=>p.evaluate(()=>{const e=document.getElementById('tabOv');return!!e&&!e.hidden}),
   use:async()=>{await W(150);if(await g.locked()){await Promise.all([p.waitForNavigation({waitUntil:'load'}),p.click('#tabGo')]);await ready();await arm();return true}return false},
   leave:async()=>{await p.goto('about:blank');await W(250)},look:()=>p.evaluate(()=>LOOK()),disk:k=>p.evaluate(k=>DISK(k),k),server:k=>p.evaluate(k=>SERVER(k),k)};
  await p.goto(`${base}/qa/play.html?cls=${o.cls||'knight'}&g=m&lv=30&enh=3&gfx=0&drsmin=1&tod=day${o.first?'':'&keep=1'}`,{waitUntil:'load'});await ready();await arm();return g};
 return{c,tab}};
const pair=async()=>{const w=await world(),A=await w.tab({first:1});await A.ev(async X=>{SETUP(X);await __qa('CLOUD').push(false,true)},X);const B=await w.tab();return{w,A,B}};
const pick=o=>o&&[o.xp,o.hp,o.gold,o.bag,o.w];
const act={사망:async g=>{const w=await g.ev(async X=>{const w=WANT(X);KILL();await new Promise(r=>setTimeout(r,900));document.getElementById('revBtn').click();return w},X);return{...await g.look(),xp:w}},
 획득:async g=>{const a=await g.look();await g.ev(()=>GAIN());return{...a,xp:a.xp+777,gold:a.gold+5000,bag:a.bag+1,w:a.w.replace(/\+\d+$/,'+7')}}};
const near=(o,w)=>!!o&&o.xp===w.xp&&o.gold===w.gold&&o.bag===w.bag&&o.w===w.w&&Math.abs(o.hp-w.hp)<12/* 자연 회복 */;
const fin=async(w,n,want)=>{const C=await w.tab();const l=await C.look();await C.ev(()=>__qa('CLOUD').push(false,true));const s=await C.server();T(n+': 다시 들어간 화면',near(l,want),[pick(want),pick(l)]);T(n+': 서버 기록',near(s,want),pick(s));return C};
const plan=[];
for(const k of['사망','획득'])for(const who of['A','B'])for(const ord of['AB','BA'])plan.push(async()=>{const{w,A,B}=await pair(),g={A,B};await g[who].use();
 const want=await act[k](g[who]);await W(1200);for(const x of ord)await g[x].leave();await fin(w,`${k}은 ${who}에서, ${ord[0]} 먼저 닫음`,want);await w.c.close()});
for(const f of['offline','lose'])for(const ord of['AB','BA'])plan.push(async()=>{const{w,A,B}=await pair();await A.use();await A.ev(f=>{QANET.fault=f},f);const want=await act.사망(A);await A.ev(()=>__qa('CLOUD').push(false,true));const g={A,B};for(const x of ord)await g[x].leave();
 await fin(w,`${f=='offline'?'연결이 끊긴 채':'저장 답이 사라진 채'} 사망과 부활, ${ord[0]} 먼저 닫음`,want);await w.c.close()});
plan.push(async()=>{/* 끊겼다가 두 탭이 모두 열린 채 다시 이어짐 */const{w,A,B}=await pair();await A.use();for(const g of[A,B])await g.ev(()=>QANET.setFault('offline'));const want=await act.사망(A);await W(300);for(const g of[B,A])await g.ev(()=>QANET.setFault(''));await W(2600);
 T('두 탭이 열린 채 다시 연결: 서버 기록',near(await A.server(),want),[pick(want),pick(await A.server())]);await A.leave();await B.leave();await fin(w,'두 탭이 열린 채 다시 연결',want);await w.c.close()},
async()=>{/* 쓰러진 창을 둔 채 다른 탭으로 */const{w,A,B}=await pair();await A.use();const want=await A.ev(X=>{const w=WANT(X);KILL();return w},X);const C=await w.tab(),l=await C.look();T('쓰러진 채 새 탭에서 이음: 한 번 잃음',l.xp===want&&!l.dead,[want,l.xp]);
 await W(700);const again=await A.locked();if(!again)await A.ev(()=>document.getElementById('revBtn').click());await W(200);await A.leave();await B.leave();await C.leave();const D=await w.tab(),d=await D.look();T('그 뒤 쓰러졌던 탭을 닫아도 한 번만 잃음',d.xp===want&&d.hp>0,[want,d.xp,d.hp]);await w.c.close()},
async()=>{/* 두 창을 나란히: 화면이 실제로 돌고 4초마다 스스로 저장 */const w=await world(),A=await w.tab({first:1,live:1});await A.ev(X=>SETUP(X),X);const B=await w.tab({live:1});await A.use();await W(300);const a=await A.look();await A.ev(()=>GAIN());await W(9500);const d=await A.disk();
 T('나란히 연 두 창: 9.5초 뒤 기기 기록',d.gold===a.gold+5000&&d.xp===a.xp+777&&/\+7$/.test(d.w),[a.gold+5000,pick(d)]);const L=[await A.locked(),await B.locked()];T('나란히 연 두 창: 한쪽만 멈추고 서로 번갈아 멈추지 않음',!L[0]&&L[1],L);
 await A.leave();await B.leave();await w.c.close()},
async()=>{/* 멈춘 탭의 화면과 조작 */const{w,A,B}=await pair();await W(300);T('나중에 연 탭만 진행, 먼저 연 탭은 안내',await A.locked()&&!await B.locked(),[await A.locked(),await B.locked()]);
 if(await A.locked()){const before=await A.disk();await A.p.keyboard.press('Escape');await A.p.keyboard.press('KeyI');await A.ev(()=>{__qa('begin')();__qa('save')()});T('멈춘 탭은 시작과 저장을 불러도 그대로',!await A.ev(()=>__qa('()=>started')())&&JSON.stringify(await A.disk())==JSON.stringify(before),1);
  await B.ev(()=>GAIN());const b0=await B.look();await A.p.focus('#tabGo');await Promise.all([A.p.waitForNavigation({waitUntil:'load'}),A.p.keyboard.press('Enter')]);await A.ready();await A.arm();const a=await A.look();T('안내에서 Enter로 이어 하면 최신 기록',a.gold===b0.gold&&a.xp===b0.xp&&await B.locked(),[b0.gold,a.gold])}
 else{T('멈춘 탭은 시작과 저장을 불러도 그대로',false,'멈추지 않음');T('안내에서 Enter로 이어 하면 최신 기록',false,'멈추지 않음')}await w.c.close()},
async()=>{/* 다른 캐릭터 두 명은 지금처럼 함께 */const w=await world(),A=await w.tab({first:1,live:1}),B=await w.tab({cls:'mage',live:1});const a=await A.look(),m=await B.look();for(let i=0;i<40;i++){await Promise.all([A,B].map(g=>g.ev(()=>__qa('()=>{P.gold+=10;save()}')())));}await W(9000);const k=[await A.locked(),await B.locked()];await A.leave();await B.leave();const C=await w.tab(),d0=await C.disk(0),d2=await C.disk(2);
 T('다른 캐릭터를 연 두 탭은 멈추지 않음',!k[0]&&!k[1],k);T('다른 캐릭터를 연 두 탭의 진행이 모두 남음',d0.gold===a.gold+400&&d2.gold===m.gold+400,[d0.gold-a.gold,d2.gold-m.gold]);await w.c.close()},
async()=>{/* 다른 탭에서 지운 캐릭터 */const w=await world(),A=await w.tab({first:1}),B=await w.tab({cls:'mage'});await B.ev(()=>__qa('()=>{const b=readBox();b.slots[0]=null;writeBox(b);CLOUD.mark()}')());await A.ev(()=>__qa('save')());await A.leave();T('다른 탭에서 지운 캐릭터가 되살아나지 않음',!await B.disk(0),1);await w.c.close()},
async()=>{/* 저장이 가는 중에 넘겨받음 */const w=await world(),A=await w.tab({first:1});await A.ev(async X=>{SETUP(X);await __qa('CLOUD').push(false,true)},X);const p=await A.ev(()=>{GAIN();QANET.delay=2500;window.PP=__qa('CLOUD').push(false,true);return 1});
 // B가 옛 저장 기준을 읽은 채 보내고, 그 사이 A의 저장이 먼저 끝남
 const B=await w.tab();await B.ev(()=>{window.NAV=performance.timeOrigin;QANET.delay=0;__qa('()=>{P.gold+=33;save()}')()});const g=(await B.look()).gold;await A.ev(()=>window.PP);await B.ev(()=>__qa('CLOUD').push(false,true));await W(1800);await B.ready();await B.arm();const s=await B.server(),l=await B.look();T('저장이 가는 중에 다른 탭이 이어받아도 진행이 남음',s.gold===g&&l.gold===g,[g,s.gold,l.gold]);await w.c.close()},
async()=>{/* 앞 탭의 저장이 서버에 먼저 닿아 뒤 탭의 저장이 거절됨 */const w=await world(),A=await w.tab({first:1});await A.ev(async X=>{SETUP(X);await __qa('CLOUD').push(false,true)},X);const B=await w.tab();
 await B.ev(()=>{const f=window.fetch;window.fetch=async(u,o)=>{if(o&&o.method=='PATCH'&&String(u).includes('/saves/')&&!window.HIT){window.HIT=1;/* 보내기 직전에 앞 탭의 저장이 끝난 것처럼 */const d=JSON.parse(localStorage.getItem('qa-db'));d.clk++;d.saves.qauser.ut=new Date(1.7e12+d.clk*1000).toISOString();localStorage.setItem('qa-db',JSON.stringify(d));localStorage.setItem('af-cbase:qa',d.saves.qauser.ut)}return f(u,o)};__qa('()=>{P.gold+=44;save()}')()});const g=(await B.look()).gold;await B.ev(()=>__qa('CLOUD').push(false,true));await W(1800);await B.ready();await B.arm();const l=await B.look(),s=await B.server();T('앞 탭의 저장과 겹쳐 거절돼도 새 진행이 남음',l.gold===g&&s.gold===g,[g,l.gold,s.gold]);await w.c.close()},
async()=>{/* 한 탭만 쓰는 평소 */const w=await world(),A=await w.tab({first:1});let ok=1;for(let i=0;i<3;i++){await A.ev(()=>GAIN());await A.p.reload({waitUntil:'load'});await A.ready();await A.arm();if(await A.locked())ok=0}const l=await A.look();T('한 탭에서 새로고침 세 번: 안내 없이 이어짐',ok&&l.gold===315000,[ok,l.gold]);
 /* 서버에 다른 기기 기록이 생긴 경우는 예전처럼 그것을 불러옴 */await A.ev(async()=>{await __qa('CLOUD').push(false,true);const d=JSON.parse(localStorage.getItem('qa-db')),o=JSON.parse(d.saves.qauser.raw);o.slots[0].gold=o.gold=999111;d.clk++;d.saves.qauser.raw=JSON.stringify(o);d.saves.qauser.ut=new Date(1.7e12+d.clk*1000).toISOString();localStorage.setItem('qa-db',JSON.stringify(d));__qa('()=>{P.gold+=1;save()}')();__qa('CLOUD').push(false,true)});await W(2500);await A.ready();await A.arm();const m=await A.look();T('다른 기기에서 더 진행한 기록은 예전처럼 불러옴',m.gold===999111&&!await A.locked(),m.gold);await w.c.close()},
async()=>{/* 탭 표시를 적지 못하는 브라우저 */const w=await world(()=>{const s=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(String(k).includes('af-tab:'))throw new DOMException('full','QuotaExceededError');return s.call(this,k,v)}}),A=await w.tab({first:1});await A.ev(()=>{GAIN();__qa('save')()});T('탭 표시를 적지 못해도 평소처럼 저장',!await A.locked()&&(await A.disk()).gold===305000,(await A.disk()).gold);await w.c.close()});
const Q=process.env.ONLY?process.env.ONLY.split(',').map(i=>plan[i]):plan.slice();/* ONLY=0,3 이면 그 번호의 묶음만 */await Promise.all([...Array(+process.env.JOBS||4).keys()].map(async()=>{while(Q.length){const f=Q.shift();try{await f()}catch(e){T('시험이 멈춤',false,String(e.message).slice(0,300))}}}));
T('페이지 오류 없음',!errs.length,[...new Set(errs)].slice(0,4));await b.close();rows.sort((a,b)=>a.시험<b.시험?-1:1);let ng=0;for(const r of rows){if(!r.통과)ng++;console.log(r.통과?'ok  ':'NG  ',r.시험,JSON.stringify(r.값))}console.log(rows.length-ng+'/'+rows.length);
if(process.env.ROWS)fs.writeFileSync(process.env.ROWS,rows.map(r=>JSON.stringify(r)).join('\n')+'\n');process.exit(ng?1:0)})().catch(e=>{console.error(e);process.exit(1)});
