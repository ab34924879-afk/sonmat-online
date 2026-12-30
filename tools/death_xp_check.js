/* 사망, 부활, 새로고침, 저장에서 경험치가 한 번만 깎이는지 (B-315~B-317). 실행: node tools/death_xp_check.js
   가짜 서버만 쓰고 바깥 연결은 막음. INDEX=다른 index.html 로 고치기 전 파일을, ROWS=파일 이면 한 줄씩 남김. 규칙(잃는 비율)은 게임의 GROW.loss를 그대로 읽음 */
const{chromium}=require('playwright'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..'),IDX=process.env.INDEX||path.join(ROOT,'index.html'),base='http://localhost:34998',rows=[],errs=[];
const T=(t,v,d)=>{rows.push({시험:t,통과:!!v,값:d})};
(async()=>{const b=await chromium.launch({args:['--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND']});
const open=async(cls,lv)=>{const c=await b.newContext({viewport:{width:1000,height:700},serviceWorkers:'block'});
 await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==base)return r.abort();const f=decodeURIComponent(u.pathname).slice(1),x=f=='index.html'?IDX:path.join(ROOT,f);return fs.existsSync(x)&&fs.statSync(x).isFile()?r.fulfill({path:x}):r.fulfill({status:404,body:''})});
 const p=await c.newPage();p.on('pageerror',e=>errs.push(cls+lv+': '+e.message));p.on('dialog',d=>d.accept());
 const ready=()=>p.waitForFunction(()=>document.body?.dataset.qa==='ready'&&QA.G.started,null,{timeout:90000});
 await p.goto(`${base}/qa/play.html?cls=${cls}&g=m&lv=${lv}&enh=3&gfx=0&drsmin=1&tod=day`,{waitUntil:'load'});await ready();
 const arm=()=>p.evaluate(()=>{window.requestAnimationFrame=()=>0;const q=__qa;window.KILL=q("()=>{const m={...mobs[0],x:P.x+1,y:P.y,t:{...MT.orc,lv:39,str:60}};for(let i=0;i<500&&!P.dead;i++){P.hp=1;hurt(m,9,0,1)}if(!P.dead)throw Error('살아 있음')}");
  window.LOOK=q("()=>({lv:P.lv,xp:Math.round(P.xp),hp:P.hp,mp:P.mp,dead:!!P.dead,x:+P.x.toFixed(1),y:+P.y.toFixed(1),lay:DLAY,zone:zoneOf(P.x,P.y),needHp:reviveHp()})");
  window.SETUP=q("(xp,l)=>{QA.clear();QA.G.stop();P.dead=false;$('deadOv').hidden=true;setLayer(l||0);const d=l?DPORT.find(p=>p.lay==l&&(p.fl==0||p.fl!=l)):null;const f=d?freeNear(d.tx,d.ty):{x:334,y:344};P.x=f.x;P.y=f.y;P.xp=xp;P.hp=maxHp();P.mp=maxMp();save()}");
  window.WANT=q("xp=>xp-(P.lv<10?0:Math.floor(xp*GROW.loss(P.lv)))");window.DISK=q("()=>{const s=readBox().slots[SLOT];return{lv:s.lv,xp:GROW.load(s.lv,s.xp),hp:s.hp}}");
  window.CLOUDX=q("()=>{const d=JSON.parse(localStorage.getItem('qa-db'));const s=JSON.parse(d.saves.qauser.raw).slots[SLOT];return{lv:s.lv,xp:GROW.load(s.lv,s.xp),hp:s.hp}}")});
 await arm();
 return{p,c,ev:(f,a)=>p.evaluate(f,a),reload:async()=>{await p.reload({waitUntil:'load'});await ready();await arm()}}};
