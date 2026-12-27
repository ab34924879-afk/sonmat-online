/* 귀환 주문서 자리, 항해 중 끊긴 졸업 선물, 지역 이름 확인 (빌드 683). 실행: node tools/return_grad_check.js (서버와 저장 데이터는 쓰지 않음) */
const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),root=process.env.ROOT||path.join(__dirname,'..');
const k="requestAnimationFrame(loop);\n$('nameIn').value",raw=fs.readFileSync(root+'/index.html','utf8'),html=raw.replace(k,()=>"requestAnimationFrame(loop);window.__EV=c=>eval(c);\n$('nameIn').value");
if(html==raw)throw Error('시험용 연결 자리를 찾지 못함');
const TY={'.js':'text/javascript','.css':'text/css','.html':'text/html'};
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TY[path.extname(f)]||'application/octet-stream'});r.end(f==path.join(root,'index.html')?html:b)})});
(async()=>{await new Promise(r=>srv.listen(0,r));const port=srv.address().port,b=await chromium.launch(),errs=[];let n=0,ok=0;const T=(t,v,d)=>{n++;if(v)ok++;console.log(v?'ok  ':'NG  ',t,d===undefined?'':JSON.stringify(d))};
 const c=await b.newContext(),p=await c.newPage();
 await p.addInitScript(()=>{window.requestAnimationFrame=()=>0;window.setInterval=()=>0;sessionStorage.setItem('af-acct','testacct');sessionStorage.setItem('af-offline','1');sessionStorage.setItem('af-slot','1');sessionStorage.setItem('af-srv','1');localStorage.setItem('ashen-frontier-accounts',JSON.stringify({testacct:{}}))});
 await p.route(u=>!u.href.startsWith('http://localhost:'+port),r=>r.abort());p.on('pageerror',e=>errs.push(e.message));
 const open=async()=>{await p.goto(`http://localhost:${port}/index.html`,{waitUntil:'domcontentloaded',timeout:120000});await p.waitForFunction("typeof __EV!=='undefined'",null,{timeout:90000,polling:200})},ev=s=>p.evaluate(s=>__EV(s),s);
 await open();
 await ev(`$('nameIn').value='시험용';begin()`);
 const ret=await ev(`(()=>{const o={},go=(nm,l,x,y)=>{P.warp=null;P.raft=null;setLayer(l);P.x=x;P.y=y;P.ret=1;useReturn();for(let i=0;i<400&&P.warp;i++)tickWarp(.05);const D=(a,b)=>Math.hypot(P.x-a,P.y-b);o[nm]={lay:DLAY,left:P.ret,free:free(P.x,P.y,.26,false),town:town(P.x,P.y),zone:zoneOf(P.x,P.y),rev:''}};
  const rv=(l)=>{setLayer(l);const r=reviveSpot().n;setLayer(0);return r};
  go('dark',1,DUP1.x-1.5,DUP1.y+2.5);go('tower',2,T1X.x+1.5,T1X.y+1.5);go('sol',3,SUP1.x+1.5,SUP1.y+2.2);go('field',0,DW.x+30,DW.y);go('isle',0,C+25,C);
  o.dark.rev=rv(1);o.tower.rev=rv(2);o.sol.rev=rv(3);return o})()`);
 for(const[k,t]of[['dark','어둠의 지하던전'],['tower','용기의 탑'],['sol','솔빛 던전']]){const r=ret[k];T(t+': 부활과 같은 마을로 귀환',r.lay===0&&r.left===0&&r.free&&r.town&&r.zone.includes(r.rev.split(' ')[0]),r)}
 T('들판: 가까운 본토 마을',/여명의 마을|바람항/.test(ret.field.zone)&&ret.field.free,ret.field);T('솔빛 섬: 솔빛 마을',ret.isle.zone.startsWith('솔빛 마을'),ret.isle);
 const z=await ev(`(()=>{const c={};let bad=0;setLayer(0);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const q=zoneOf(x+.5,y+.5);if(q=='솔빛 마을 (초보자 마을)'){if(!isle1(x+.5,y+.5)||Math.hypot(x+.5-C,y+.5-C)>VR+30)bad++;c.sol=(c.sol||0)+1}}
  const near=[];for(let d=4.3;d<8;d+=.4)near.push(zoneOf(AP.x,AP.y+d));return{bad,sol:c.sol,near:[...new Set(near)],vill:zoneOf(C,C),hv:zoneOf(HV.x,HV.y),dw:zoneOf(DW.x,DW.y)}})()`);
 T('솔빛 마을 이름은 솔빛 섬에서만',z.bad===0&&z.sol>100&&z.vill.startsWith('솔빛 마을'),z);
 const g0=await ev(`(()=>{setLayer(0);P.x=RFT1.x;P.y=RFT1.y;P.grad=0;P.gold=500;P.pot=3;P.ret=1;raftGo(NPCS.find(n=>n.kind=='raft'));const s=readBox().slots[SLOT];return{raft:!!P.raft,first:P.raft&&P.raft.first,mark:s.gradP,grad:s.grad,gold:P.gold,pot:P.pot,ret:P.ret}})()`);
 T('첫 항해 중 저장에 표시가 남음',g0.first===true&&g0.mark===1&&g0.grad===0,g0);
 const st=()=>ev(`(()=>{const s=readBox().slots[SLOT];return{gold:P.gold,pot:P.pot,ret:P.ret,grad:P.grad,mark:s.gradP,main:!isle1(P.x,P.y)}})()`);
 await open();await ev('begin()');await p.waitForTimeout(2500);const g1=await st();
 T('다시 접속하면 선물을 받음',g1.main&&g1.grad===1&&!g1.mark&&g1.gold===g0.gold+200&&g1.pot===g0.pot+10&&g1.ret===g0.ret+2,g1);
 await open();await ev('begin()');await p.waitForTimeout(2500);const g2=await st();T('또 접속해도 두 번 받지 않음',g2.gold===g1.gold&&g2.pot===g1.pot&&g2.ret===g1.ret,g2);
 const g3=await ev(`(()=>{P.grad=0;P.x=RFT1.x;P.y=RFT1.y;const a=P.gold;raftGo(NPCS.find(n=>n.kind=='raft'));for(let i=0;i<4000&&P.raft;i++)raftStep(.05);const s=readBox().slots[SLOT];return{d:P.gold-a,grad:P.grad,mark:s.gradP,done:!P.raft}})()`);
 T('끊기지 않고 도착하면 전처럼 한 번',g3.done&&g3.d===170&&g3.grad===1&&!g3.mark,g3);
 await ev(`P.grad=0;P.gradP=0;save()`);await open();await ev('begin()');await p.waitForTimeout(2500);const g4=await st();T('표시가 없는 본토 캐릭터에게는 주지 않음',g4.grad===0,g4);
 T('페이지 오류 없음',!errs.length,errs);console.log(ok+'/'+n);await b.close();srv.close();process.exit(ok==n?0:1)})().catch(e=>{console.error(e);process.exit(1)});
