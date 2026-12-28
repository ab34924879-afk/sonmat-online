/* 오픈 최고 레벨 39 확인. 실행: node tools/level_cap_check.js (서버와 저장 데이터는 쓰지 않음) */
const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
const k="requestAnimationFrame(loop);\n$('nameIn').value",raw=fs.readFileSync(root+'/index.html','utf8'),html=raw.replace(k,()=>"requestAnimationFrame(loop);window.__EV=c=>eval(c);\n$('nameIn').value");
if(html==raw)throw Error('시험용 연결 자리를 찾지 못함');
const TY={'.js':'text/javascript','.css':'text/css','.html':'text/html'};
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TY[path.extname(f)]||'application/octet-stream'});r.end(f==path.join(root,'index.html')?html:b)})});
const probe=`(()=>{started=true;P.dead=false;P.cls='knight';const m=mobs.find(m=>!m.t.boss&&m.t.lv>=36&&m.t.lv<=39)||mobs.find(m=>!m.t.boss&&m.t.lv>=30),big=m.t,hit=(lv,xp,n)=>{P.lv=lv;P.xp=xp;for(let i=0;i<(n||1);i++){drops.length=0;m.dead=false;kill(m)}m.dead=false;return[P.lv,P.xp]};
 const need=L=>xpNeed(L),q=GROW.xp(big,39),o={q,n38:need(38),n39:need(39),mon:JSON.stringify(Object.values(MT).map(t=>[t.name,t.lv,t.xp])),xpn:JSON.stringify(XPN)};
 o.lv20=hit(20,0);o.at38=hit(38,need(38)-1);o.jump=hit(37,need(37)-1);o.at39=hit(39,1000);o.full=hit(39,need(39)-5);o.over=hit(39,need(39)+7);o.at45=hit(45,12345);o.at49=hit(49,777);
 {const x=GROW.xp;GROW.xp=()=>1e14;o.huge=hit(30,0);GROW.xp=x}
 const loss=(l,x)=>{P.lv=l;P.xp=x;return deathLoss()};o.loss=[loss(30,1000),loss(39,1000),loss(45,1000)];
 return o})()`;
(async()=>{await new Promise(r=>srv.listen(0,r));const port=srv.address().port,b=await chromium.launch(),errs=[];let n=0,ok=0;const T=(t,v,d)=>{n++;if(v)ok++;console.log(v?'ok  ':'NG  ',t,d===undefined?'':JSON.stringify(d))};
 const c=await b.newContext(),p=await c.newPage();await p.addInitScript(()=>{window.requestAnimationFrame=()=>0;window.setInterval=()=>0;sessionStorage.setItem('af-acct','testacct');sessionStorage.setItem('af-offline','1');sessionStorage.setItem('af-slot','1');sessionStorage.setItem('af-srv','1');localStorage.setItem('ashen-frontier-accounts',JSON.stringify({testacct:{}}))});
 await p.route(u=>!u.href.startsWith('http://localhost:'+port),r=>r.abort());p.on('pageerror',e=>errs.push(e.message));await p.goto(`http://localhost:${port}/index.html`,{waitUntil:'domcontentloaded',timeout:120000});await p.waitForFunction("typeof __EV!=='undefined'",null,{timeout:90000,polling:200});
 const o=await p.evaluate(c=>__EV(c),probe),eq=(a,b)=>JSON.stringify(a)==JSON.stringify(b);
 T('39보다 낮으면 지금처럼 오름',o.lv20[0]>=20&&o.at38[0]==39&&o.jump[0]>=38,[o.lv20,o.at38,o.jump]);
 T('경험치가 아무리 많아도 39에서 멈춤',eq(o.huge,[39,o.n39-1]),o.huge);
 T('39는 레벨이 그대로이고 경험치만 모임',eq(o.at39,[39,1000+o.q]),o.at39);T('39의 경험치는 다음 레벨 바로 아래까지',eq(o.full,[39,o.n39-1]));T('39가 이미 더 많이 모았으면 줄지 않음',eq(o.over,[39,o.n39+7]));
 T('이미 45, 49인 캐릭터는 레벨과 경험치 그대로',eq(o.at45,[45,12345])&&eq(o.at49,[49,777]),[o.at45,o.at49]);
 T('쓰러질 때: 30은 5%, 39는 10%, 40 이상은 잃지 않음',eq(o.loss,[50,100,0]),o.loss);
 if(process.argv[2]){const x=JSON.parse(fs.readFileSync(process.argv[2]));T('몬스터 경험치와 필요 경험치 표가 이전 빌드와 같음',x.mon==o.mon&&x.xpn==o.xpn)}
 T('페이지 오류 없음',!errs.length,errs);console.log(ok+'/'+n);if(process.env.DUMP)fs.writeFileSync(process.env.DUMP,JSON.stringify(o));await b.close();srv.close();process.exit(ok==n?0:1)})();