const once=(s,w)=>!s.dead&&s.xp===w&&s.hp>0;
const plan=[
 ...[['knight',9],['knight',12],['elf',25],['mage',35],['knight',39]].map(([cls,lv])=>async()=>{const X=lv==9?500:123457,n=`${cls} Lv${lv} `,g=await open(cls,lv);
  // 부활 버튼 한 번, 빠르게 두 번, 함수 두 번
  let r=await g.ev(async X=>{SETUP(X);const w=WANT(X);KILL();const at=LOOK();await new Promise(r=>setTimeout(r,900));const o=!document.getElementById('deadOv').hidden;const B=document.getElementById('revBtn');B.click();const a=LOOK();B.click();__qa('revive')();return{w,at,o,a,b:LOOK(),disk:DISK()}},X);
  T(n+'부활 버튼',r.o&&once(r.a,r.w)&&r.at.xp==X,[X,r.w,r.a.xp]);T(n+'부활이 겹쳐 눌려도 한 번만',once(r.b,r.w),[r.w,r.b.xp]);T(n+'부활한 순간 저장됨',r.disk.xp==r.w&&r.disk.hp>0,r.disk);
  await g.reload();let s=await g.ev(()=>LOOK());T(n+'부활 직후 새로고침',once(s,r.w),[r.w,s.xp]);
  // 쓰러진 채 새로고침, 그 뒤 또 새로고침
  let w=await g.ev(X=>{SETUP(X);const w=WANT(X);KILL();return w},X);const v=await g.ev(()=>__qa('reviveSpot()'));await g.reload();s=await g.ev(()=>LOOK());
  T(n+'쓰러진 채 새로고침해도 똑같이 잃음',once(s,w),[X,w,s.xp]);T(n+'쓰러진 채 새로고침: 마을, HP 3분의 1',Math.hypot(s.x-v.x,s.y-v.y)<1.5&&s.hp>=s.needHp&&s.hp<s.needHp+8/* 불러온 뒤의 자연 회복 */,[v.n,s.zone,s.hp,s.needHp]);
  await g.reload();s=await g.ev(()=>LOOK());T(n+'두 번 새로고침해도 한 번만 잃음',once(s,w),[w,s.xp]);
  // 강제 종료: 나가는 순간의 저장이 없음
  w=await g.ev(X=>{SETUP(X);const q=__qa;q('v=>{P.xp+=v}')(77);const w=WANT(X+77);KILL();q('()=>{started=false}')();return w},X);await g.reload();s=await g.ev(()=>LOOK());
  T(n+'쓰러진 직후 강제 종료',once(s,w),[X+77,w,s.xp]);await g.c.close()}),
 async()=>{const g=await open('knight',30),X=2000000;// 서버 기록
  let w=await g.ev(X=>{SETUP(X);KILL();return WANT(X)},X);await g.reload();await g.ev(()=>__qa('CLOUD').push(false,true));let c=await g.ev(()=>CLOUDX());T('서버 기록: 쓰러진 채 새로고침',c.xp==w,[w,c.xp]);
  // 다른 기기: 이 기기 기록을 지우고 서버 것만으로 다시
  w=await g.ev(async X=>{SETUP(X);await __qa('CLOUD').push(false,true);KILL();await __qa('CLOUD').push(false,true);return WANT(X)},X);c=await g.ev(()=>CLOUDX());T('서버 기록: 쓰러짐이 그대로 올라감',c.hp===0&&c.xp==X,c);
  await g.ev(()=>{__qa('()=>{started=false}')();const d=JSON.parse(localStorage.getItem('qa-db'));localStorage.setItem('ashen-frontier-proto-v1:qa',d.saves.qauser.raw);localStorage.removeItem('af-cdirty:qa')});await g.reload();let s=await g.ev(()=>LOOK());T('다른 기기에서 이어도 한 번 잃음',once(s,w),[w,s.xp]);
  // 연결이 끊긴 채 사망, 새로고침, 다시 연결
  w=await g.ev(X=>{SETUP(X);QANET.fault='offline';KILL();document.getElementById('revBtn').click();return WANT(X)},X);await g.reload();s=await g.ev(()=>LOOK());T('연결이 끊긴 채 부활하고 새로고침',once(s,w),[w,s.xp]);
  await g.ev(()=>__qa('CLOUD').push(false,true));c=await g.ev(()=>CLOUDX());T('다시 연결되면 서버도 같음',c.xp==w,[w,c.xp]);
  // 서버는 받았는데 답이 사라짐
  w=await g.ev(async X=>{SETUP(X);KILL();QANET.fault='lose';await __qa('CLOUD').push(false,true);QANET.fault='';document.getElementById('revBtn').click();await __qa('CLOUD').push(false,true);return WANT(X)},X);c=await g.ev(()=>CLOUDX());s=await g.ev(()=>LOOK());T('저장 답이 사라져도 한 번만',once(s,w)&&c.xp==w&&c.hp>0,[w,s.xp,c.xp]);
  // 저장을 거듭해도 경험치가 새지 않음
  let d=await g.ev(()=>__qa("()=>{let bad=0;for(let L=1;L<=39;L++)for(let k=0;k<200;k++){let x=Math.floor(xpNeed(L)*k/200)+k,y=x;for(let i=0;i<30;i++)y=GROW.load(L,JSON.parse(JSON.stringify(GROW.save(L,y))));if(y!==x)bad++}return bad}")());T('저장과 불러오기 30번 되풀이 (7,800값)',d===0,d);
  await g.c.close()},
 async()=>{const g=await open('mage',20),q=0;// 쓰러진 뒤의 피격과 레벨업
  let r=await g.ev(()=>{SETUP(1000);const n0=document.getElementById('dkLog').textContent.split('쓰러졌습니다').length;KILL();const s0=__qa('()=>P.hp')();const h=__qa("()=>{const m={...mobs[0],x:P.x+1,y:P.y,t:{...MT.orc,lv:39}};for(let i=0;i<20;i++)hurt(m,9,0,1);logOut();return P.hp}")();return{s0,h,n:document.getElementById('dkLog').textContent.split('쓰러졌습니다').length-n0}});T('쓰러진 뒤 또 맞아도 사망은 한 번',r.h===0&&r.n==1,r);
  r=await g.ev(()=>{SETUP(0);const q=__qa;q('()=>{P.xp=xpNext()-1}')();KILL();const a=LOOK();q("()=>{const m=QA.G.mk('orc',P.x+1,P.y);m.hp=1;m.t={...m.t,lv:20,hp:1};for(let i=0;i<60&&!m.dead;i++)hit(m,50,[90,99]);if(!m.dead)throw Error('몬스터가 살아 있음')}")();const b=LOOK();const w=WANT(b.xp);document.getElementById('revBtn').click();return{a,b,w,c:LOOK()}});
  T('쓰러진 뒤 마법으로 레벨업: 되살아나지 않고 HP 0',r.b.lv==21&&r.b.dead&&r.b.hp===0,r.b);T('쓰러진 뒤 레벨업하고 부활: 한 번만 잃음',once(r.c,r.w)&&r.c.lv==21,[r.b.xp,r.w,r.c.xp]);
  // 파티: 가짜 파티원
  r=await g.ev(async()=>{SETUP(100000);const N=__qa('NET'),W=ms=>new Promise(r=>setTimeout(r,ms));for(let i=0;i<60&&!QANET.uid;i++)await W(100);const me=QANET.uid;QANET.addBot('bot1',{n:'파티원',pa:me,c:'mage',l:20,x:335,y:344});sessionStorage.setItem('af-party',me);return{me,W:WANT(100000)}});
  await g.reload();r=await g.ev(async()=>{SETUP(100000);const W=ms=>new Promise(r=>setTimeout(r,ms));for(let i=0;i<60&&!QANET.uid;i++)await W(100);const me=QANET.uid;QANET.addBot('bot1',{n:'파티원',pa:me,c:'mage',l:20,x:335,y:344});await W(900);const list=()=>__qa("()=>NET.list().filter(o=>NET.inParty(o)).length")();
   const heal=async n=>{const v=QANET.bots.get('bot1').v;v.hl={u:me,n,t:Date.now()};for(const e of QANET.es)e._ev('patch',{path:'/bot1',data:{hl:v.hl,t:Date.now()}});await W(60)};
   __qa('()=>{P.hp=10}')();await heal(20);const live=LOOK().hp,w=WANT(100000),p0=list();KILL();const x0=QANET.bots.get('bot1')&&LOOK();await heal(500);const d=LOOK();await W(750);document.getElementById('revBtn').click();const a=LOOK(),p1=list();await heal(5);return{me,live,p0,p1,d,a,w,pa:sessionStorage.getItem('af-party'),h:LOOK().hp}});
  T('파티: 살아 있을 때 회복을 받음(시험 조건)',r.live==30&&r.p0==1,[r.live,r.p0]);T('파티: 쓰러진 동안 회복이 와도 HP 0',r.d.dead&&r.d.hp===0,r.d);T('파티: 부활하면 한 번만 잃고 파티도 그대로',once(r.a,r.w)&&r.pa==r.me&&r.p1==1,[r.w,r.a.xp,r.p1]);
  let w=await g.ev(()=>{SETUP(100000);KILL();return WANT(100000)});await g.reload();let s=await g.ev(()=>({...LOOK(),pa:sessionStorage.getItem('af-party')}));T('파티: 쓰러진 채 새로고침',once(s,w)&&!!s.pa,[w,s.xp,!!s.pa]);await g.c.close()},
 async()=>{const g=await open('elf',28),X=5000000;for(const l of[1,2,3,4]){// 던전: 버튼과 새로고침이 같은 결과인지
  let r;try{r=await g.ev(([X,l])=>{SETUP(X,l);const a=LOOK(),w=WANT(X),v=__qa('reviveSpot()').n;KILL();document.getElementById('revBtn').click();return{a,w,v,b:LOOK()}},[X,l])}catch(e){T(`던전 ${l}`,false,String(e.message).slice(0,160));continue}
  T(`던전 ${l}: 부활 버튼`,r.a.lay==l&&once(r.b,r.w)&&r.b.lay==0,[r.v,r.b.zone,r.w,r.b.xp]);
  await g.ev(([X,l])=>{SETUP(X,l);KILL()},[X,l]);await g.reload();const s=await g.ev(()=>LOOK());T(`던전 ${l}: 쓰러진 채 새로고침`,once(s,r.w)&&s.lay==0&&Math.hypot(s.x-r.b.x,s.y-r.b.y)<1.5,[r.b.zone,s.zone,[r.b.x,r.b.y],[s.x,s.y],r.w,s.xp])}
  await g.c.close()}];
const Q=plan.slice();await Promise.all([...Array(+process.env.JOBS||4).keys()].map(async()=>{while(Q.length){const f=Q.shift();try{await f()}catch(e){T('시험이 멈춤',false,String(e.message).slice(0,300))}}}));
T('페이지 오류 없음',!errs.length,[...new Set(errs)].slice(0,4));await b.close();let ng=0;for(const r of rows){if(!r.통과)ng++;console.log(r.통과?'ok  ':'NG  ',r.시험,JSON.stringify(r.값))}console.log(rows.length-ng+'/'+rows.length);
if(process.env.ROWS)fs.writeFileSync(process.env.ROWS,rows.map(r=>JSON.stringify(r)).join('\n')+'\n');process.exit(ng?1:0)})().catch(e=>{console.error(e);process.exit(1)});
