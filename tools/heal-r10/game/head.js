import{createRequire}from'node:module';import fs from'node:fs';
const require=createRequire(import.meta.url);const pw=require('playwright');
const[,,PORT,OUT]=process.argv,PW=()=>'heal-test-1';
const proxy=process.env.HTTPS_PROXY||process.env.https_proxy;
const LIVE=/sonmat-online[^/]*\.(firebasedatabase\.app|firebaseio\.com|cloudfunctions\.net)|projects\/sonmat-online\b/;
const br=await pw.chromium.launch({headless:process.env.HL=='1',proxy:proxy?{server:proxy,bypass:'localhost,127.0.0.1'}:undefined,args:['--window-size=700,420','--disable-popup-blocking']});
const log=[],say=(...a)=>{const s=a.map(x=>typeof x=='string'?x:JSON.stringify(x)).join(' ');log.push(s);console.log(s)};let live=0,errs=[];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
/* 회복이 실제로 들어온 횟수를 셈 (게임의 healSelf를 감싸 셈만 함). 새로고침 뒤에도 이어지게 sessionStorage에 적음 */
const INIT=()=>{const t=setInterval(()=>{if(!window.__qa||window.__hc)return;try{__qa(`(()=>{const h=healSelf;healSelf=function(n){const S=sessionStorage;S.setItem('zz-heal',JSON.stringify([...JSON.parse(S.getItem('zz-heal')||'[]'),{n,at:Date.now(),b:P.hp}]));return h.apply(this,arguments)}})()`);__qa("regenTick=()=>{};hurt=()=>{}");window.__hc=1;clearInterval(t)}catch(e){}},5)};
async function tab(name,o={}){const c=await br.newContext(o.phone?{viewport:{width:915,height:412},deviceScaleFactor:1,hasTouch:true,isMobile:true,userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36'}:{viewport:{width:640,height:360}});await c.addInitScript(INIT);
  if(o.skew)await c.addInitScript(d=>{const D=Date;window.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()+d)}static now(){return D.now()+d}}},o.skew*1000);await c.route(u=>LIVE.test(u.href),r=>{live++;r.abort()});const p=await c.newPage();p.on('pageerror',e=>errs.push(name+': '+e.message));p.nm=name;return p}
const q=(p,s)=>p.evaluate(s=>window.__qa(s),s);
const until=async(f,ms=20000,what='')=>{const t=Date.now();for(;;){let v;try{v=await f()}catch(e){}if(v)return v;if(Date.now()-t>ms)throw Error('시간 초과: '+what);await sleep(100)}};
const vis=(p,s)=>p.evaluate(s=>{const e=document.querySelector(s);return!!e&&!e.hidden&&e.getClientRects().length>0},s);
const click=(p,s)=>p.evaluate(s=>document.querySelector(s).click(),s);
async function started(p){await until(()=>q(p,'started&&SLOT!=null'),90000,p.nm+' 시작')}
async function enter(p,id,slot){/* 로그인 화면 -> 동의 -> 서버 -> 캐릭터 -> 시작 */
  await until(()=>vis(p,'#lgId'),90000,'로그인 화면');await p.evaluate(([i,w])=>{document.getElementById('lgId').value=i;document.getElementById('lgPw').value=w},[id,PW(id)]);await click(p,'#lgIn');
  let did={};const t=Date.now();for(;;){if(Date.now()-t>120000)throw Error('입장 실패 '+JSON.stringify(did)+await p.evaluate(()=>document.getElementById('lgMsg').textContent));await sleep(250);
    try{if(await q(p,'started&&SLOT!=null'))break;
      if(await vis(p,'#agP')&&!did.ag){did.ag=1;await p.evaluate(()=>{const a=document.getElementById('agAll');a.checked=true;a.onchange();document.getElementById('agGo').click()})}
      else if(await vis(p,'#srvOv .srvC')){did.sv=1;await click(p,'#srvOv .srvC')}
      else if(await vis(p,'#slotOv')&&!did.sl){did.sl=1;await p.evaluate(k=>[...document.querySelectorAll('#slotL *')].filter(e=>e.ondblclick)[k].ondblclick(),slot)}
      else if(did.sl&&await vis(p,'#start')){await p.evaluate(()=>{const b=document.querySelector('#start .go')||document.querySelector('#start button');b&&b.click()})}}catch(e){}}
  await sleep(500)}
