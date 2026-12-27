/* 던전 층마다 저장과 다시 접속 확인 (빌드 688). 실행: node tools/dungeon_save_check.js (서버와 실제 저장 데이터는 쓰지 않음). 다른 버전은 ROOT=폴더 */
const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),root=process.env.ROOT||path.join(__dirname,'..');
const k="requestAnimationFrame(loop);\n$('nameIn').value",raw=fs.readFileSync(root+'/index.html','utf8'),html=raw.replace(k,()=>"requestAnimationFrame(loop);window.__EV=c=>eval(c);\n$('nameIn').value");
if(html==raw)throw Error('시험용 연결 자리를 찾지 못함');
const TY={'.js':'text/javascript','.css':'text/css','.html':'text/html'};
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TY[path.extname(f)]||'application/octet-stream'});r.end(f==path.join(root,'index.html')?html:b)})});
(async()=>{await new Promise(r=>srv.listen(0,r));const port=srv.address().port,b=await chromium.launch(),errs=[];let n=0,ok=0;const T=(t,v,d)=>{n++;if(v)ok++;console.log(v?'ok  ':'NG  ',t,d===undefined?'':JSON.stringify(d))};
 const c=await b.newContext(),p=await c.newPage();
 await p.addInitScript(()=>{window.requestAnimationFrame=()=>0;window.setInterval=()=>0;sessionStorage.setItem('af-acct','testacct');sessionStorage.setItem('af-offline','1');sessionStorage.setItem('af-slot','1');sessionStorage.setItem('af-srv','1');localStorage.setItem('ashen-frontier-accounts',JSON.stringify({testacct:{}}))});
 await p.route(u=>!u.href.startsWith('http://localhost:'+port),r=>r.abort());p.on('pageerror',e=>errs.push(e.message));
 const ev=s=>p.evaluate(s=>__EV(s),s),open=async()=>{await p.goto(`http://localhost:${port}/index.html`,{waitUntil:'domcontentloaded',timeout:120000});await p.waitForFunction("typeof __EV!=='undefined'",null,{timeout:90000,polling:200})};
 const slot=`(()=>{const s=readBox().slots[SLOT]||{};return{lv:s.lv,xp:s.xp,gold:s.gold,hp:s.hp,mp:s.mp,bag:JSON.stringify(s.inv&&s.inv.bag),pos:s.pos}})()`;
 await open();await ev(`$('nameIn').value='시험용';begin();P.grad=1;save()`);
 const SPOT={0:['들판','DW.x+30,DW.y'],1:['여명 지하던전','DUP1.x-1.5,DUP1.y+2.5'],2:['용기의 탑','T1X.x+1.5,T1X.y+1.5'],3:['솔빛 던전','SUP1.x+1.5,SUP1.y+2.2'],4:['서리 던전','']};
 for(const l of[0,1,2,3,4]){const[nm,xy]=SPOT[l];
  /* 던전 안에서 얻은 것: 경험치, 금화, 가방의 장비 하나. 그 뒤 save()만 부르고 페이지를 새로 엶 (게임이 꺼진 것과 같음) */
  const w=await ev(`(()=>{setLayer(${l});${xy?`[P.x,P.y]=[${xy}];`:''}P.xp+=7;P.gold+=${100+l};INV.bag.push(Object.keys(ITEMS)[${l}]);save();return{lay:DLAY,xp:P.xp,gold:P.gold,bag:JSON.stringify(INV.bag)}})()`),s=await ev(slot);
  T(`층 ${l} ${nm}: 저장됨`,w.lay===l&&s.xp===w.xp&&s.gold===w.gold&&s.bag===w.bag&&isFinite(s.pos&&s.pos.x),{want:[w.xp,w.gold],got:[s.xp,s.gold],pos:s.pos});
  await open();await ev('begin()');const g=await ev(`({lay:DLAY,xp:P.xp,gold:P.gold,bag:JSON.stringify(INV.bag),x:P.x,y:P.y,free:free(P.x,P.y,.26,false),zone:zoneOf(P.x,P.y)})`);
  T(`층 ${l} ${nm}: 다시 접속해도 그대로`,g.lay===0&&g.xp===w.xp&&g.gold===w.gold&&g.bag===w.bag&&g.free,{xp:g.xp,gold:g.gold,free:g.free,zone:g.zone})}
 /* 대결 중 저장은 전처럼 대결 전의 체력, 마나, 버프 */
 const d=await ev(`(()=>{const D=Object.getOwnPropertyDescriptor(window,'DUEL')||{value:window.DUEL},o=window.DUEL;const r={};for(const l of[0,1]){setLayer(l);P.hp=5;P.mp=1;P.buffs=[];window.DUEL=new Proxy(o||{},{get:(t,k)=>k=='keep'?{hp:33,mp:9,buffs:[{kind:'speed',mul:1.2,t:50}]}:t[k]});save();const s=readBox().slots[SLOT];r[l]=[s.hp,s.mp,s.buffs.length];window.DUEL=o}setLayer(0);save();const s=readBox().slots[SLOT];r.after=[s.hp,s.mp,s.buffs.length];return r})()`);
 T('대결 중 저장은 대결 전 체력, 마나, 버프',[0,1].every(l=>d[l].join()=='33,9,1')&&d.after.join()=='5,1,0',d);
 T('페이지 오류 없음',!errs.length,errs);console.log(ok+'/'+n);await b.close();srv.close();process.exit(ok==n?0:1)})().catch(e=>{console.error(e);process.exit(1)});
