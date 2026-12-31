/* 창고 수량칸 가운데 고치기 시험 (B-348): 천 단위 쉼표가 바뀌어도 커서가 제자리에 있어 이어서 친 숫자가 순서대로 들어가는지.
   쓰는 법: NODE_PATH=$(npm root -g) node tools/bank_caret_check.js [게임 폴더]. 로컬 파일만 쓰고 바깥 연결은 막음 */
const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));let ng=0;const T=(n,ok,v)=>{if(!ok)ng++;console.log((ok?'통과 ':'실패 ')+n+' '+JSON.stringify(v))};
const TY={'.js':'text/javascript','.css':'text/css','.html':'text/html'},K="requestAnimationFrame(loop);\n$('nameIn').value";
const html=fs.readFileSync(root+'/index.html','utf8').replace(K,()=>"requestAnimationFrame(loop);window.__EV=c=>eval(c);\n$('nameIn').value");
(async()=>{const s=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(f==root+'/index.html'){r.writeHead(200,{'Content-Type':'text/html'});return r.end(html)}fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TY[path.extname(f)]||'application/octet-stream'});r.end(b)})});
 await new Promise(r=>s.listen(0,r));const b=await chromium.launch(),errs=[],c=await b.newContext({serviceWorkers:'block',viewport:{width:1366,height:768}}),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{for(const[a,v]of[['af-acct','testacct'],['af-offline','1'],['af-slot','1'],['af-srv','1']])sessionStorage.setItem(a,v);localStorage.setItem('ashen-frontier-accounts',JSON.stringify({testacct:{}}))});
 await p.route(u=>u.hostname!='localhost',r=>r.abort());await p.goto(`http://localhost:${s.address().port}/index.html`,{waitUntil:'domcontentloaded'});await p.waitForFunction("typeof __EV!=='undefined'",null,{timeout:120000});await p.waitForTimeout(1000);const ev=x=>p.evaluate(x=>__EV(x),x);
 await ev(`started||begin();closeUI&&closeUI();P.gold=30000;P.bank=30000;1`);
 await ev(`openShop(NPCS.find(n=>n.kind=='store'));1`);for(const[m,nm]of[['in','맡기기'],['out','꺼내기']]){await ev(`openBank('${m}');1`);await p.waitForTimeout(300);
  const V=p.locator('#bankV'),set=async(v,at)=>{await V.focus();await V.fill(v);await V.evaluate((e,a)=>e.setSelectionRange(a,a),at)},rd=()=>V.evaluate(e=>[e.value,e.selectionStart]);
  const run=async(n,v,at,keys,want)=>{await set(v,at);for(const k of keys)await p.keyboard.press(k);const g=await rd();T(nm+' '+n,g[0]==want[0]&&g[1]==want[1],g)};
  await run('123 가운데에 45','123',2,['4','5'],['12,453',5]);await run('끝에 이어 쓰기','123',3,['4','5'],['12,345',6]);await run('맨 앞에 넣기','234',0,['1'],['1,234',2]);
  await run('가운데 지우기','12,345',5,['Backspace'],['1,235',4]);await run('쉼표 뒤에서 지우기 두 번','12,345',3,['Backspace','Backspace'],['1,345',1]);await run('한도 넘기면 줄어듦','29999',5,['9'],['30,000',6]);
  await ev(`closeBank();1`)}
 T('금화가 그대로',(await ev('P.gold'))==30000&&(await ev('P.bank'))==30000,await ev('[P.gold,P.bank]'));T('페이지 오류 없음',!errs.length,errs.slice(0,3));console.log(ng?ng+'가지 실패':'모두 통과');await b.close();s.close();process.exit(ng?1:0)})();