const put=(p,x,y,l=0)=>q(p,`(()=>{if(uiOpen)closeUI();P.warp=null;setLayer(${l});const f=freeNear(${x},${y});P.x=f.x;P.y=f.y;P.vx=P.vy=0;P.mv=null;return[P.x,P.y]})()`);
const heals=p=>p.evaluate(()=>JSON.parse(sessionStorage.getItem('zz-heal')||'[]'));const zero=p=>p.evaluate(()=>sessionStorage.setItem('zz-heal','[]'));
const uid=p=>q(p,'CLOUD.S&&CLOUD.S.uid'),party=p=>q(p,'NET.partyId');
const pres=(p,u,l=0)=>q(p,`CLOUD.tok().then(t=>fetch(RTDB+'/pres/yeomyeong/L${l}/${u}.json?auth='+t,{cache:'no-store'})).then(r=>r.json())`);
const res=[];const ok=(n,good,d)=>{res.push([n,good]);say((good?'통과':'실패')+' | '+n+' | '+d)};
const sees=(p,u)=>until(()=>q(p,`!!NET.list().find(r=>r.uid=='${u}'&&r.v.x!=null)`),40000,p.nm+'에 상대가 보임');
async function cast(h,u){/* 회복 마법을 실제 스킬 경로로 */await until(()=>q(h,`NET.list().some(r=>r.uid=='${u}'&&NET.inParty(r))`),15000,'파티원 보임');await q(h,`(()=>{const r=NET.list().find(r=>r.uid=='${u}');P.x=r.dx+1.2;P.y=r.dy;PSEL='${u}';P.mp=maxMp();P.cds['sk:heal']=0;doHeal(false)})()`)}
const wound=p=>q(p,'P.hp=20;P.hp');
async function make(a,b,ub){/* a가 b에게 신청, b가 수락 단추 */await q(a,`NET.invite(NET.list().find(r=>r.uid=='${ub}'))`);await until(()=>vis(b,'#ptyPop [data-p="a"]'),15000,'신청 창');await click(b,'#ptyPop [data-p="a"]');await until(async()=>await party(a)&&await party(a)==await party(b),15000,'파티')}
const U=`http://127.0.0.1:${PORT}/qa/play.html?srv=test&intro3=0&gfx=0&drsmin=1`;
const both=async(a,b)=>{await Promise.all([(async()=>{await a[0].goto(U);await enter(a[0],a[1],a[2])})(),(async()=>{await b[0].goto(U);await enter(b[0],b[1],b[2])})()])};
const bye=async(...P)=>{for(const p of P){try{await q(p,'NET.quit()')}catch(e){}}await sleep(500);for(const p of P)await p.context().close()};
try{
const F='http://127.0.0.1:8080/v1/projects/sonmat-heal/databases/(default)/documents/',OW={Authorization:'Bearer owner','Content-Type':'application/json'},RT='http://127.0.0.1:8107/rtdb/';
const W0=`http://127.0.0.1:${PORT}/index.html?intro3=0&gfx=0&drsmin=1`,slot=(nm,cls,o={})=>({nm,cls,clsLv:10,lv:28,xp:0,hp:60,mp:300,gold:5,pot:0,pot0:0,learn:['sk:heal','sk:heal2','sk:star','sk:ml1','j2:ml'],hpA:Array(27).fill(7),hpF:28,gender:'m',inv:{bag:[],eq:{w:cls=='mage'?'st_star+3':cls=='elf'?null:'w_knight+3'}},wv:4,hotV2:1,hld:{},pos:{x:140,y:142},...o});
const save=(u,id,s)=>fetch(F+'saves/'+u,{method:'PATCH',headers:OW,body:JSON.stringify({fields:{data:{stringValue:JSON.stringify({v:2,slots:[s,null,null]})},id:{stringValue:id},t:{integerValue:String(Date.now())}}})}).then(async r=>{if(!r.ok)throw Error(await r.text())});
const acc=async(p,id,s)=>{const x=await p.evaluate(async([id,w])=>{const m=__qa('CLOUD.mail')(id),r=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:m,password:__qa('CLOUD.pwx')(w),returnSecureToken:true})});return r.json()},[id,'heal-test-1']);if(!x.localId)throw Error(JSON.stringify(x));await save(x.localId,id,s);return x.localId};
const sv=async u=>{const j=await fetch(F+'saves/'+u,{headers:OW,cache:'no-store'}).then(r=>r.json()),s=JSON.parse(j.fields.data.stringValue).slots[0];return{hp:s.hp,mp:s.mp,hld:Object.keys(s.hld||{}),lv:s.lv}};
const boxOf=u=>fetch(RT+`heal/yeomyeong/${u}.json`,{headers:{Authorization:'Bearer owner'}}).then(r=>r.json()),box=async u=>Object.keys((await boxOf(u)||{}).m||{}).length;
const calls=async c=>JSON.parse(await fetch(`http://127.0.0.1:${PORT}/_calls?u=${ua}&c=${c?1:''}`).then(r=>r.text())).length,lose=n=>fetch(`http://127.0.0.1:${PORT}/_lose?n=${n}&u=${ua}`);
const T0="g"+Math.random().toString(36).slice(2,8),ID={a:'hlr'+T0,b:'tkr'+T0};
/* 화면을 작게 해서 느린 컴퓨터에서도 게임이 제 속도로 돌게 함. 몬스터와 자연 회복은 끔 */
const quiet=p=>q(p,"(()=>{regenTick=()=>{};mobs.length=0;hurt=typeof hurt=='function'?(()=>{}):hurt})()").catch(e=>say('quiet',String(e).slice(0,200)));
const go1=async(p,id,x='')=>{await p.goto(W0+x);await enter(p,id,0);await p.setViewportSize({width:480,height:270});await quiet(p)};
let A=await tab('회복자'),B=await tab('받는이');await A.goto(W0);await B.goto(W0);for(const p of[A,B])await until(()=>p.evaluate(()=>!!window.__qa),20000,'게임 불러옴');const ua=await acc(A,ID.a,slot('치유자','mage')),ub=await acc(B,ID.b,slot('기사님','knight'));
await go1(A,ID.a);await go1(B,ID.b);await put(A,140,142);await put(B,141,142);await sees(A,ub);await sees(B,ua);
const cast=(k='heal')=>q(A,`(()=>{P.cds={};PSEL='${ub}';P.mp=Math.max(P.mp,150);const m=P.mp;${k=='sanc'?'SKL["sk:ml1"]().use()':`doHeal(${k=='heal2'?1:0})`};return[m,P.mp]})()`),near=async()=>{await q(A,'P.x');},hp=p=>q(p,'Math.round(P.hp)');
const want=process.env.S?process.env.S.split(','):null,on=x=>!want||want.includes(x);
await until(()=>q(A,`NET.list().some(r=>r.uid=='${ub}')`));await q(A,`NET.invite(NET.list().find(r=>r.uid=='${ub}'))`);await until(()=>vis(B,'#ptyPop'),9000,'신청 창').catch(()=>0);await q(B,`NET.accept(NET.list().find(r=>r.uid=='${ua}'))`);
await until(async()=>await party(A)&&await party(A)===await party(B),9000,'파티');ok('서버 파티: 신청하고 수락하면 두 화면이 같은 파티',/^[0-9a-f]{18}$/.test(await party(A)),await party(A));
await until(()=>q(A,`NET.list().some(r=>r.uid=='${ub}'&&NET.inParty(r))`),9000,'파티원 표시');

const place=async(p,x)=>{const c=await p.context().newCDPSession(p),{windowId}=await c.send('Browser.getWindowForTarget');await c.send('Browser.setWindowBounds',{windowId,bounds:{left:x,top:0,width:720,height:520}})};await place(A,0);await place(B,800);
const TP=async p=>{const n=await p.context().newPage();await n.goto('about:blank');await place(n,0);return n},EV=[],mate=()=>until(()=>q(A,`NET.list().some(r=>r.uid=='${ub}'&&NET.inParty(r))`),40000,'파티원');
const listen=p=>{p.on('request',r=>{const u=r.url();let w='';if(/\/fn\/heal/.test(u)){let d={};try{d=JSON.parse(r.postData()).data}catch(x){}w='함수 '+(d.a||'')+(d.sn?' '+d.sn:'')}else if(/\/rtdb\//.test(u))w=r.method()+(/override=(\w+)/.test(u)?'='+/override=(\w+)/.exec(u)[1]:'')+' '+u.split('/rtdb/')[1].split('?')[0];else return;const e={who:p.nm,w,t:Date.now()};EV.push(e);r.response().then(async x=>{e.s=x.status();e.ms=Date.now()-e.t;if(/^함수/.test(w))e.r=(await x.json()).result}).catch(()=>{e.s='실패'})})};listen(A);listen(B);
